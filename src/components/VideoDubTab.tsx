import { useRef, useState } from 'react';
import {
  AudioLines,
  Film,
  Languages,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { VideoDubResultCard } from './VideoDubResultCard';

const TARGET_LANGUAGES = [
  { code: 'hi', label: 'Natural Hindi (हिन्दी — Conversational Dub)' },
  { code: 'en', label: 'English (Studio Global Dub)' },
  { code: 'hinglish', label: 'Hinglish (Creator Reels & YouTube Blend)' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'mr', label: 'Marathi (मराठी)' },
];

export function VideoDubTab() {
  const {
    apiConfig,
    voices,
    activeJobs,
    history,
    removeHistoryItem,
    startVideoDubJob,
    setIsServerConfigOpen,
    notify,
  } = useStudio();

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState<string>('hi');
  const [voiceId, setVoiceId] = useState<string>('same');
  const [outputMode, setOutputMode] = useState<'video' | 'audio'>('video');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectVideo = (file: File | undefined | null) => {
    if (!file) return;
    if (
      !file.type.startsWith('video/') &&
      !/\.(mp4|mov|webm|mkv|m4v)$/i.test(file.name)
    ) {
      notify(
        'warning',
        'Unsupported video format',
        'Please upload an MP4, MOV, WebM, or MKV video file.'
      );
      return;
    }

    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const clearVideo = () => {
    setVideoFile(null);
    setVideoPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const videoHistory = history.filter((item) => item.mode === 'video-dub');
  const activeVideoResult =
    videoHistory.find((item) => item.id === selectedResultId) ||
    videoHistory[0] ||
    null;

  const activeVideoJob = activeJobs.find(
    (j) => j.kind === 'video-dub' && j.status !== 'failed'
  );

  const handleStartDubbing = async () => {
    if (!videoFile) {
      notify('warning', 'No video selected', 'Upload a video clip to dub into Natural Hindi.');
      return;
    }

    if (!apiConfig.baseUrl.trim()) {
      notify(
        'warning',
        'Server not connected',
        'Open Server Config to connect your Colab or Kaggle GPU endpoint.'
      );
      setIsServerConfigOpen(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(11, 19);
      const baseSlug =
        videoFile.name
          .replace(/\.[^.]+$/, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 22) || 'video';
      const ext = outputMode === 'video' ? 'mp4' : 'wav';

      const voiceLabel =
        voiceId === 'same'
          ? "Original Speaker's Cloned Voice"
          : voices.find((v) => v.id === voiceId)?.name || 'Vault Voice';

      // Create a dedicated persistent blob URL for side-by-side comparison in history
      const persistentOriginalUrl = URL.createObjectURL(videoFile);

      await startVideoDubJob(
        {
          videoFile,
          targetLang,
          voiceId,
          outputMode,
        },
        {
          title: `Hindi Dub · ${videoFile.name}`,
          subtitle: `${voiceLabel} · ${targetLang.toUpperCase()}`,
          filename: `omnivoice-dub-${baseSlug}-${timestamp}.${ext}`,
          mediaType: outputMode,
          originalVideoUrl: persistentOriginalUrl,
        }
      );
    } catch {
      // Handled by context toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-[28px]">
          AI Video Dubbing Studio
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Upload any video — OmniVoice extracts speech, translates into natural conversational Hindi, clones the speaker’s own voice, and syncs the dubbed track.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Video Upload & Dubbing Configuration */}
        <div className="space-y-5 xl:col-span-7">
          <section className="rounded-2xl border border-white/[0.09] bg-[#101119]/85 p-4 backdrop-blur-xl sm:p-5">
            <h2 className="mb-3.5 text-sm font-semibold text-zinc-100">
              1. Source Video Clip
            </h2>

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,.mp4,.mov,.webm,.mkv"
              onChange={(e) => handleSelectVideo(e.target.files?.[0])}
              className="hidden"
            />

            {!videoFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleSelectVideo(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-11 text-center transition-all ${
                  isDragging
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-white/[0.13] bg-[#090A10]/80 hover:border-indigo-400/50 hover:bg-[#0D0E17]'
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-cyan-300">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-zinc-100">
                  Drop your video file here or click to browse
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Supports Reels, Shorts, YouTube clips &amp; interviews (.MP4, .MOV, .WebM)
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#090A10]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Film className="h-4 w-4 shrink-0 text-cyan-400" />
                    <span className="truncate text-xs font-semibold text-zinc-100">
                      {videoFile.name}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500 shrink-0">
                      ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearVideo}
                    aria-label="Remove video"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {videoPreviewUrl && (
                  <video
                    src={videoPreviewUrl}
                    controls
                    playsInline
                    className="max-h-[280px] w-full bg-black object-contain"
                  />
                )}
              </div>
            )}

            {/* Dubbing Pipeline Options */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="video-target-lang"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <Languages className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Target Dub Language</span>
                </label>
                <select
                  id="video-target-lang"
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#090A10] px-3 text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
                >
                  {TARGET_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-[#101119]">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="video-voice-id"
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                >
                  <UserCheck className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Dubbing Voice Character</span>
                </label>
                <select
                  id="video-voice-id"
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.1] bg-[#090A10] px-3 text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="same" className="bg-[#101119] text-cyan-300">
                    Clone Original Video Speaker (Default — &quot;same&quot;)
                  </option>
                  {voices.length > 0 && (
                    <optgroup label="Saved Voice Vault" className="bg-[#101119] text-zinc-400">
                      {voices.map((v) => (
                        <option key={v.id} value={v.id} className="bg-[#101119] text-zinc-100">
                          {v.name} ({v.tag})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            </div>

            {/* Output Format & Submit CTA */}
            <div className="mt-5 flex flex-col gap-3.5 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#090A10] p-1">
                <button
                  type="button"
                  onClick={() => setOutputMode('video')}
                  className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                    outputMode === 'video'
                      ? 'bg-indigo-500/25 text-white border border-indigo-400/35'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>Merged Video (.MP4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOutputMode('audio')}
                  className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                    outputMode === 'audio'
                      ? 'bg-indigo-500/25 text-white border border-indigo-400/35'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <AudioLines className="h-3.5 w-3.5" />
                  <span>Dubbed Track (.WAV)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleStartDubbing}
                disabled={isSubmitting}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-65 whitespace-nowrap"
              >
                {isSubmitting || activeVideoJob ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {activeVideoJob
                        ? `${activeVideoJob.stepMessage} (${Math.round(activeVideoJob.progress)}%)`
                        : 'Uploading Video...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Clone Speaker &amp; Dub Video</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Active Dubbed Result Card */}
          {activeVideoResult && (
            <VideoDubResultCard item={activeVideoResult} onNotify={notify} />
          )}
        </div>

        {/* Right: Video Dubbing Session History & Pipeline Overview */}
        <aside className="space-y-4 xl:col-span-5">
          <div className="rounded-2xl border border-white/[0.09] bg-[#101119]/85 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-100">
                Dubbed Video Outputs
              </h2>
              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {videoHistory.length} completed
              </span>
            </div>

            {videoHistory.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-[#090A10]/70 p-5 text-center">
                <p className="text-xs leading-relaxed text-zinc-400">
                  Your dubbed MP4 videos and extracted Hindi translations will appear here as soon as background GPU rendering completes.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {videoHistory.map((item) => {
                  const isSelected = activeVideoResult?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedResultId(item.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedResultId(item.id);
                        }
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                        isSelected
                          ? 'border-indigo-400/50 bg-indigo-500/[0.12]'
                          : 'border-white/[0.06] bg-[#090A10] hover:border-white/[0.15]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-zinc-100">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {item.subtitle} · {item.generationSeconds.toFixed(1)}s
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHistoryItem(item.id);
                        }}
                        aria-label={`Remove ${item.title}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
