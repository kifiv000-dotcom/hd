import { useCallback, useEffect, useRef, useState } from 'react';
import { FilmHud } from './components/FilmHud';
import { KarstEngine } from './engine/KarstEngine';
import { AtmosphereId, CameraTrackId, FILM_DURATION, HudSnapshot, VideoExportPreset, ViewMode } from './engine/types';

const INITIAL_SNAPSHOT: HudSnapshot = {
  loading: true,
  loadProgress: 0.02,
  loadLabel: '初始化 WebGPU 渲染引擎',
  time: 0,
  duration: FILM_DURATION,
  playing: false,
  started: false,
  finished: false,
  atmosphere: 'auto',
  viewMode: 'film',
  cameraTrack: 'fpv',
  muted: false,
  actIndex: 0,
  exportState: {
    active: false,
    preset: '4k60',
    stage: 'idle',
    frame: 0,
    totalFrames: Math.round(FILM_DURATION * 60),
    progress: 0,
    etaSec: null,
    message: '',
  },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KarstEngine | null>(null);

  const [snapshot, setSnapshot] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [dockOpen, setDockOpen] = useState(true);
  const [gpuError, setGpuError] = useState<string | null>(null);

  const handleSnapshot = useCallback((next: HudSnapshot) => {
    setSnapshot(next);
  }, []);

  const handleError = useCallback((message: string) => {
    setGpuError(message);
  }, []);

  const callbacksRef = useRef({
    onSnapshot: handleSnapshot,
    onError: handleError,
  });
  callbacksRef.current = {
    onSnapshot: handleSnapshot,
    onError: handleError,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new KarstEngine(container, {
      onSnapshot: (snap) => callbacksRef.current.onSnapshot(snap),
      onError: (msg) => callbacksRef.current.onError(msg),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard shortcuts: Enter/Space to play, H to toggle dock, M to mute, 1/2/3/4 for atmosphere
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const engine = engineRef.current;
      if (!engine || snapshot.loading || snapshot.exportState.active) return;

      if (e.code === 'KeyH') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'KeyM') {
        engine.toggleMute();
      } else if (e.code === 'Digit1') {
        engine.setAtmosphere('auto');
      } else if (e.code === 'Digit2') {
        engine.setAtmosphere('morning');
      } else if (e.code === 'Digit3') {
        engine.setAtmosphere('sunset');
      } else if (e.code === 'Digit4') {
        engine.setAtmosphere('night');
      } else if (e.code === 'Enter') {
        if (!snapshot.started) engine.startFilm();
      } else if (e.code === 'Space' && snapshot.viewMode !== 'free') {
        e.preventDefault();
        engine.togglePlay();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [snapshot.loading, snapshot.started, snapshot.viewMode]);

  const onStartFilm = useCallback(() => engineRef.current?.startFilm(), []);
  const onTogglePlay = useCallback(() => engineRef.current?.togglePlay(), []);
  const onSeek = useCallback((t: number) => engineRef.current?.seek(t), []);
  const onSetAtmosphere = useCallback((id: AtmosphereId) => engineRef.current?.setAtmosphere(id), []);
  const onSetViewMode = useCallback((mode: ViewMode) => engineRef.current?.setViewMode(mode), []);
  const onSetCameraTrack = useCallback((track: CameraTrackId) => engineRef.current?.setCameraTrack(track), []);
  const onToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const onToggleDock = useCallback(() => setDockOpen((prev) => !prev), []);
  const onStartExport = useCallback((preset: VideoExportPreset) => {
    void engineRef.current?.startExport(preset);
  }, []);
  const onCancelExport = useCallback(() => engineRef.current?.cancelExport(), []);
  const onDismissExport = useCallback(() => engineRef.current?.dismissExportStatus(), []);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#090e12]">
      {/* Isolated WebGPU Canvas Container */}
      <div
        ref={mountRef}
        className={`fixed inset-0 h-full w-full ${snapshot.viewMode === 'free' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
      />

      {/* Graceful WebGPU Requirement Guidance */}
      {gpuError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090e12] px-6 text-center">
          <div className="max-w-md rounded-xl border border-white/12 bg-[#121a20] p-7">
            <h2 className="font-editorial text-xl font-semibold text-[#f5f0e6] mb-2">
              青岚琉璃 · 需要 WebGPU 支持
            </h2>
            <p className="text-sm text-[#c7d0cd] leading-relaxed mb-5">{gpuError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#266e5e] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2f8471] cursor-pointer"
            >
              重新检测
            </button>
          </div>
        </div>
      )}

      {/* Minimalist Overlay & Collapsible Film Control Dock */}
      {!gpuError && (
        <FilmHud
          snapshot={snapshot}
          dockOpen={dockOpen}
          onToggleDock={onToggleDock}
          onStartFilm={onStartFilm}
          onTogglePlay={onTogglePlay}
          onSeek={onSeek}
          onSetAtmosphere={onSetAtmosphere}
          onSetViewMode={onSetViewMode}
          onSetCameraTrack={onSetCameraTrack}
          onToggleMute={onToggleMute}
          onStartExport={onStartExport}
          onCancelExport={onCancelExport}
          onDismissExport={onDismissExport}
        />
      )}
    </main>
  );
}
