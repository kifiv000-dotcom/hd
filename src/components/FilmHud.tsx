import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Eye,
  Film,
  Moon,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AtmosphereId,
  CameraTrackId,
  FILM_ACTS_BY_TRACK,
  HudSnapshot,
  VideoExportPreset,
  ViewMode,
} from '../engine/types';

interface FilmHudProps {
  snapshot: HudSnapshot;
  dockOpen: boolean;
  onToggleDock: () => void;
  onStartFilm: () => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSetAtmosphere: (id: AtmosphereId) => void;
  onSetViewMode: (mode: ViewMode) => void;
  onSetCameraTrack: (track: CameraTrackId) => void;
  onToggleMute: () => void;
  onStartExport: (preset: VideoExportPreset) => void;
  onCancelExport: () => void;
  onDismissExport: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const ATMOSPHERE_OPTIONS: Array<{ id: AtmosphereId; label: string; icon: React.ReactNode }> = [
  { id: 'auto', label: '随片', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'morning', label: '晨雾', icon: <Sunrise className="w-3.5 h-3.5" /> },
  { id: 'sunset', label: '日落', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'night', label: '月夜', icon: <Moon className="w-3.5 h-3.5" /> },
];

const VIEW_OPTIONS: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
  { id: 'film', label: '一镜巡航', icon: <Film className="w-3.5 h-3.5" /> },
  { id: 'desk', label: '窗台全景', icon: <Eye className="w-3.5 h-3.5" /> },
  { id: 'free', label: '自由飞行', icon: <Compass className="w-3.5 h-3.5" /> },
];

const TRACK_OPTIONS: Array<{ id: CameraTrackId; label: string; icon: React.ReactNode }> = [
  { id: 'fpv', label: '绕塔海洞', icon: <Film className="w-3.5 h-3.5" /> },
  { id: 'island', label: '岛巅云游', icon: <Mountain className="w-3.5 h-3.5" /> },
];

