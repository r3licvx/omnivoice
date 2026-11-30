import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  BackgroundJob,
  GeneratedMediaItem,
  JobKind,
  ModelProgress,
  NavTab,
  SavedVoice,
  ServerHealth,
  ToastMessage,
  ToastVariant,
} from '../types';
import {
  type ApiConfig,
  clearStoredConfig,
  downloadJobOutputBlob,
  type DubbingApiLine,
  fetchJobStatus,
  fetchModelProgress,
  fetchServerHealth,
  fetchVoices,
  type GenerateTtsParams,
  loadStoredConfig,
  OmniApiError,
  saveStoredConfig,
  submitSceneDubJob,
  submitTtsJob,
  submitVideoDubJob,
  type SubmitVideoDubParams,
} from '../services/omniApi';

const INITIAL_HEALTH: ServerHealth = {
  status: 'offline',
  model: 'k2-fsa/OmniVoice',
  vramUsed: '—',
  lastChecked: null,
};

interface StartTtsMeta {
  title: string;
  subtitle: string;
  filename: string;
  textPreview: string;
}

interface StartVideoMeta {
  title: string;
  subtitle: string;
  filename: string;
  mediaType: 'video' | 'audio';
  originalVideoUrl: string;
}

interface StartSceneMeta {
  title: string;
  subtitle: string;
  filename: string;
  textPreview: string;
}

