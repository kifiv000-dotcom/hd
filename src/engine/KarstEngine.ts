// @ts-nocheck — Bridges the adapted pure-JS WebGPU/TSL engine modules cleanly into React TypeScript.
import * as THREE from 'three/webgpu';
import { config } from './config.js';
import { U } from './core/uniforms.js';
import { clamp, lerp, smoothstep } from './core/math.js';
import { World } from './world/world.js';
import { Post } from './post/post.js';
import { Reveal } from './reveal/reveal.js';
import { FreeFlight } from './free.js';
import { cameraAt, placeCamera, pullFrom, PULL_START, PULL_END } from './film/camera.js';
import { applyLighting, blendLighting, freeLighting, lightingAt, lightingForPreset } from './film/light.js';
import { revealAt, revealFrom, shutterAt } from './film/timeline.js';
import { FILM_LENGTH, seaClock, SETTLE } from './film/script.js';
import { dropsAt } from './fx/lens.js';
import { fallsPath } from './fx/falls.js';
import { caveness, FALLS } from './world/places.js';
import { liveEars, renderSoundtrack } from './audio/score.js';
import { exportOfflineMp4 } from './film/videoExporter';
import {
  AtmosphereId,
  CameraTrackId,
  EngineCallbacks,
  ExportState,
  FILM_ACTS_BY_TRACK,
  FILM_DURATION,
  VideoExportPreset,
  ViewMode,
} from './types';

const ATMOSPHERE_FILENAMES: Record<AtmosphereId, string> = {
  auto: '随片',
  morning: '晨雾',
  sunset: '日落',
  night: '月夜',
};

const TRACK_FILENAMES: Record<CameraTrackId, string> = {
  fpv: '绕塔海洞',
  island: '岛巅云游',
};

const IDLE_EXPORT: ExportState = {
  active: false,
  preset: '4k60',
  stage: 'idle',
  frame: 0,
  totalFrames: Math.round(FILM_DURATION * 60),
  progress: 0,
  etaSec: null,
  message: '',
};

const LOAD_LABELS: Record<string, string> = {
  'mixing the air': '调和海雾与空气散射',
  'drawing clouds': '烘焙多层物理云海',
  'filling the sea': '初始化 GPU 频谱海浪',
  'surveying the coast': '测绘喀斯特海岸线',
  'raising the cliffs': '雕塑三维喀斯特绝壁与海洞',
  'building the village': '搭建山崖渔村、灯塔与舟楫',
  'planting pines': '栽种七千余株海崖松林',
  'waking the gulls': '唤醒海鸥、飞瀑与虹雾',
  'warming shaders': '预编译 WebGPU 光影管线',
  ready: '就绪',
};

const PULL_SECONDS = PULL_END - PULL_START;
const PULL_SPAN = 7.4;
const DIVE_TO: [number[], number[]] = [[262, 13, 178], [168, 17, 62]];
const DRY = { amount: 0, slide: 0 };

