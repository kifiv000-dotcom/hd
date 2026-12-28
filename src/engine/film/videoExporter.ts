// Deterministic offline frame-by-frame 4K / 1080p 60fps MP4 exporter using WebCodecs + mp4-muxer.
// Renders every single frame at exact 1/60s intervals on the user's GPU with zero dropped frames
// and muxes the procedural stereo soundtrack directly into a downloadable MP4 file.
import {
  ArrayBufferTarget,
  FileSystemWritableFileStreamTarget,
  Muxer,
} from 'mp4-muxer';
import { VideoExportPreset } from '../types';

export interface ExportPresetSpec {
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  label: string;
  fileSuffix: string;
}

export const EXPORT_PRESETS: Record<VideoExportPreset, ExportPresetSpec> = {
  '4k60': {
    width: 3840,
    height: 2160,
    fps: 60,
    bitrate: 36_000_000,
    label: '4K · 60fps',
    fileSuffix: '4K-60fps',
  },
  '1080p60': {
    width: 1920,
    height: 1080,
    fps: 60,
    bitrate: 16_000_000,
    label: '1080p · 60fps',
    fileSuffix: '1080p-60fps',
  },
};

export interface OfflineExportOptions {
  preset: VideoExportPreset;
  duration: number;
  canvas: HTMLCanvasElement;
  atmosphereLabel: string;
  signal: AbortSignal;
  prepareResolution: (width: number, height: number) => void;
  renderFrame: (timeSec: number, frameIndex: number, fps: number) => void;
  waitGpu: () => Promise<void>;
  getSoundtrack: (sampleRate: number) => Promise<AudioBuffer | null>;
  onProgress: (info: {
    stage: 'preparing' | 'rendering' | 'encoding' | 'done';
    frame: number;
    totalFrames: number;
    etaSec: number | null;
    message: string;
  }) => void;
}

type MuxerVideoCodec = 'avc' | 'vp9' | 'av1';
type MuxerAudioCodec = 'aac' | 'opus';

async function pickVideoConfig(spec: ExportPresetSpec): Promise<{
  muxerCodec: MuxerVideoCodec;
  config: VideoEncoderConfig;
} | null> {
  const candidates: Array<{
    muxerCodec: MuxerVideoCodec;
    codec: string;
    hw: HardwareAcceleration;
    avc?: { format: 'avc' };
  }> = [
    { muxerCodec: 'avc', codec: 'avc1.640034', hw: 'prefer-hardware', avc: { format: 'avc' } },
    { muxerCodec: 'avc', codec: 'avc1.640033', hw: 'prefer-hardware', avc: { format: 'avc' } },
    { muxerCodec: 'avc', codec: 'avc1.4d0034', hw: 'prefer-hardware', avc: { format: 'avc' } },
    { muxerCodec: 'avc', codec: 'avc1.640034', hw: 'no-preference', avc: { format: 'avc' } },
    { muxerCodec: 'avc', codec: 'avc1.640033', hw: 'no-preference', avc: { format: 'avc' } },
    { muxerCodec: 'vp9', codec: 'vp09.00.51.08', hw: 'no-preference' },
    { muxerCodec: 'av1', codec: 'av01.0.13M.08', hw: 'no-preference' },
  ];

  for (const c of candidates) {
    const cfg: VideoEncoderConfig = {
      codec: c.codec,
      width: spec.width,
      height: spec.height,
      bitrate: spec.bitrate,
      framerate: spec.fps,
      hardwareAcceleration: c.hw,
      latencyMode: 'quality',
      ...(c.avc ? { avc: c.avc } : {}),
    };
    try {
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) {
        return { muxerCodec: c.muxerCodec, config: support.config ?? cfg };
      }
    } catch {
      // Try next codec candidate
    }
  }
  return null;
}

