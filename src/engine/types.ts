export type AtmosphereId = 'auto' | 'morning' | 'sunset' | 'night';

export type ViewMode = 'film' | 'desk' | 'free';

export type CameraTrackId = 'fpv' | 'island';

export interface FilmAct {
  id: string;
  label: string;
  subtitle: string;
  start: number;
  end: number;
}

export const FILM_DURATION = 60;

export const FILM_ACTS: FilmAct[] = [
  { id: 'act1', label: '第一幕 · 绕塔俯冲', subtitle: '半圈掠过渔港灯塔飞檐俯冲海面，连穿双天然石拱', start: 0, end: 15.5 },
  { id: 'act2', label: '第二幕 · 虹瀑幽潭', subtitle: '直冲飞瀑钻入天光海洞，螺旋升空冲出翡翠幽潭', start: 15.5, end: 31.0 },
  { id: 'act3', label: '第三幕 · 渔火日落', subtitle: '掠过暮色渔港点点渔火倒影，穿日落海拱翻滚踏浪', start: 31.0, end: 50.6 },
  { id: 'act4', label: '第四幕 · 琉璃揭秘', subtitle: '升空穿越水晶球壁，定格窗台微缩夜航琉璃生态球', start: 50.6, end: 60 },
];

export const FILM_ACTS_BY_TRACK: Record<CameraTrackId, FilmAct[]> = {
  fpv: FILM_ACTS,
  island: [
    { id: 'act1', label: '第一幕 · 云巅群峰', subtitle: '高空掠过东海喀斯特群峰与松林脊线，俯瞰石林全景', start: 0, end: 15.5 },
    { id: 'act2', label: '第二幕 · 瀑顶天坑', subtitle: '俯冲掠过三叠飞瀑崖顶，环绕俯瞰天坑翡翠幽潭', start: 15.5, end: 31.0 },
    { id: 'act3', label: '第三幕 · 绕塔渔火', subtitle: '半圈轻掠暮色灯塔俯冲而下，滑入点点渔火港湾', start: 31.0, end: 50.6 },
    { id: 'act4', label: '第四幕 · 琉璃揭秘', subtitle: '升空穿越水晶球壁，定格窗台微缩夜航琉璃生态球', start: 50.6, end: 60 },
  ],
};

export type VideoExportPreset = '4k60' | '1080p60';

export interface ExportState {
  active: boolean;
  preset: VideoExportPreset;
  stage: 'idle' | 'preparing' | 'rendering' | 'encoding' | 'done' | 'error';
  frame: number;
  totalFrames: number;
  progress: number;
  etaSec: number | null;
  message: string;
}

export interface HudSnapshot {
  loading: boolean;
  loadProgress: number;
  loadLabel: string;
  time: number;
  duration: number;
  playing: boolean;
  started: boolean;
  finished: boolean;
  atmosphere: AtmosphereId;
  viewMode: ViewMode;
  cameraTrack: CameraTrackId;
  muted: boolean;
  actIndex: number;
  exportState: ExportState;
}

export interface EngineCallbacks {
  onSnapshot: (snapshot: HudSnapshot) => void;
  onError: (message: string) => void;
}