interface StudioContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  isSetupGuideOpen: boolean;
  setIsSetupGuideOpen: (open: boolean) => void;
  isServerConfigOpen: boolean;
  setIsServerConfigOpen: (open: boolean) => void;

  apiConfig: ApiConfig;
  serverHealth: ServerHealth;
  modelProgress: ModelProgress | null;
  isCheckingHealth: boolean;
  saveAndConnect: (config: ApiConfig) => Promise<void>;
  disconnectServer: () => void;

  voices: SavedVoice[];
  isLoadingVoices: boolean;
  refreshVoices: (silent?: boolean) => Promise<void>;
  preselectedVoiceId: string | null;
  selectVoiceForStudio: (voiceId: string) => void;
  clearPreselectedVoice: () => void;

  preselectedTrendingId: string | null;
  selectTrendingForStudio: (trendingId: string) => void;
  clearPreselectedTrending: () => void;

  activeJobs: BackgroundJob[];
  history: GeneratedMediaItem[];
  latestByKind: Record<JobKind, GeneratedMediaItem | null>;
  removeHistoryItem: (id: string) => void;
  dismissFailedJob: (id: string) => void;

  startTtsJob: (params: GenerateTtsParams, meta: StartTtsMeta) => Promise<void>;
  startVideoDubJob: (params: SubmitVideoDubParams, meta: StartVideoMeta) => Promise<void>;
  startSceneDubJob: (lines: DubbingApiLine[], meta: StartSceneMeta) => Promise<void>;

  toasts: ToastMessage[];
  notify: (variant: ToastVariant, title: string, description?: string) => void;
  dismissToast: (id: string) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<NavTab>('studio');
  const [isSetupGuideOpen, setIsSetupGuideOpen] = useState(false);
  const [isServerConfigOpen, setIsServerConfigOpen] = useState(false);

  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => loadStoredConfig());
  const [serverHealth, setServerHealth] = useState<ServerHealth>(INITIAL_HEALTH);
  const [modelProgress, setModelProgress] = useState<ModelProgress | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  const [voices, setVoices] = useState<SavedVoice[]>([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);
  const [preselectedVoiceId, setPreselectedVoiceId] = useState<string | null>(null);
  const [preselectedTrendingId, setPreselectedTrendingId] = useState<string | null>(null);

  const [activeJobs, setActiveJobs] = useState<BackgroundJob[]>([]);
  const [history, setHistory] = useState<GeneratedMediaItem[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const apiConfigRef = useRef(apiConfig);
  apiConfigRef.current = apiConfig;

  const activeJobsRef = useRef(activeJobs);
  activeJobsRef.current = activeJobs;

  const downloadingJobIdsRef = useRef<Set<string>>(new Set());
  const historyRef = useRef(history);
  historyRef.current = history;

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      historyRef.current.forEach((item) => {
        URL.revokeObjectURL(item.url);
        if (item.originalVideoUrl) {
          URL.revokeObjectURL(item.originalVideoUrl);
        }
      });
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5500);
    },
    []
  );

  const refreshVoices = useCallback(
    async (silent = false, cfgOverride?: ApiConfig) => {
      const cfg = cfgOverride || apiConfigRef.current;
      if (!cfg.baseUrl.trim()) {
        setVoices([]);
        return;
      }

      setIsLoadingVoices(true);
      try {
        const list = await fetchVoices(cfg);
        setVoices(list);
      } catch (err) {
        if (!silent) {
          if (err instanceof OmniApiError) {
            notify('error', 'Failed to load Voice Vault', err.message);
          } else {
            notify('error', 'Failed to load Voice Vault', 'Could not reach server voices endpoint.');
          }
        }
      } finally {
        setIsLoadingVoices(false);
      }
    },
    [notify]
  );

  const verifyConnection = useCallback(
    async (cfgOverride?: ApiConfig, silent = false) => {
      const cfg = cfgOverride || apiConfigRef.current;
      if (!cfg.baseUrl.trim()) {
        setServerHealth(INITIAL_HEALTH);
        setModelProgress(null);
        setVoices([]);
        return;
      }

      setIsCheckingHealth(true);
      setServerHealth((prev) => ({ ...prev, status: 'checking' }));

      try {
        const health = await fetchServerHealth(cfg);
        setServerHealth(health);

        if (health.status === 'ready') {
          setModelProgress(null);
          await refreshVoices(true, cfg);
          if (!silent) {
            notify(
              'success',
              'Connected to Live GPU',
              `${health.model} ready · VRAM ${health.vramUsed}`
            );
          }
        } else if (health.status === 'loading') {
          try {
            const prog = await fetchModelProgress(cfg);
            setModelProgress(prog);
          } catch {
            setModelProgress({
              progress: 10,
              message: 'Downloading & loading OmniVoice weights...',
            });
          }
          if (!silent) {
            notify(
              'info',
              'Server reachable — model loading',
              'Tracking GPU model loading progress automatically.'
            );
          }
        }
      } catch (err) {
        setServerHealth({
          ...INITIAL_HEALTH,
          status: 'offline',
          lastChecked: Date.now(),
        });
        setModelProgress(null);
        if (!silent) {
          if (err instanceof OmniApiError) {
            const titleMap: Record<OmniApiError['code'], string> = {
              UNAUTHORIZED: '401 · Invalid API Key',
              LOADING: '503 · Model Loading',
              NETWORK: 'Server Offline / CORS Error',
              BAD_REQUEST: 'Invalid Endpoint',
              SERVER: 'Server Error',
              MISSING_CONFIG: 'Endpoint Missing',
            };
            notify('error', titleMap[err.code], err.message);
          } else {
            notify('error', 'Connection failed', 'Could not connect to backend server.');
          }
        }
      } finally {
        setIsCheckingHealth(false);
      }
    },
    [notify, refreshVoices]
  );

  // Initial health check on boot if URL is stored
  useEffect(() => {
    if (apiConfig.baseUrl.trim()) {
      verifyConnection(apiConfig, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll model loading progress every 3 seconds while loading
  useEffect(() => {
    if (serverHealth.status !== 'loading' || !apiConfig.baseUrl.trim()) return;

    let cancelled = false;
    const poll = async () => {
      try {
        const prog = await fetchModelProgress(apiConfig);
        if (cancelled) return;
        setModelProgress(prog);

        const done =
          prog.progress >= 100 ||
          (prog.status && ['ready', 'ok', 'completed', 'done'].includes(prog.status.toLowerCase()));
        if (done) {
          const health = await fetchServerHealth(apiConfig);
          if (cancelled) return;
          setServerHealth(health);
          if (health.status === 'ready') {
            setModelProgress(null);
            await refreshVoices(true, apiConfig);
            notify('success', 'OmniVoice GPU Ready', `${health.model} finished loading.`);
          }
        }
      } catch {
        try {
          const health = await fetchServerHealth(apiConfig);
          if (cancelled) return;
          setServerHealth(health);
          if (health.status === 'ready') {
            setModelProgress(null);
            await refreshVoices(true, apiConfig);
          }
        } catch {
          // Next tick
        }
      }
    };

    const id = window.setInterval(poll, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [serverHealth.status, apiConfig, refreshVoices, notify]);

  // Global background poller for ALL active jobs every 2 seconds (survives tab switches!)
  useEffect(() => {
    const hasPollingJobs = activeJobs.some(
      (j) => j.status === 'queued' || j.status === 'processing'
    );
    if (!hasPollingJobs) return;

    let cancelled = false;

    const tick = async () => {
      const cfg = apiConfigRef.current;
      const jobsToPoll = activeJobsRef.current.filter(
        (j) =>
          (j.status === 'queued' || j.status === 'processing') &&
          !downloadingJobIdsRef.current.has(j.id)
      );

      for (const job of jobsToPoll) {
        if (cancelled) return;
        try {
          const remote = await fetchJobStatus(cfg, job.remoteJobId);
          if (cancelled) return;

          if (remote.status === 'completed') {
            downloadingJobIdsRef.current.add(job.id);
            setActiveJobs((prev) =>
              prev.map((item) =>
                item.id === job.id
                  ? {
                      ...item,
                      status: 'downloading',
                      progress: 98,
                      stepMessage: 'Fetching mastered studio output...',
                      originalTranscript: remote.originalTranscript ?? item.originalTranscript,
                      hindiTranslation: remote.hindiTranslation ?? item.hindiTranslation,
                    }
                  : item
              )
            );

            try {
              const blob = await downloadJobOutputBlob(
                cfg,
                job.remoteJobId,
                job.mediaType
              );
              const url = URL.createObjectURL(blob);
              const genSeconds = Math.max(0.1, (Date.now() - job.startedAt) / 1000);

              const completedItem: GeneratedMediaItem = {
                id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                title: job.title,
                subtitle: job.subtitle,
                mode: job.kind,
                mediaType: job.mediaType,
                blob,
                url,
                filename: job.filename,
                createdAt: Date.now(),
                generationSeconds: genSeconds,
                textPreview:
                  remote.hindiTranslation ||
                  job.textPreview ||
                  `${job.title} completed`,
                originalVideoUrl: job.originalVideoUrl,
                originalTranscript: remote.originalTranscript ?? job.originalTranscript,
                hindiTranslation: remote.hindiTranslation ?? job.hindiTranslation,
              };

              setHistory((prev) => [completedItem, ...prev]);
              setActiveJobs((prev) => prev.filter((item) => item.id !== job.id));

              notify(
                'success',
                `${job.title} ready`,
                `Finished in ${genSeconds.toFixed(1)}s and saved to your session outputs.`
              );
            } catch (dlErr) {
              const errMsg =
                dlErr instanceof OmniApiError
                  ? dlErr.message
                  : 'Could not download completed output from server.';
              setActiveJobs((prev) =>
                prev.map((item) =>
                  item.id === job.id
                    ? { ...item, status: 'failed', error: errMsg, stepMessage: errMsg }
                    : item
                )
              );
              notify('error', 'Download failed', errMsg);
            } finally {
              downloadingJobIdsRef.current.delete(job.id);
            }
          } else if (remote.status === 'failed') {
            const errMsg = remote.error || remote.message || 'Generation job failed on GPU.';
            setActiveJobs((prev) =>
              prev.map((item) =>
                item.id === job.id
                  ? { ...item, status: 'failed', error: errMsg, stepMessage: errMsg }
                  : item
              )
            );
            notify('error', `${job.title} failed`, errMsg);
          } else {
            setActiveJobs((prev) =>
              prev.map((item) =>
                item.id === job.id
                  ? {
                      ...item,
                      status: remote.status,
                      progress: remote.progress,
                      stepMessage: remote.message,
                      originalTranscript: remote.originalTranscript ?? item.originalTranscript,
                      hindiTranslation: remote.hindiTranslation ?? item.hindiTranslation,
                    }
                  : item
              )
            );
          }
        } catch (err) {
          if (err instanceof OmniApiError && err.code === 'UNAUTHORIZED') {
            setActiveJobs((prev) =>
              prev.map((item) =>
                item.id === job.id
                  ? { ...item, status: 'failed', error: err.message, stepMessage: err.message }
                  : item
              )
            );
            notify('error', '401 · Invalid API Key', err.message);
          }
          // Transient network hiccup: keep polling on next 2s cycle
        }
      }
    };

    const intervalId = window.setInterval(tick, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeJobs, notify]);

  const handleApiErrorToast = useCallback(
    (err: unknown, fallbackTitle: string) => {
      if (err instanceof OmniApiError) {
        const titleMap: Record<OmniApiError['code'], string> = {
          UNAUTHORIZED: '401 · Invalid API Key',
          LOADING: '503 · Model Loading',
          NETWORK: 'Server Offline / CORS Error',
          BAD_REQUEST: 'Invalid Request',
          SERVER: fallbackTitle,
          MISSING_CONFIG: 'Server Not Configured',
        };
        notify('error', titleMap[err.code], err.message);
        if (err.code === 'MISSING_CONFIG') {
          setIsServerConfigOpen(true);
        }
      } else {
        notify('error', fallbackTitle, 'An unexpected error occurred.');
      }
    },
    [notify]
  );

  const enqueueImmediateOutput = useCallback(
    (
      blob: Blob,
      startedAt: number,
      meta: {
        kind: JobKind;
        title: string;
        subtitle: string;
        filename: string;
        mediaType: 'audio' | 'video';
        textPreview: string;
        originalVideoUrl?: string;
      }
    ) => {
      const url = URL.createObjectURL(blob);
      const genSeconds = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const item: GeneratedMediaItem = {
        id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: meta.title,
        subtitle: meta.subtitle,
        mode: meta.kind,
        mediaType: meta.mediaType,
        blob,
        url,
        filename: meta.filename,
        createdAt: Date.now(),
        generationSeconds: genSeconds,
        textPreview: meta.textPreview,
        originalVideoUrl: meta.originalVideoUrl,
      };
      setHistory((prev) => [item, ...prev]);
      notify('success', `${meta.title} ready`, `Generated in ${genSeconds.toFixed(1)}s.`);
    },
    [notify]
  );

  const startTtsJob = useCallback(
    async (params: GenerateTtsParams, meta: StartTtsMeta) => {
      const startedAt = Date.now();
      try {
        const result = await submitTtsJob(apiConfigRef.current, params);
        if (result.type === 'immediate') {
          enqueueImmediateOutput(result.blob, startedAt, {
            kind: 'tts',
            title: meta.title,
            subtitle: meta.subtitle,
            filename: meta.filename,
            mediaType: 'audio',
            textPreview: meta.textPreview,
          });
          return;
        }

        const job: BackgroundJob = {
          id: `job-tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          remoteJobId: result.jobId,
          kind: 'tts',
          title: meta.title,
          subtitle: meta.subtitle,
          filename: meta.filename,
          mediaType: 'audio',
          status: 'processing',
          progress: 8,
          stepMessage: result.message || 'Synthesizing studio voice on GPU...',
          startedAt,
          textPreview: meta.textPreview,
        };
        setActiveJobs((prev) => [job, ...prev]);
        notify(
          'info',
          'Voice generation started',
          'Running in background — you can freely switch tabs.'
        );
      } catch (err) {
        handleApiErrorToast(err, 'Voice synthesis failed');
        throw err;
      }
    },
    [enqueueImmediateOutput, handleApiErrorToast, notify]
  );

  const startVideoDubJob = useCallback(
    async (params: SubmitVideoDubParams, meta: StartVideoMeta) => {
      const startedAt = Date.now();
      try {
        const result = await submitVideoDubJob(apiConfigRef.current, params);
        if (result.type === 'immediate') {
          enqueueImmediateOutput(result.blob, startedAt, {
            kind: 'video-dub',
            title: meta.title,
            subtitle: meta.subtitle,
            filename: meta.filename,
            mediaType: meta.mediaType,
            textPreview: meta.subtitle,
            originalVideoUrl: meta.originalVideoUrl,
          });
          return;
        }

        const job: BackgroundJob = {
          id: `job-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          remoteJobId: result.jobId,
          kind: 'video-dub',
          title: meta.title,
          subtitle: meta.subtitle,
          filename: meta.filename,
          mediaType: meta.mediaType,
          status: 'processing',
          progress: 10,
          stepMessage:
            result.message || 'Extracting audio & cloning speaker voice...',
          startedAt,
          textPreview: meta.subtitle,
          originalVideoUrl: meta.originalVideoUrl,
        };
        setActiveJobs((prev) => [job, ...prev]);
        notify(
          'info',
          'Video dubbing queued on GPU',
          'Job continues running even if you switch tabs.'
        );
      } catch (err) {
        handleApiErrorToast(err, 'Video dubbing failed');
        throw err;
      }
    },
    [enqueueImmediateOutput, handleApiErrorToast, notify]
  );

  const startSceneDubJob = useCallback(
    async (lines: DubbingApiLine[], meta: StartSceneMeta) => {
      const startedAt = Date.now();
      try {
        const result = await submitSceneDubJob(apiConfigRef.current, lines);
        if (result.type === 'immediate') {
          enqueueImmediateOutput(result.blob, startedAt, {
            kind: 'scene-dub',
            title: meta.title,
            subtitle: meta.subtitle,
            filename: meta.filename,
            mediaType: 'audio',
            textPreview: meta.textPreview,
          });
          return;
        }

        const job: BackgroundJob = {
          id: `job-scene-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          remoteJobId: result.jobId,
          kind: 'scene-dub',
          title: meta.title,
          subtitle: meta.subtitle,
          filename: meta.filename,
          mediaType: 'audio',
          status: 'processing',
          progress: 10,
          stepMessage:
            result.message || 'Rendering multi-character dialogue scene...',
          startedAt,
          textPreview: meta.textPreview,
        };
        setActiveJobs((prev) => [job, ...prev]);
        notify(
          'info',
          'Scene dubbing started',
          'Processing dialogue beats in the background.'
        );
      } catch (err) {
        handleApiErrorToast(err, 'Scene dubbing failed');
        throw err;
      }
    },
    [enqueueImmediateOutput, handleApiErrorToast, notify]
  );

  const saveAndConnect = useCallback(
    async (nextConfig: ApiConfig) => {
      const saved = saveStoredConfig(nextConfig);
      setApiConfig(saved);
      await verifyConnection(saved, false);
    },
    [verifyConnection]
  );

  const disconnectServer = useCallback(() => {
    clearStoredConfig();
    setApiConfig({ baseUrl: '', apiKey: '' });
    setServerHealth(INITIAL_HEALTH);
    setModelProgress(null);
    setVoices([]);
    notify('info', 'Disconnected', 'Saved endpoint URL and API key cleared.');
  }, [notify]);

  const removeHistoryItem = useCallback((id: string) => {
    setHistory((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        if (target.originalVideoUrl) {
          URL.revokeObjectURL(target.originalVideoUrl);
        }
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const dismissFailedJob = useCallback((id: string) => {
    setActiveJobs((prev) => prev.filter((j) => j.id !== id));
  }, []);

  const selectVoiceForStudio = useCallback((voiceId: string) => {
    setPreselectedVoiceId(voiceId);
    setActiveTab('studio');
  }, []);

  const clearPreselectedVoice = useCallback(() => {
    setPreselectedVoiceId(null);
  }, []);

  const selectTrendingForStudio = useCallback((trendingId: string) => {
    setPreselectedTrendingId(trendingId);
    setActiveTab('studio');
  }, []);

  const clearPreselectedTrending = useCallback(() => {
    setPreselectedTrendingId(null);
  }, []);

  const latestByKind: Record<JobKind, GeneratedMediaItem | null> = {
    tts: history.find((item) => item.mode === 'tts') || null,
    'video-dub': history.find((item) => item.mode === 'video-dub') || null,
    'scene-dub': history.find((item) => item.mode === 'scene-dub') || null,
  };

  return (
    <StudioContext.Provider
      value={{
        activeTab,
        setActiveTab,
        isSetupGuideOpen,
        setIsSetupGuideOpen,
        isServerConfigOpen,
        setIsServerConfigOpen,
        apiConfig,
        serverHealth,
        modelProgress,
        isCheckingHealth,
        saveAndConnect,
        disconnectServer,
        voices,
        isLoadingVoices,
        refreshVoices: (silent) => refreshVoices(silent),
        preselectedVoiceId,
        selectVoiceForStudio,
        clearPreselectedVoice,
        preselectedTrendingId,
        selectTrendingForStudio,
        clearPreselectedTrending,
        activeJobs,
        history,
        latestByKind,
        removeHistoryItem,
        dismissFailedJob,
        startTtsJob,
        startVideoDubJob,
        startSceneDubJob,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