async function pickAudioConfig(sampleRate: number): Promise<{
  muxerCodec: MuxerAudioCodec;
  config: AudioEncoderConfig;
} | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return null;
  }
  const candidates: Array<{ muxerCodec: MuxerAudioCodec; codec: string; sr: number }> = [
    { muxerCodec: 'aac', codec: 'mp4a.40.2', sr: sampleRate },
    { muxerCodec: 'opus', codec: 'opus', sr: 48000 },
  ];
  for (const c of candidates) {
    const cfg: AudioEncoderConfig = {
      codec: c.codec,
      sampleRate: c.sr,
      numberOfChannels: 2,
      bitrate: 192_000,
    };
    try {
      const support = await AudioEncoder.isConfigSupported(cfg);
      if (support.supported) {
        return { muxerCodec: c.muxerCodec, config: support.config ?? cfg };
      }
    } catch {
      // Try next audio codec
    }
  }
  return null;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const yieldFrame = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

export async function exportOfflineMp4(opts: OfflineExportOptions): Promise<'saved' | 'cancelled'> {
  const spec = EXPORT_PRESETS[opts.preset];
  const totalFrames = Math.round(opts.duration * spec.fps);
  const suggestedName = `青岚琉璃-${opts.atmosphereLabel}-${spec.fileSuffix}.mp4`;

  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    throw new Error('当前浏览器不支持 WebCodecs 视频编码，请使用最新版桌面 Chrome 或 Edge 导出 4K 60fps MP4。');
  }

  // Try direct-to-disk streaming first (saves RAM for 4K60); fall back seamlessly in iframes
  let writable: FileSystemWritableFileStream | null = null;
  const picker = (window as any).showSaveFilePicker;
  if (typeof picker === 'function') {
    try {
      const handle = await picker({
        suggestedName,
        types: [{ description: 'MP4 视频文件', accept: { 'video/mp4': ['.mp4'] } }],
      });
      writable = await handle.createWritable();
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return 'cancelled';
      }
      // Cross-origin iframe or unsupported picker -> fall back to in-memory ArrayBufferTarget
      writable = null;
    }
  }

  opts.onProgress({
    stage: 'preparing',
    frame: 0,
    totalFrames,
    etaSec: null,
    message: `正在初始化 ${spec.label} 硬件编码器与声景轨…`,
  });

  const videoChoice = await pickVideoConfig(spec);
  if (!videoChoice) {
    if (writable) await writable.abort().catch(() => {});
    throw new Error(`当前显卡或浏览器不支持 ${spec.label} 编码，请尝试切换为 1080p · 60fps 或开启硬件加速。`);
  }

  // Synthesize or fetch full stereo soundtrack (48kHz for universal AAC/Opus compatibility)
  const audioChoice = await pickAudioConfig(48000);
  let audioBuf: AudioBuffer | null = null;
  if (audioChoice) {
    try {
      audioBuf = await opts.getSoundtrack(audioChoice.config.sampleRate);
    } catch {
      audioBuf = null;
    }
  }

  if (opts.signal.aborted) {
    if (writable) await writable.abort().catch(() => {});
    return 'cancelled';
  }

  const useAudio = Boolean(audioChoice && audioBuf);
  const memTarget = writable ? null : new ArrayBufferTarget();
  const target = writable ? new FileSystemWritableFileStreamTarget(writable) : memTarget!;

  const muxer = new Muxer({
    target,
    video: {
      codec: videoChoice.muxerCodec,
      width: spec.width,
      height: spec.height,
      frameRate: spec.fps,
    },
    ...(useAudio
      ? {
          audio: {
            codec: audioChoice!.muxerCodec,
            numberOfChannels: 2,
            sampleRate: audioBuf!.sampleRate,
          },
        }
      : {}),
    fastStart: writable ? false : 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });
  videoEncoder.configure(videoChoice.config);

  let audioEncoder: AudioEncoder | null = null;
  if (useAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure(audioChoice!.config);
  }

  try {
    // Resize WebGPU pipeline to exact target output resolution (e.g., 3840x2160)
    opts.prepareResolution(spec.width, spec.height);
    // Warm one frame so any resized render-target pipeline bind groups settle cleanly
    opts.renderFrame(0, 0, spec.fps);
    await opts.waitGpu();

    const startTime = performance.now();
    const frameDurUs = Math.round(1_000_000 / spec.fps);

    for (let i = 0; i < totalFrames; i++) {
      if (opts.signal.aborted) {
        if (writable) await writable.abort().catch(() => {});
        return 'cancelled';
      }
      if (encoderError) throw encoderError;

      const t = i / spec.fps;
      opts.renderFrame(t, i, spec.fps);
      await opts.waitGpu();

      // Throttle if hardware video encoder queue builds up
      while (videoEncoder.encodeQueueSize > 6) {
        if (opts.signal.aborted) {
          if (writable) await writable.abort().catch(() => {});
          return 'cancelled';
        }
        if (encoderError) throw encoderError;
        await new Promise((r) => window.setTimeout(r, 8));
      }

      const timestampUs = Math.round((i * 1_000_000) / spec.fps);
      const vf = new VideoFrame(opts.canvas, {
        timestamp: timestampUs,
        duration: frameDurUs,
      });
      videoEncoder.encode(vf, { keyFrame: i % (spec.fps * 2) === 0 });
      vf.close();

      if (i % 2 === 1 || i === totalFrames - 1) {
        const elapsed = (performance.now() - startTime) / 1000;
        const done = i + 1;
        const rate = done / Math.max(elapsed, 0.05);
        const etaSec = Math.max(0, (totalFrames - done) / Math.max(rate, 0.1));
        opts.onProgress({
          stage: 'rendering',
          frame: done,
          totalFrames,
          etaSec,
          message: `逐帧渲染 ${spec.label} · ${done} / ${totalFrames} 帧`,
        });
        await yieldFrame();
      }
    }

    opts.onProgress({
      stage: 'encoding',
      frame: totalFrames,
      totalFrames,
      etaSec: 0,
      message: '正在混录立体声景并封装 MP4 文件…',
    });
    await yieldFrame();

    // Encode full procedural stereo soundtrack into the MP4 audio track
    if (useAudio && audioEncoder && audioBuf) {
      const ch0 = audioBuf.getChannelData(0);
      const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : ch0;
      const sr = audioBuf.sampleRate;
      const totalSamples = Math.min(audioBuf.length, Math.round(opts.duration * sr));
      const chunkFrames = 4096;

      for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
        if (opts.signal.aborted) {
          if (writable) await writable.abort().catch(() => {});
          return 'cancelled';
        }
        const count = Math.min(chunkFrames, totalSamples - offset);
        const planar = new Float32Array(count * 2);
        planar.set(ch0.subarray(offset, offset + count), 0);
        planar.set(ch1.subarray(offset, offset + count), count);
        const ad = new AudioData({
          format: 'f32-planar',
          sampleRate: sr,
          numberOfFrames: count,
          numberOfChannels: 2,
          timestamp: Math.round((offset / sr) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(ad);
        ad.close();
        while (audioEncoder.encodeQueueSize > 12) {
          await new Promise((r) => window.setTimeout(r, 4));
        }
      }
      await audioEncoder.flush();
    }

    await videoEncoder.flush();
    if (encoderError) throw encoderError;

    muxer.finalize();

    if (writable) {
      await writable.close();
    } else if (memTarget) {
      const blob = new Blob([memTarget.buffer], { type: 'video/mp4' });
      triggerDownload(blob, suggestedName);
    }

    opts.onProgress({
      stage: 'done',
      frame: totalFrames,
      totalFrames,
      etaSec: 0,
      message: `${spec.label} MP4 导出完成`,
    });
    return 'saved';
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {}
    try {
      if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {}
  }
}