export class KarstEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGPURenderer | null = null;
  private camera: THREE.PerspectiveCamera;
  private prevCamera: THREE.PerspectiveCamera;
  private world: World | null = null;
  private post: Post | null = null;
  private reveal: Reveal | null = null;
  private flight: FreeFlight | null = null;

  private caveSpot = new THREE.Vector3(70, 10, -15);
  private fallSpot = new THREE.Vector3(FALLS.x, 12, fallsPath().at(FALLS.lipY));

  private loading = true;
  private loadProgress = 0.02;
  private loadLabel = '初始化 WebGPU 渲染引擎';
  private filmTime = 0;
  private clock = 0;
  private playing = false;
  private started = false;
  private finished = false;
  private atmosphere: AtmosphereId = 'auto';
  private viewMode: ViewMode = 'film';
  private cameraTrack: CameraTrackId = 'fpv';
  private muted = false;
  private exportState: ExportState = { ...IDLE_EXPORT };
  private exportAbort: AbortController | null = null;

  // Smooth pull-back / free-flight state
  private out = 0;
  private outTarget = 0;
  private drift = 0;
  private curLight: any = null;
  private prevFreePose: any = null;
  private scale = 1;
  private frames = 0;
  private since = 0;
  private goodFrames = 0;

  // Audio state
  private actx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private soundtrackBuf: AudioBuffer | null = null;
  private ears: any = null;

  private rafId = 0;
  private disposed = false;
  private lastStamp: number | null = null;
  private lastHudEmit = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    container.appendChild(this.canvas);

    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.6, 60000);
    this.prevCamera = this.camera.clone();

    this.emitSnapshot(true);
    void this.boot();
  }

  private async boot() {
    try {
      if (!navigator.gpu) {
        this.callbacks.onError('当前浏览器未启用 WebGPU，请使用最新版 Chrome 或 Edge 浏览器体验完整实时光影与 GPU 海浪。');
        return;
      }
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) {
        this.callbacks.onError('未能获取支持 WebGPU 的显卡适配器，请开启浏览器硬件加速后重试。');
        return;
      }
      if (this.disposed) return;

      const requiredLimits: Record<string, number> = {};
      for (const [key, want] of [
        ['maxSampledTexturesPerShaderStage', 24],
        ['maxTextureDimension2D', 8192],
      ] as const) {
        requiredLimits[key] = Math.min(want, (adapter.limits as any)[key] ?? want);
      }

      const renderer = new THREE.WebGPURenderer({
        canvas: this.canvas,
        antialias: false,
        powerPreference: 'high-performance',
        requiredLimits,
      });
      await renderer.init();
      if (this.disposed) {
        renderer.dispose();
        return;
      }
      if (!renderer.backend?.isWebGPUBackend) {
        this.callbacks.onError('当前环境未能启动 WebGPU 后端，请使用支持 WebGPU 的桌面版 Chrome / Edge。');
        return;
      }
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      this.renderer = renderer;

      const world = new World(renderer);
      this.world = world;
      await world.build((f: number, label: string) => {
        if (this.disposed) return;
        this.loadProgress = Math.min(0.92, f * 0.92);
        this.loadLabel = LOAD_LABELS[label] || label;
        this.emitSnapshot(true);
      });
      if (this.disposed) return;

      this.reveal = new Reveal(renderer, { noise2D: world.noise2D, coast: world.coast });
      this.post = new Post(renderer, world);
      this.flight = new FreeFlight(this.canvas);
      this.flight.enabled = false;

      this.resize();
      window.addEventListener('resize', this.onResize);
      document.addEventListener('visibilitychange', this.onVisibility);

      // Warm up WebGPU pipelines once during loading so the crystal globe reveal never hitches
      this.loadProgress = 0.95;
      this.loadLabel = LOAD_LABELS['warming shaders'];
      this.emitSnapshot(true);
      const gpuDone = () => (renderer.backend as any).device.queue.onSubmittedWorkDone();
      for (const t of [0.2, 12, 23, 38, 48, 58]) {
        if (this.disposed) return;
        this.renderFilmFrame(t, 0);
        await gpuDone();
      }
      if (this.disposed) return;

      this.loading = false;
      this.loadProgress = 1;
      this.loadLabel = LOAD_LABELS.ready;
      this.emitSnapshot(true);

      // Synthesize the film soundtrack quietly in the background
      window.setTimeout(() => {
        if (this.disposed) return;
        renderSoundtrack()
          .then((buf: AudioBuffer) => {
            if (this.disposed) return;
            this.soundtrackBuf = buf;
            if (this.viewMode === 'film' && this.playing) {
              this.startFilmSound();
            }
          })
          .catch(() => {});
      }, 250);

      this.since = performance.now();
      this.lastStamp = null;
      this.rafId = requestAnimationFrame(this.loop);
    } catch (err) {
      if (!this.disposed) {
        this.callbacks.onError(`WebGPU 场景初始化失败：${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  private onResize = () => {
    if (this.exportState.active) return;
    this.resize();
  };

  private onVisibility = () => {
    if (document.hidden) {
      if (this.viewMode === 'film' && this.playing) {
        this.playing = false;
        this.stopFilmSound();
        this.emitSnapshot(true);
      }
      this.actx?.suspend().catch(() => {});
    } else {
      this.actx?.resume().catch(() => {});
    }
  };

  private resize() {
    if (!this.renderer || !this.post || !this.reveal) return;
    const cssW = Math.max(1, this.container.clientWidth);
    const cssH = Math.max(1, this.container.clientHeight);
    let w = cssW * Math.min(window.devicePixelRatio || 1, config.maxDpr);
    let h = cssH * Math.min(window.devicePixelRatio || 1, config.maxDpr);
    const k = Math.min(1, Math.sqrt(config.maxPixels / Math.max(1, w * h))) * this.scale;
    w = Math.max(2, Math.round(w * k));
    h = Math.max(2, Math.round(h * k));
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.prevCamera.aspect = cssW / cssH;
    this.post.setSize(w, h);
    this.reveal.setSize(w, h, this.post.u);
  }

  private ensureAudio() {
    if (!this.actx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      this.actx = new AC();
      this.masterGain = this.actx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.actx.destination);
    }
    this.actx.resume().catch(() => {});
  }

  private stopFilmSound() {
    try {
      this.sourceNode?.stop();
    } catch {}
    this.sourceNode?.disconnect();
    this.sourceNode = null;
  }

  private startFilmSound() {
    this.stopFilmSound();
    if (!this.soundtrackBuf || !this.actx || !this.masterGain) return;
    const src = this.actx.createBufferSource();
    src.buffer = this.soundtrackBuf;
    src.connect(this.masterGain);
    src.start(0, clamp(this.filmTime, 0, Math.max(0.05, this.soundtrackBuf.duration - 0.05)));
    this.sourceNode = src;
  }

  private hushEars(quiet: boolean) {
    if (!this.ears || !this.actx) return;
    this.ears.sound.master.gain.setTargetAtTime(quiet ? 0 : 0.9, this.actx.currentTime, 0.15);
  }

  private setPose(cam: THREE.PerspectiveCamera, pose: any, near: number) {
    placeCamera(cam, pose);
    cam.near = near;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  private drawFrame({ time, light, pose, prevPose, near, reveal: R, shutter, wet, free }: any) {
    if (!this.world || !this.post || !this.reveal) return;
    applyLighting(U, light);
    U.time.value = time;
    U.clip.value = R.clip;
    U.skyAlpha.value = R.skyAlpha;
    this.reveal.appear.value = R.appear;

    this.setPose(this.camera, pose, near);
    this.setPose(this.prevCamera, prevPose || pose, near);
    U.camPos.value.copy(this.camera.position);

    this.world.update(time, this.camera, this.prevCamera, free);

    const u = this.post.u;
    u.wet.value = wet.amount;
    u.slide.value = wet.slide;
    const e = this.camera.matrixWorld.elements;
    u.cam.value.copy(this.camera.position);
    u.right.value.set(e[0], e[1], e[2]);
    u.up.value.set(e[4], e[5], e[6]);
    u.fwd.value.set(-e[8], -e[9], -e[10]);
    const th = Math.tan((this.camera.fov * Math.PI) / 360);
    u.tanh.value.set(th * this.camera.aspect, th);
    u.prevVP.value.multiplyMatrices(this.prevCamera.projectionMatrix, this.prevCamera.matrixWorldInverse);
    u.blur.value = shutter;
    u.exposure.value = light.exposure * (1 + 0.75 * caveness(this.camera.position));
    u.time.value = time;
    u.golden.value = light.golden;

    const close = (spot: THREE.Vector3, a: number, b: number) =>
      1 - smoothstep(a, b, this.camera.position.distanceTo(spot));
    u.beams.value = close(this.caveSpot, 75, 105);
    u.mist.value.set(FALLS.x, 1, this.fallSpot.z + 2.5, R.active ? 0 : close(this.fallSpot, 150, 230));
    u.airOn.value = u.beams.value + u.mist.value.w > 0.001 ? 1 : 0;

    this.post.render(this.world.scene, this.camera, { reveal: R.active ? this.reveal : null });
  }

  private resolveLight(t: number, dt: number, isFree: boolean) {
    const target = isFree && this.atmosphere === 'auto'
      ? freeLighting(this.flight!.pos)
      : lightingForPreset(t, this.atmosphere);
    if (!this.curLight) {
      this.curLight = target;
    } else {
      const k = 1 - Math.exp(-Math.max(dt, 0.001) * 3.2);
      this.curLight = blendLighting(this.curLight, target, k);
    }
    return this.curLight;
  }

  private renderFilmFrame(t: number, shutterOverride?: number, dt = 0.016) {
    const light = this.resolveLight(t, dt, false);
    const pose = cameraAt(t, this.camera.aspect, this.cameraTrack);
    const prevPose = cameraAt(Math.max(0, t - 1 / 60), this.camera.aspect, this.cameraTrack);
    this.drawFrame({
      time: t,
      light,
      pose,
      prevPose,
      near: lerp(0.6, 40, smoothstep(41.8, 46, seaClock(t))),
      reveal: revealAt(t),
      shutter: shutterOverride === undefined ? shutterAt(t) : shutterOverride,
      wet: this.cameraTrack === 'fpv' ? dropsAt(t) : DRY,
      free: false,
    });
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const dt = this.lastStamp === null ? 0.016 : Math.min(0.1, Math.max(0.001, (now - this.lastStamp) / 1000));
    this.lastStamp = now;
    this.clock += dt;

    // Adaptive resolution scaler to keep steady 60fps on laptops & integrated GPUs
    if (++this.frames === 45) {
      const ms = (now - this.since) / this.frames;
      this.frames = 0;
      this.since = now;
      if (!document.hidden && ms < 200) {
        if (ms > 22 && this.scale > 0.58) {
          this.scale = Math.max(0.58, this.scale - 0.1);
          this.goodFrames = 0;
          this.resize();
        } else if (ms < 17.2 && this.scale < 1) {
          if (++this.goodFrames >= 6) {
            this.scale = Math.min(1, this.scale + 0.08);
            this.goodFrames = 0;
            this.resize();
          }
        } else {
          this.goodFrames = 0;
        }
      }
    }

    if (!this.started && this.viewMode === 'film') {
      // Living Frame 0 aerial hover matching the active camera track
      const pose = cameraAt(0.15, this.camera.aspect, this.cameraTrack);
      pose.pos.x += Math.sin(this.clock * 0.35) * 3.2;
      pose.pos.y += Math.cos(this.clock * 0.42) * 1.4;
      const light = this.resolveLight(0.15, dt, false);
      this.drawFrame({
        time: 200 + this.clock,
        light,
        pose,
        prevPose: pose,
        near: 0.6,
        reveal: revealAt(0),
        shutter: 0,
        wet: DRY,
        free: true,
      });
    } else if (this.viewMode === 'film') {
      if (this.playing) {
        this.filmTime += dt;
        if (this.filmTime >= FILM_LENGTH) {
          this.filmTime = FILM_LENGTH;
          this.playing = false;
          this.finished = true;
          this.stopFilmSound();
          this.emitSnapshot(true);
        }
      }
      this.renderFilmFrame(this.filmTime, this.playing ? undefined : 0, dt);
    } else {
      // 'desk' (outTarget = 1) or 'free' (outTarget = 0)
      const step = (dt / PULL_SECONDS) * 1.3;
      this.out = this.outTarget > this.out
        ? Math.min(this.outTarget, this.out + step)
        : Math.max(this.outTarget, this.out - step);

      if (this.flight) {
        this.flight.enabled = this.viewMode === 'free' && this.out === 0;
        if (this.flight.enabled) {
          this.flight.update(dt);
        }
      }

      this.drift = this.out >= 1 ? this.drift + dt : 0;
      const r = 40 + this.out * PULL_SPAN;
      const baseL = this.resolveLight(this.out > 0.5 ? PULL_END + 1 : this.filmTime, dt, this.viewMode === 'free');
      const roomBlend = smoothstep(40.2, 44.5, r);
      const L = roomBlend > 0.001 && this.atmosphere === 'auto'
        ? blendLighting(baseL, lightingAt(PULL_END + 1), roomBlend)
        : baseL;

      const from = this.flight!.pose(this.camera.aspect);
      const pose = this.out > 0
        ? pullFrom(from, this.out, 14 * Math.sin(Math.min(this.drift / 14, Math.PI / 2)), this.camera.aspect)
        : from;

      this.drawFrame({
        time: 200 + this.clock,
        light: L,
        pose,
        prevPose: this.prevFreePose || pose,
        near: lerp(0.6, 40, smoothstep(41.8, 46, r)),
        reveal: revealFrom(r),
        shutter: this.out > 0.02 && this.out < 0.98 ? 0.55 : this.viewMode === 'free' ? 0.45 : 0,
        wet: DRY,
        free: true,
      });
      this.prevFreePose = pose;
      this.ears?.update(pose, dt, this.out);
    }

    if (now - this.lastHudEmit > 90) {
      this.emitSnapshot(false);
      this.lastHudEmit = now;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private getActIndex(): number {
    const acts = FILM_ACTS_BY_TRACK[this.cameraTrack];
    for (let i = acts.length - 1; i >= 0; i--) {
      if (this.filmTime >= acts[i].start) return i;
    }
    return 0;
  }

  private emitSnapshot(force: boolean) {
    if (force) this.lastHudEmit = performance.now();
    this.callbacks.onSnapshot({
      loading: this.loading,
      loadProgress: this.loadProgress,
      loadLabel: this.loadLabel,
      time: this.filmTime,
      duration: FILM_DURATION,
      playing: this.playing,
      started: this.started,
      finished: this.finished,
      atmosphere: this.atmosphere,
      viewMode: this.viewMode,
      cameraTrack: this.cameraTrack,
      muted: this.muted,
      actIndex: this.getActIndex(),
      exportState: { ...this.exportState },
    });
  }

  // ==================== Public Controls ====================

  public startFilm() {
    if (this.loading) return;
    this.ensureAudio();
    this.started = true;
    this.finished = false;
    this.viewMode = 'film';
    if (this.flight) {
      this.flight.enabled = false;
      this.flight.release();
    }
    this.hushEars(true);
    if (this.filmTime >= FILM_LENGTH - 0.3) {
      this.filmTime = 0;
    }
    this.playing = true;
    this.startFilmSound();
    this.emitSnapshot(true);
  }

  public togglePlay() {
    if (this.loading) return;
    this.ensureAudio();
    if (!this.started) {
      this.startFilm();
      return;
    }
    if (this.viewMode !== 'film') {
      this.setViewMode('film');
      return;
    }
    if (this.finished || this.filmTime >= FILM_LENGTH - 0.15) {
      this.filmTime = 0;
      this.finished = false;
      this.playing = true;
      this.startFilmSound();
    } else {
      this.playing = !this.playing;
      if (this.playing) this.startFilmSound();
      else this.stopFilmSound();
    }
    this.emitSnapshot(true);
  }

  public seek(t: number) {
    if (this.loading) return;
    this.ensureAudio();
    this.started = true;
    this.filmTime = clamp(t, 0, FILM_LENGTH - 0.05);
    this.finished = this.filmTime >= FILM_LENGTH - 0.1;
    if (this.viewMode !== 'film') {
      this.viewMode = 'film';
      if (this.flight) {
        this.flight.enabled = false;
        this.flight.release();
      }
      this.hushEars(true);
    }
    if (this.playing) this.startFilmSound();
    this.emitSnapshot(true);
  }

  public setAtmosphere(id: AtmosphereId) {
    this.atmosphere = id;
    this.emitSnapshot(true);
  }

  public setCameraTrack(track: CameraTrackId) {
    if (this.cameraTrack === track || this.exportState.active) return;
    this.cameraTrack = track;
    if (this.started && this.viewMode !== 'film') {
      this.setViewMode('film');
      return;
    }
    this.emitSnapshot(true);
  }

  public setViewMode(mode: ViewMode) {
    if (this.loading) return;
    this.ensureAudio();
    this.started = true;
    const prevMode = this.viewMode;
    this.viewMode = mode;

    if (mode === 'film') {
      this.out = 0;
      this.outTarget = 0;
      if (this.flight) {
        this.flight.enabled = false;
        this.flight.release();
      }
      this.hushEars(true);
      if (this.filmTime >= FILM_LENGTH - 0.5) {
        this.filmTime = 0;
        this.finished = false;
      }
      this.playing = true;
      this.startFilmSound();
    } else if (mode === 'desk') {
      this.playing = false;
      this.stopFilmSound();
      if (this.flight) {
        if (prevMode === 'film') {
          this.flight.lookAt(...DIVE_TO);
        }
        this.flight.enabled = false;
        this.flight.release();
      }
      this.out = prevMode === 'film' && this.filmTime >= PULL_START ? 1 : this.out;
      this.outTarget = 1;
      this.drift = this.out >= 1 ? FILM_LENGTH - SETTLE : 0;
      this.ears ??= liveEars(this.actx, this.masterGain);
      this.hushEars(false);
    } else {
      // 'free'
      this.playing = false;
      this.stopFilmSound();
      if (this.flight) {
        if (prevMode === 'film' && this.filmTime < PULL_START) {
          const p = cameraAt(this.filmTime, this.camera.aspect, this.cameraTrack);
          this.flight.lookAt(p.pos.toArray(), p.look.toArray());
        } else if (prevMode === 'film') {
          this.flight.lookAt(...DIVE_TO);
        }
        this.flight.enabled = true;
        this.flight.moved = false;
      }
      this.outTarget = 0;
      this.ears ??= liveEars(this.actx, this.masterGain);
      this.hushEars(false);
    }
    this.emitSnapshot(true);
  }

  public toggleMute() {
    this.ensureAudio();
    this.muted = !this.muted;
    if (this.masterGain && this.actx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.actx.currentTime, 0.05);
    }
    this.emitSnapshot(true);
  }

  public async startExport(preset: VideoExportPreset = '4k60') {
    if (this.loading || this.exportState.active || !this.renderer || !this.post || !this.reveal || !this.world) {
      return;
    }

    // Pause live playback and cancel rAF loop while rendering deterministically frame by frame
    this.playing = false;
    this.stopFilmSound();
    this.hushEars(true);
    if (this.flight) {
      this.flight.enabled = false;
      this.flight.release();
    }
    cancelAnimationFrame(this.rafId);

    const abort = new AbortController();
    this.exportAbort = abort;
    const totalFrames = Math.round(FILM_LENGTH * 60);
    this.exportState = {
      active: true,
      preset,
      stage: 'preparing',
      frame: 0,
      totalFrames,
      progress: 0,
      etaSec: null,
      message: '准备导出 60fps MP4…',
    };
    this.emitSnapshot(true);

    const renderer = this.renderer;
    const post = this.post;
    const reveal = this.reveal;
    const gpuDone = () => (renderer.backend as any).device.queue.onSubmittedWorkDone();

    try {
      const outcome = await exportOfflineMp4({
        preset,
        duration: FILM_LENGTH,
        canvas: this.canvas,
        atmosphereLabel: `${TRACK_FILENAMES[this.cameraTrack]}-${ATMOSPHERE_FILENAMES[this.atmosphere]}`,
        signal: abort.signal,
        prepareResolution: (w, h) => {
          renderer.setPixelRatio(1);
          renderer.setSize(w, h, false);
          this.camera.aspect = this.prevCamera.aspect = w / h;
          post.setSize(w, h);
          reveal.setSize(w, h, post.u);
        },
        renderFrame: (t, i, fps) => {
          const light = lightingForPreset(t, this.atmosphere);
          const pose = cameraAt(t, this.camera.aspect, this.cameraTrack);
          const prevPose = cameraAt(Math.max(0, (i - 1) / fps), this.camera.aspect, this.cameraTrack);
          this.drawFrame({
            time: t,
            light,
            pose,
            prevPose,
            near: lerp(0.6, 40, smoothstep(41.8, 46, seaClock(t))),
            reveal: revealAt(t),
            shutter: shutterAt(t),
            wet: this.cameraTrack === 'fpv' ? dropsAt(t) : DRY,
            free: false,
          });
        },
        waitGpu: gpuDone,
        getSoundtrack: (sr) => renderSoundtrack(sr),
        onProgress: (info) => {
          this.exportState = {
            active: info.stage !== 'done',
            preset,
            stage: info.stage,
            frame: info.frame,
            totalFrames: info.totalFrames,
            progress: info.totalFrames > 0 ? info.frame / info.totalFrames : 0,
            etaSec: info.etaSec,
            message: info.message,
          };
          this.emitSnapshot(true);
        },
      });

      if (outcome === 'cancelled') {
        this.exportState = { ...IDLE_EXPORT };
        this.emitSnapshot(true);
      }
    } catch (err) {
      this.exportState = {
        active: false,
        preset,
        stage: 'error',
        frame: this.exportState.frame,
        totalFrames,
        progress: this.exportState.progress,
        etaSec: null,
        message: err instanceof Error ? err.message : '视频导出失败，请重试或尝试 1080p 预设。',
      };
      this.emitSnapshot(true);
    } finally {
      this.exportAbort = null;
      if (this.exportState.active) {
        this.exportState = { ...IDLE_EXPORT };
      }
      if (!this.disposed) {
        this.resize();
        this.lastStamp = null;
        this.emitSnapshot(true);
        this.rafId = requestAnimationFrame(this.loop);
      }
    }
  }

  public cancelExport() {
    this.exportAbort?.abort();
  }

  public dismissExportStatus() {
    if (this.exportState.active) return;
    this.exportState = { ...IDLE_EXPORT };
    this.emitSnapshot(true);
  }

  public dispose() {
    this.disposed = true;
    this.exportAbort?.abort();
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.stopFilmSound();
    this.flight?.release();
    try {
      this.actx?.close();
    } catch {}
    try {
      this.renderer?.dispose();
    } catch {}
    if (this.canvas.parentElement === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