export const FilmHud: React.FC<FilmHudProps> = ({
  snapshot,
  dockOpen,
  onToggleDock,
  onStartFilm,
  onTogglePlay,
  onSeek,
  onSetAtmosphere,
  onSetViewMode,
  onSetCameraTrack,
  onToggleMute,
  onStartExport,
  onCancelExport,
  onDismissExport,
}) => {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const acts = FILM_ACTS_BY_TRACK[snapshot.cameraTrack] ?? FILM_ACTS_BY_TRACK.fpv;
  const act = acts[snapshot.actIndex] ?? acts[0];
  const progressPct = snapshot.duration > 0 ? (snapshot.time / snapshot.duration) * 100 : 0;
  const exp = snapshot.exportState;

  const triggerExport = (preset: VideoExportPreset) => {
    setExportMenuOpen(false);
    onStartExport(preset);
  };

  // Sleek Loading Screen while WebGPU FFT ocean, clouds & 3D Surface-Nets karst island build
  if (snapshot.loading) {
    const pct = Math.min(100, Math.max(2, Math.round(snapshot.loadProgress * 100)));
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#090e12] px-6 text-center">
        <p className="text-xs tracking-[0.26em] text-[#8ebcae] mb-2">
          WEBGPU 实时三维光影构建中
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#f5f0e6] tracking-wider mb-1">
          青岚琉璃
        </h1>
        <p className="font-latin-serif text-sm italic text-[#b9c4c0] mb-8">
          Karst Terrarium
        </p>
        <div className="w-64 sm:w-80 h-1 rounded-full bg-white/10 overflow-hidden mb-3">
          <div
            className="h-full bg-[#4ca892] transition-[width] duration-200 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center gap-3 text-xs text-[#c7d0cd] tabular-nums">
          <span>{snapshot.loadLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#88d8c4]">{pct}%</span>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top-Left Minimal Editorial Title & Current Act Caption */}
      <div className="px-6 pt-5 sm:px-8 sm:pt-6">
        <div
          className="inline-flex flex-col gap-0.5 transition-opacity duration-300"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.68)' }}
        >
          <div className="flex items-baseline gap-3">
            <h1 className="font-editorial text-lg sm:text-xl font-semibold tracking-wider text-[#f5f0e6] whitespace-nowrap">
              青岚琉璃
            </h1>
            <span className="font-latin-serif text-xs sm:text-sm italic tracking-wide text-[#d4cec0]/85 whitespace-nowrap">
              Karst Terrarium
            </span>
          </div>
          {snapshot.started && (
            <div className="flex items-center gap-2 text-xs text-[#e5dfd2]/88 tracking-wide">
              {snapshot.viewMode === 'film' && (
                <>
                  <span>{act.label}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#c8d8d2]">{act.subtitle}</span>
                </>
              )}
              {snapshot.viewMode === 'desk' && (
                <span>窗台全景 · 静观琉璃生态球</span>
              )}
              {snapshot.viewMode === 'free' && (
                <span>自由飞行 · WASD 移动 · 鼠标拖拽或点击锁定视角 · E/Q 升降 · Shift 加速</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Live Offline 4K 60fps Export Progress Overlay (keeps upper 75% canvas clear for live frame preview) */}
      {exp.active && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
          <div className="w-full max-w-xl rounded-xl border border-white/15 bg-[#0c1216]/94 px-5 py-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[#f4efe4]">
                <Download className="w-4 h-4 text-[#7fd6be]" />
                <span>正在离线逐帧渲染 MP4（{exp.preset === '4k60' ? '4K · 60fps' : '1080p · 60fps'}）</span>
              </div>
              <button
                type="button"
                onClick={onCancelExport}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-[#d6d0c4] hover:bg-white/12 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                取消导出
              </button>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden mb-2.5">
              <div
                className="h-full bg-[#4ca892] transition-[width] duration-150 ease-out"
                style={{ width: `${Math.min(100, Math.max(2, Math.round(exp.progress * 100)))}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-[#bcc7c4] tabular-nums">
              <span className="truncate">{exp.message}</span>
              <div className="shrink-0 flex items-center gap-2 font-mono">
                <span className="text-[#88d8c4]">{Math.round(exp.progress * 100)}%</span>
                {exp.etaSec !== null && exp.etaSec > 0 && (
                  <span className="text-[#9eaaa7]">预计剩余 {formatTime(exp.etaSec)}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Complete / Error Toast Strip */}
      {!exp.active && (exp.stage === 'done' || exp.stage === 'error') && (
        <div className="pointer-events-auto fixed top-5 right-5 z-30 flex items-center gap-3 rounded-lg border border-white/15 bg-[#0e1519]/95 px-4 py-2.5 text-xs shadow-2xl max-w-md">
          {exp.stage === 'done' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#7fd6be]" />
          ) : (
            <X className="w-4 h-4 shrink-0 text-[#e07a68]" />
          )}
          <span className={exp.stage === 'done' ? 'text-[#ece6da]' : 'text-[#f2b5a9]'}>{exp.message}</span>
          <button
            type="button"
            onClick={onDismissExport}
            aria-label="关闭提示"
            className="ml-1 text-[#9ca7a4] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Opening Intro Overlay (Lower Scrim — leaves upper 65% living karst bay 100% unobstructed) */}
      {!snapshot.started && !exp.active && (
        <div
          className="pointer-events-auto fixed inset-x-0 bottom-0 flex flex-col items-center px-6 pb-12 pt-28 text-center"
          style={{
            background:
              'linear-gradient(to top, rgba(8, 13, 16, 0.90) 0%, rgba(8, 13, 16, 0.56) 52%, rgba(8, 13, 16, 0) 100%)',
          }}
        >
          <p className="text-xs tracking-[0.22em] text-[#b9d6cc] mb-2">
            东方青岚海岛 · WEBGPU 一镜到底 3D 实时短片
          </p>
          <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#f7f2e8] tracking-wider mb-3">
            青岚琉璃
          </h2>
          <p className="max-w-lg text-sm sm:text-base text-[#d8d3c8]/90 leading-relaxed mb-7">
            {snapshot.cameraTrack === 'island'
              ? '一分钟岛巅云游一镜到底：高空掠过东海喀斯特群峰与松林脊线，俯冲三叠飞瀑崖顶、360° 环绕天坑幽潭，沿黛瓦背山峰墙滑翔过望云塔顶与渔火港湾。'
              : '一分钟 FPV 无人机一镜到底：极速环绕望云古塔，360° 桶滚穿行双海拱、飞瀑海洞与天坑螺旋拉升，暮色掠过疏朗渔港与水面点点渔火倒影，定格琉璃生态球。'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onStartFilm}
              className="inline-flex items-center gap-2.5 rounded-lg bg-[#266e5e] px-7 py-3 text-sm font-medium text-[#f8f5ee] shadow-lg transition-transform duration-150 hover:bg-[#2f8270] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7ad1bc] whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              开始巡航
            </button>

            <button
              type="button"
              onClick={() => onSetViewMode('desk')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#12191d]/80 px-5 py-3 text-sm font-medium text-[#e9e4d9] transition-colors duration-150 hover:border-white/40 hover:bg-[#1a2328] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              窗台全景
            </button>

            <button
              type="button"
              onClick={() => triggerExport('4k60')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#4ca892]/45 bg-[#12201d]/85 px-5 py-3 text-sm font-medium text-[#c8efe3] transition-colors duration-150 hover:border-[#7fd6be]/70 hover:bg-[#19302b] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#7fd6be]" />
              导出 4K 60fps
            </button>
          </div>

          {/* Quick route & atmosphere preview selector */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-[#cfc9bc]">
            <div className="flex items-center gap-2">
              <span>运镜航线</span>
              <span aria-hidden="true">·</span>
              <div className="inline-flex items-center gap-1 rounded-md bg-[#11171b]/90 p-1 border border-white/10">
                {TRACK_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetCameraTrack(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      snapshot.cameraTrack === opt.id
                        ? 'bg-[#2a6d5e] text-[#f7f4ec]'
                        : 'text-[#c9c4b8] hover:text-white'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span>实时氛围</span>
              <span aria-hidden="true">·</span>
              <div className="inline-flex items-center gap-1 rounded-md bg-[#11171b]/90 p-1 border border-white/10">
                {ATMOSPHERE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetAtmosphere(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      snapshot.atmosphere === opt.id
                        ? 'bg-[#2a6d5e] text-[#f7f4ec]'
                        : 'text-[#c9c4b8] hover:text-white'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post-film quiet action strip */}
      {snapshot.started && snapshot.finished && snapshot.viewMode === 'film' && dockOpen && (
        <div className="pointer-events-auto mx-auto mb-3 flex items-center gap-3 rounded-lg border border-white/15 bg-[#0e1418]/90 px-4 py-2 text-xs text-[#ebe5d8]">
          <span>一镜到底已定格于窗台琉璃生态球</span>
          <span aria-hidden="true" className="text-white/30">|</span>
          <button
            type="button"
            onClick={() => onSetViewMode('free')}
            className="inline-flex items-center gap-1.5 font-medium text-[#7fd6be] hover:text-[#a8ead7] whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            进入自由飞行
          </button>
          <button
            type="button"
            onClick={onStartFilm}
            className="inline-flex items-center gap-1.5 font-medium text-[#f2eadc] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重播
          </button>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, No backdrop-filter) */}
      {snapshot.started && !exp.active && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3 sm:px-6">
          <div
            className="pointer-events-auto transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: dockOpen ? 'translateY(0)' : 'translateY(calc(100% + 12px))',
              width: 'min(940px, 95vw)',
            }}
          >
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onToggleDock}
                aria-label={dockOpen ? '收起控制栏' : '展开控制栏'}
                className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-md border border-b-0 border-white/12 bg-[#0e1418]/88 px-3.5 py-1 text-[11px] font-medium text-[#d3cec2] transition-colors hover:bg-[#162026] hover:text-white focus-visible:outline-2 focus-visible:outline-[#7ad1bc] whitespace-nowrap cursor-pointer"
                style={{
                  transform: dockOpen ? 'translateY(0)' : 'translateY(-44px)',
                }}
              >
                {dockOpen ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    收起控制栏
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    展开控制栏
                  </>
                )}
              </button>
            </div>

            {/* Main Dock Body */}
            <div className="rounded-xl border border-white/12 bg-[#0d1317]/90 px-4 py-3 shadow-2xl">
              {/* Row 1: Timeline Scrubber + Act Quick Jump */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={snapshot.playing ? '暂停' : '播放'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#266e5e] text-[#f7f4ec] transition-colors hover:bg-[#2f8471] focus-visible:outline-2 focus-visible:outline-[#7ad1bc] cursor-pointer"
                >
                  {snapshot.playing ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : snapshot.finished ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>

                <div className="flex flex-1 flex-col gap-1.5 min-w-0">
                  <div className="relative flex items-center">
                    <div className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-[#4ca892]"
                        style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={snapshot.duration}
                      step={0.1}
                      value={snapshot.time}
                      onChange={(e) => onSeek(parseFloat(e.target.value))}
                      aria-label="影片时间轴"
                      className="film-scrubber relative z-10 w-full h-4"
                    />
                  </div>

                  {/* Clickable 4-act markers */}
                  <div className="hidden sm:flex items-center justify-between gap-2 text-[11px]">
                    {acts.map((item, idx) => {
                      const active = snapshot.viewMode === 'film' && snapshot.actIndex === idx;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSeek(item.start + 0.1)}
                          className={`truncate transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'text-[#89dcc7] font-medium'
                              : 'text-[#a8b0ad] hover:text-[#ece8df]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="shrink-0 font-mono text-xs tabular-nums text-[#d8d3c6] whitespace-nowrap">
                  {formatTime(snapshot.time)} / {formatTime(snapshot.duration)}
                </div>
              </div>

              <div className="my-2.5 h-px w-full bg-white/10" />

              {/* Row 2: Route Switcher | Atmosphere Switcher | View Mode Switcher | Audio & Export */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#161f24] p-1 border border-white/8">
                    {TRACK_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetCameraTrack(opt.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          snapshot.cameraTrack === opt.id
                            ? 'bg-[#30695e] text-[#f8f5ee]'
                            : 'text-[#c2c8c5] hover:text-white'
                        }`}
                      >
                        {opt.icon}
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#161f24] p-1 border border-white/8">
                    {ATMOSPHERE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetAtmosphere(opt.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          snapshot.atmosphere === opt.id
                            ? 'bg-[#286b5c] text-[#f8f5ee]'
                            : 'text-[#c2c8c5] hover:text-white'
                        }`}
                      >
                        {opt.icon}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#161f24] p-1 border border-white/8">
                    {VIEW_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetViewMode(opt.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          snapshot.viewMode === opt.id
                            ? 'bg-[#e8e1d2] text-[#11171a]'
                            : 'text-[#c2c8c5] hover:text-white'
                        }`}
                      >
                        {opt.icon}
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={snapshot.muted ? '开启声音' : '静音'}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#161f24] px-3 text-xs font-medium text-[#d9d4c7] transition-colors hover:bg-[#1e2930] hover:text-white whitespace-nowrap cursor-pointer"
                  >
                    {snapshot.muted ? (
                      <VolumeX className="w-4 h-4 text-[#a99e90]" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#85d7c2]" />
                    )}
                    <span className="hidden sm:inline">{snapshot.muted ? '已静音' : '声景'}</span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setExportMenuOpen((prev) => !prev)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#4ca892]/40 bg-[#162824] px-3 text-xs font-medium text-[#c8efe3] transition-colors hover:border-[#7fd6be]/70 hover:bg-[#1d3630] whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#7fd6be]" />
                      <span>导出视频</span>
                    </button>

                    {exportMenuOpen && (
                      <div className="absolute right-0 bottom-11 w-52 rounded-lg border border-white/15 bg-[#0e1519]/96 p-1.5 shadow-2xl text-left">
                        <div className="px-2.5 py-1 text-[11px] text-[#8fa09b]">
                          离线逐帧渲染 · 含立体声景
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerExport('4k60')}
                          className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs text-[#f2ede2] hover:bg-[#1c2e2a] cursor-pointer"
                        >
                          <span className="font-medium">4K · 60fps MP4</span>
                          <span className="font-mono text-[10px] text-[#7fd6be]">3840×2160</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerExport('1080p60')}
                          className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs text-[#d8d3c6] hover:bg-[#1c2e2a] cursor-pointer"
                        >
                          <span>1080p · 60fps MP4</span>
                          <span className="font-mono text-[10px] text-[#9eb0ab]">1920×1080</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
