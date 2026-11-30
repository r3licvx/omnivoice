import type { ModelProgress, SavedVoice, ServerHealth, ServerStatusState } from '../types';

export interface ApiConfig {
  baseUrl: string;
  apiKey: string;
}

export class OmniApiError extends Error {
  status: number;
  code: 'UNAUTHORIZED' | 'LOADING' | 'NETWORK' | 'BAD_REQUEST' | 'SERVER' | 'MISSING_CONFIG';

  constructor(message: string, status: number, code: OmniApiError['code']) {
    super(message);
    this.name = 'OmniApiError';
    this.status = status;
    this.code = code;
  }
}

const STORAGE_URL_KEY = 'omnivoice_base_url';
const STORAGE_KEY_KEY = 'omnivoice_api_key';

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function loadStoredConfig(): ApiConfig {
  try {
    return {
      baseUrl: localStorage.getItem(STORAGE_URL_KEY) || '',
      apiKey: localStorage.getItem(STORAGE_KEY_KEY) || '',
    };
  } catch {
    return { baseUrl: '', apiKey: '' };
  }
}

export function saveStoredConfig(config: ApiConfig): ApiConfig {
  const normalized: ApiConfig = {
    baseUrl: normalizeBaseUrl(config.baseUrl),
    apiKey: config.apiKey.trim(),
  };
  try {
    localStorage.setItem(STORAGE_URL_KEY, normalized.baseUrl);
    localStorage.setItem(STORAGE_KEY_KEY, normalized.apiKey);
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

export function clearStoredConfig(): void {
  try {
    localStorage.removeItem(STORAGE_URL_KEY);
    localStorage.removeItem(STORAGE_KEY_KEY);
  } catch {
    // Ignore storage errors
  }
}

function buildAuthHeaders(apiKey: string, extra?: Record<string, string>): HeadersInit {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (apiKey.trim()) {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }
  return headers;
}

function ensureConfigured(config: ApiConfig): string {
  const base = normalizeBaseUrl(config.baseUrl);
  if (!base) {
    throw new OmniApiError(
      'No server endpoint configured. Open Server Config to connect your Colab or Kaggle URL.',
      0,
      'MISSING_CONFIG'
    );
  }
  return base;
}

async function parseErrorResponse(res: Response): Promise<OmniApiError> {
  let detail = '';
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      detail = data.detail || data.message || data.error || '';
    } else {
      detail = (await res.text()).slice(0, 220);
    }
  } catch {
    // Ignore parse error
  }

  if (res.status === 401 || res.status === 403) {
    return new OmniApiError(
      detail || 'Invalid API key. Check your Bearer token in Server Config.',
      res.status,
      'UNAUTHORIZED'
    );
  }

  if (res.status === 503) {
    return new OmniApiError(
      detail || 'OmniVoice model is still downloading or loading into GPU VRAM.',
      503,
      'LOADING'
    );
  }

  if (res.status >= 400 && res.status < 500) {
    return new OmniApiError(
      detail || `Request rejected by server (HTTP ${res.status}).`,
      res.status,
      'BAD_REQUEST'
    );
  }

  return new OmniApiError(
    detail || `Server encountered an error (HTTP ${res.status}).`,
    res.status,
    'SERVER'
  );
}

