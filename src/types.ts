export type NavTab = 'studio' | 'video-dub' | 'scene-dub' | 'vault';

export type ServerStatusState = 'offline' | 'checking' | 'loading' | 'ready';

export interface ServerHealth {
  status: ServerStatusState;
  rawStatus?: string;
  model: string;
  vramUsed: string;
  device?: string;
  lastChecked: number | null;
}

export interface ModelProgress {
  progress: number;
  message: string;
  status?: string;
}

export interface SavedVoice {
  id: string;
  name: string;
  tag: string;
  ref_text?: string;
}

export interface TrendingVoiceSample {
  id: string;
  name: string;
  role: string;
  gender: 'Male' | 'Female';
  description: string;
  audioUrl: string;
  filename: string;
  refText: string;
  accentGradient: string;
}

export type VoiceSourceMode = 'trending' | 'saved' | 'design' | 'clone';

export type JobKind = 'tts' | 'video-dub' | 'scene-dub';

export type JobStatus = 'queued' | 'processing' | 'downloading' | 'completed' | 'failed';

export interface BackgroundJob {
  id: string;
  remoteJobId: string;
  kind: JobKind;
  title: string;
  subtitle: string;
  filename: string;
  mediaType: 'audio' | 'video';
  status: JobStatus;
  progress: number;
  stepMessage: string;
  startedAt: number;
  textPreview: string;
  originalVideoUrl?: string;
  originalTranscript?: string;
  hindiTranslation?: string;
  error?: string;
}

export interface GeneratedMediaItem {
  id: string;
  title: string;
  subtitle: string;
  mode: JobKind;
  mediaType: 'audio' | 'video';
  blob: Blob;
  url: string;
  filename: string;
  createdAt: number;
  generationSeconds: number;
  textPreview: string;
  originalVideoUrl?: string;
  originalTranscript?: string;
  hindiTranslation?: string;
}

export interface DubbingLine {
  id: string;
  voiceMode: 'saved' | 'design';
  voiceId: string;
  instruct: string;
  text: string;
  speed: number;
  pauseAfter: number;
}

export type ToastVariant = 'error' | 'success' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}