async function apiFetch(
  config: ApiConfig,
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const base = ensureConfigured(config);
  const url = `${base}${path}`;

  try {
    const res = await fetch(url, init);
    if (!res.ok) {
      throw await parseErrorResponse(res);
    }
    return res;
  } catch (err) {
    if (err instanceof OmniApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new OmniApiError(
      'Unable to reach server. Verify your Colab/Kaggle tunnel URL is active and CORS is enabled.',
      0,
      'NETWORK'
    );
  }
}

function mapHealthStatus(raw?: string): ServerStatusState {
  const normalized = (raw || '').toLowerCase();
  if (
    normalized.includes('download') ||
    normalized.includes('loading') ||
    normalized.includes('init') ||
    normalized.includes('starting')
  ) {
    return 'loading';
  }
  return 'ready';
}

export async function fetchServerHealth(config: ApiConfig): Promise<ServerHealth> {
  const res = await apiFetch(config, '/api/v1/health', {
    method: 'GET',
    headers: buildAuthHeaders(config.apiKey),
  });

  const data = await res.json();
  const rawStatus = String(data.status ?? data.state ?? 'ready');
  const status = mapHealthStatus(rawStatus);

  const model = data.model || data.model_name || data.model_id || 'k2-fsa/OmniVoice';

  let vramUsed = '—';
  if (typeof data.vram_used === 'string' && data.vram_used.trim()) {
    vramUsed = data.vram_used;
  } else if (typeof data.vram_used === 'number') {
    vramUsed = `${data.vram_used.toFixed(2)} GB`;
  } else if (data.vram) {
    vramUsed = String(data.vram);
  }

  return {
    status,
    rawStatus,
    model,
    vramUsed,
    device: data.device || data.gpu || undefined,
    lastChecked: Date.now(),
  };
}

export async function fetchModelProgress(config: ApiConfig): Promise<ModelProgress> {
  const res = await apiFetch(config, '/api/v1/models/progress', {
    method: 'GET',
    headers: buildAuthHeaders(config.apiKey),
  });

  const data = await res.json();
  const rawPct = Number(data.progress ?? data.percent ?? 0);
  const clamped = Number.isFinite(rawPct) ? Math.max(0, Math.min(100, rawPct)) : 0;

  return {
    progress: clamped,
    message: String(data.message ?? data.detail ?? 'Preparing model weights...'),
    status: data.status ? String(data.status) : undefined,
  };
}

export async function fetchVoices(config: ApiConfig): Promise<SavedVoice[]> {
  const res = await apiFetch(config, '/api/v1/voices', {
    method: 'GET',
    headers: buildAuthHeaders(config.apiKey),
  });

  const data = await res.json();
  const list = Array.isArray(data) ? data : Array.isArray(data.voices) ? data.voices : [];

  return list.map((v: Record<string, unknown>) => ({
    id: String(v.id ?? v.voice_id ?? ''),
    name: String(v.name ?? 'Untitled Voice'),
    tag: String(v.tag ?? 'General'),
    ref_text: v.ref_text ? String(v.ref_text) : '',
  }));
}

export interface UploadVoiceParams {
  name: string;
  tag: string;
  refText?: string;
  audioFile: File;
}

export async function uploadVoice(
  config: ApiConfig,
  params: UploadVoiceParams
): Promise<SavedVoice | null> {
  const form = new FormData();
  form.append('name', params.name.trim());
  form.append('tag', params.tag.trim());
  form.append('ref_text', (params.refText || '').trim());
  form.append('audio_file', params.audioFile);

  const res = await apiFetch(config, '/api/v1/voices/upload', {
    method: 'POST',
    headers: buildAuthHeaders(config.apiKey),
    body: form,
  });

  try {
    const data = await res.json();
    const v = data.voice || data;
    if (v && (v.id || v.voice_id)) {
      return {
        id: String(v.id ?? v.voice_id),
        name: String(v.name ?? params.name),
        tag: String(v.tag ?? params.tag),
        ref_text: v.ref_text ? String(v.ref_text) : params.refText || '',
      };
    }
  } catch {
    // Non-JSON success is acceptable
  }
  return null;
}

export async function fetchVoicePreviewBlob(
  config: ApiConfig,
  voiceId: string
): Promise<Blob> {
  const res = await apiFetch(config, `/api/v1/voices/${encodeURIComponent(voiceId)}/preview`, {
    method: 'GET',
    headers: buildAuthHeaders(config.apiKey),
  });
  return res.blob();
}

export async function deleteVoice(config: ApiConfig, voiceId: string): Promise<void> {
  await apiFetch(config, `/api/v1/voices/${encodeURIComponent(voiceId)}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(config.apiKey),
  });
}

// Job submission response: supports both async `{ job_id, status }` and immediate binary fallback
export type JobSubmissionResult =
  | {
      type: 'async';
      jobId: string;
      status: string;
      message?: string;
    }
  | {
      type: 'immediate';
      blob: Blob;
    };

async function parseJobOrBinaryResponse(
  res: Response,
  fallbackMime: string
): Promise<JobSubmissionResult> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    const data = await res.json();
    const jobId = String(data.job_id ?? data.id ?? '');
    if (!jobId) {
      throw new OmniApiError(
        data.message || data.detail || 'Server did not return a valid job_id.',
        500,
        'SERVER'
      );
    }
    return {
      type: 'async',
      jobId,
      status: String(data.status ?? 'processing'),
      message: data.message ? String(data.message) : undefined,
    };
  }
  const rawBlob = await res.blob();
  return {
    type: 'immediate',
    blob: rawBlob.type ? rawBlob : new Blob([rawBlob], { type: fallbackMime }),
  };
}

export interface GenerateTtsParams {
  text: string;
  speed: number;
  voiceId?: string;
  instruct?: string;
  refAudio?: File | null;
  refText?: string;
}

export async function submitTtsJob(
  config: ApiConfig,
  params: GenerateTtsParams
): Promise<JobSubmissionResult> {
  const form = new FormData();
  form.append('text', params.text.trim());
  form.append('speed', String(params.speed));

  if (params.voiceId) {
    form.append('voice_id', params.voiceId);
  }
  if (params.instruct && params.instruct.trim()) {
    form.append('instruct', params.instruct.trim());
  }
  if (params.refAudio) {
    form.append('ref_audio', params.refAudio);
  }
  if (params.refText && params.refText.trim()) {
    form.append('ref_text', params.refText.trim());
  }

  const res = await apiFetch(config, '/api/v1/tts/generate', {
    method: 'POST',
    headers: buildAuthHeaders(config.apiKey),
    body: form,
  });

  return parseJobOrBinaryResponse(res, 'audio/wav');
}

export interface SubmitVideoDubParams {
  videoFile: File;
  targetLang: string;
  voiceId: string; // 'same' or saved vault voice id
  outputMode: 'video' | 'audio';
}

export async function submitVideoDubJob(
  config: ApiConfig,
  params: SubmitVideoDubParams
): Promise<JobSubmissionResult> {
  const form = new FormData();
  form.append('video_file', params.videoFile);
  form.append('target_lang', params.targetLang || 'hi');
  form.append('voice_id', params.voiceId || 'same');
  form.append('output_mode', params.outputMode || 'video');

  const res = await apiFetch(config, '/api/v1/video/dub', {
    method: 'POST',
    headers: buildAuthHeaders(config.apiKey),
    body: form,
  });

  return parseJobOrBinaryResponse(
    res,
    params.outputMode === 'video' ? 'video/mp4' : 'audio/wav'
  );
}

export interface DubbingApiLine {
  voice_id?: string;
  instruct?: string;
  text: string;
  speed: number;
  pause_after: number;
}

export async function submitSceneDubJob(
  config: ApiConfig,
  lines: DubbingApiLine[]
): Promise<JobSubmissionResult> {
  const res = await apiFetch(config, '/api/v1/dubbing/generate', {
    method: 'POST',
    headers: buildAuthHeaders(config.apiKey, {
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({ lines }),
  });

  return parseJobOrBinaryResponse(res, 'audio/wav');
}

export interface RemoteJobStatus {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
  error?: string;
  originalTranscript?: string;
  hindiTranslation?: string;
}

export async function fetchJobStatus(
  config: ApiConfig,
  jobId: string
): Promise<RemoteJobStatus> {
  const res = await apiFetch(config, `/api/v1/jobs/${encodeURIComponent(jobId)}`, {
    method: 'GET',
    headers: buildAuthHeaders(config.apiKey),
  });

  const data = await res.json();
  const rawStatus = String(data.status ?? 'processing').toLowerCase();

  let status: RemoteJobStatus['status'] = 'processing';
  if (rawStatus === 'completed' || rawStatus === 'done' || rawStatus === 'success') {
    status = 'completed';
  } else if (rawStatus === 'failed' || rawStatus === 'error') {
    status = 'failed';
  } else if (rawStatus === 'queued' || rawStatus === 'pending') {
    status = 'queued';
  }

  const rawProgress = Number(data.progress ?? data.percent ?? (status === 'completed' ? 100 : 12));
  const progress = Number.isFinite(rawProgress)
    ? Math.max(0, Math.min(100, rawProgress))
    : 12;

  const originalTranscript =
    data.original_transcript ||
    data.original_text ||
    data.transcript ||
    data.source_text ||
    data.result?.original_transcript ||
    undefined;

  const hindiTranslation =
    data.hindi_translation ||
    data.translated_text ||
    data.dubbed_text ||
    data.translation ||
    data.result?.hindi_translation ||
    undefined;

  return {
    jobId: String(data.job_id ?? jobId),
    status,
    progress,
    message: String(data.message ?? data.step ?? data.detail ?? 'Processing on GPU...'),
    error: data.error ? String(data.error) : undefined,
    originalTranscript: originalTranscript ? String(originalTranscript) : undefined,
    hindiTranslation: hindiTranslation ? String(hindiTranslation) : undefined,
  };
}

export async function downloadJobOutputBlob(
  config: ApiConfig,
  jobId: string,
  expectedMediaType: 'audio' | 'video'
): Promise<Blob> {
  const res = await apiFetch(
    config,
    `/api/v1/jobs/${encodeURIComponent(jobId)}/download`,
    {
      method: 'GET',
      headers: buildAuthHeaders(config.apiKey),
    }
  );

  const blob = await res.blob();
  if (blob.type) return blob;
  return new Blob([blob], {
    type: expectedMediaType === 'video' ? 'video/mp4' : 'audio/wav',
  });
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function saveMediaToFolder(
  blob: Blob,
  filename: string,
  mediaType: 'audio' | 'video' = 'audio'
): Promise<'saved-picker' | 'downloaded-fallback' | 'cancelled'> {
  const ext = mediaType === 'video' ? '.mp4' : '.wav';
  const safeName = filename.endsWith(ext) ? filename : `${filename}${ext}`;
  const mime = mediaType === 'video' ? 'video/mp4' : 'audio/wav';
  const description = mediaType === 'video' ? 'MP4 Dubbed Video' : 'WAV Studio Audio';

  const picker = (
    window as unknown as {
      showSaveFilePicker?: (options: {
        suggestedName?: string;
        types?: Array<{
          description: string;
          accept: Record<string, string[]>;
        }>;
      }) => Promise<{
        createWritable: () => Promise<{
          write: (data: Blob) => Promise<void>;
          close: () => Promise<void>;
        }>;
      }>;
    }
  ).showSaveFilePicker;

  if (typeof picker === 'function') {
    try {
      const handle = await picker({
        suggestedName: safeName,
        types: [{ description, accept: { [mime]: [ext] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return 'saved-picker';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  triggerFileDownload(blob, safeName);
  return 'downloaded-fallback';
}
