import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FileAudio,
  Instagram,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  fetchTrendingSampleAsFile,
  TRENDING_VOICES,
} from '../data/trendingVoices';
import type { SavedVoice, TrendingVoiceSample } from '../types';
import {
  deleteVoice,
  fetchVoicePreviewBlob,
  OmniApiError,
  uploadVoice,
} from '../services/omniApi';
import { VoiceOrb } from './VoiceOrb';

const ROLE_TAGS = ['Male', 'Female', 'Narrator', 'Villain', 'Hero', 'Youth', 'Custom'] as const;

export function VoiceVaultTab() {
  const {
    apiConfig,
    serverHealth,
    voices,
    isLoadingVoices,
    refreshVoices,
    selectVoiceForStudio,
    selectTrendingForStudio,
    setIsServerConfigOpen,
    notify,
  } = useStudio();

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Upload Form State
  const [name, setName] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('Narrator');
  const [customTag, setCustomTag] = useState('');
  const [refText, setRefText] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [syncingSampleId, setSyncingSampleId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Hidden audio element for previews
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlsRef = useRef<Map<string, string>>(new Map());
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const mapRef = previewUrlsRef;
    return () => {
      mapRef.current.forEach((url) => URL.revokeObjectURL(url));
      mapRef.current.clear();
    };
  }, []);

  const filteredTrending = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TRENDING_VOICES.filter(
      (v) =>
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.role.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredVoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voices.filter(
      (v) =>
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.tag.toLowerCase().includes(q) ||
        (v.ref_text || '').toLowerCase().includes(q)
    );
  }, [voices, searchQuery]);

  const handleToggleTrendingPreview = async (sample: TrendingVoiceSample) => {
    const audio = previewAudioRef.current;
    if (!audio) return;

    if (playingId === sample.id && !audio.paused) {
      audio.pause();
      setPlayingId(null);
      return;
    }

    try {
      audio.pause();
      audio.src = sample.audioUrl;
      audio.currentTime = 0;
      await audio.play();
      setPlayingId(sample.id);
    } catch {
      setPlayingId(null);
      notify('error', 'Preview blocked', 'Tap play again to listen.');
    }
  };

  const handleToggleServerPreview = async (voice: SavedVoice) => {
    const audio = previewAudioRef.current;
    if (!audio) return;

    if (playingId === voice.id && !audio.paused) {
      audio.pause();
      setPlayingId(null);
      return;
    }

    audio.pause();
    setPlayingId(null);

    try {
      let objectUrl = previewUrlsRef.current.get(voice.id);
      if (!objectUrl) {
        setLoadingPreviewId(voice.id);
        const blob = await fetchVoicePreviewBlob(apiConfig, voice.id);
        objectUrl = URL.createObjectURL(blob);
        previewUrlsRef.current.set(voice.id, objectUrl);
      }

      audio.src = objectUrl;
      audio.currentTime = 0;
      await audio.play();
      setPlayingId(voice.id);
    } catch (err) {
      setPlayingId(null);
      if (err instanceof OmniApiError) {
        notify('error', 'Preview unavailable', err.message);
      } else {
        notify('error', 'Preview failed', 'Could not play saved voice sample.');
      }
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const handleSyncTrendingToServer = async (sample: TrendingVoiceSample) => {
    if (!apiConfig.baseUrl.trim()) {
      notify(
        'warning',
        'Server not connected',
        'Connect your Colab or Kaggle server to push voices to your remote Vault.'
      );
      setIsServerConfigOpen(true);
      return;
    }

    setSyncingSampleId(sample.id);
    try {
      const file = await fetchTrendingSampleAsFile(sample);
      await uploadVoice(apiConfig, {
        name: sample.name,
        tag: sample.role,
        refText: sample.refText,
        audioFile: file,
      });
      notify(
        'success',
        `${sample.name} synced to Server Vault`,
        'Now available in your remote Colab/Kaggle voice list.'
      );
      await refreshVoices(true);
    } catch (err) {
      if (err instanceof OmniApiError) {
        notify('error', 'Sync failed', err.message);
      } else {
        notify('error', 'Sync failed', 'Could not upload sample to remote server.');
      }
    } finally {
      setSyncingSampleId(null);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiConfig.baseUrl.trim()) {
      notify('warning', 'Server not connected', 'Open Server Config first.');
      setIsServerConfigOpen(true);
      return;
    }
    if (!name.trim() || !audioFile) {
      notify('warning', 'Missing fields', 'Enter a character name and select an audio clip.');
      return;
    }

    const finalTag =
      selectedTag === 'Custom' ? customTag.trim() || 'Character' : selectedTag;

    setIsUploading(true);
    try {
      await uploadVoice(apiConfig, {
        name: name.trim(),
        tag: finalTag,
        refText: refText.trim(),
        audioFile,
      });
      notify('success', 'Character uploaded', `${name.trim()} saved to your active server.`);
      setName('');
      setRefText('');
      setAudioFile(null);
      setIsUploadOpen(false);
      await refreshVoices(true);
    } catch (err) {
      if (err instanceof OmniApiError) {
        notify('error', 'Upload failed', err.message);
      } else {
        notify('error', 'Upload failed', 'Could not upload voice sample.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmDelete = async (voice: SavedVoice) => {
    setDeletingId(voice.id);
    try {
      await deleteVoice(apiConfig, voice.id);
      if (playingId === voice.id && previewAudioRef.current) {
        previewAudioRef.current.pause();
        setPlayingId(null);
      }
      setConfirmDeleteId(null);
      notify('success', 'Voice deleted', `${voice.name} removed from active server.`);
      await refreshVoices(true);
    } catch (err) {
      if (err instanceof OmniApiError) {
        notify('error', 'Delete failed', err.message);
      } else {
        notify('error', 'Delete failed', 'Could not delete voice.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <audio
        ref={previewAudioRef}
        onEnded={() => setPlayingId(null)}
        onPause={() => setPlayingId(null)}
      />

      {/* Clean Header + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">
          Voices
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshVoices(false)}
            disabled={isLoadingVoices}
            className="flex h-10 items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#13151C] px-3.5 text-xs font-semibold text-zinc-300 hover:border-white/25 hover:text-white active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingVoices ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-zinc-100 px-4 text-xs font-bold text-zinc-950 shadow-sm hover:bg-white active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            <span>Add a new voice</span>
          </button>
        </div>
      </div>

      {/* Rounded Pill Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search voices"
          className="h-12 w-full rounded-full border border-white/[0.1] bg-[#12141B] pr-4 pl-11 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
        />
      </div>

      {/* Trending on Instagram and YouTube — Clean ElevenLabs List Style with VoiceOrb */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-tr from-amber-500 via-pink-500 to-violet-600 text-white">
            <Instagram className="h-3 w-3" />
          </span>
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-rose-600 text-white">
            <Youtube className="h-3 w-3" />
          </span>
          <h2 className="text-base font-bold text-zinc-100">
            Trending on Instagram &amp; YouTube
          </h2>
        </div>

        <div className="divide-y divide-white/[0.06] rounded-3xl border border-white/[0.09] bg-[#101218]/90 px-2 py-1">
          {filteredTrending.map((sample) => {
            const isPlaying = playingId === sample.id;
            const isSyncing = syncingSampleId === sample.id;

            return (
              <div
                key={sample.id}
                onClick={() => selectTrendingForStudio(sample.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectTrendingForStudio(sample.id);
                  }
                }}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-white/[0.04]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <VoiceOrb
                    seed={sample.name}
                    size="md"
                    isPlaying={isPlaying}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-zinc-100">
                      {sample.name} - {sample.role}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      Hindi · {sample.gender} · {sample.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {serverHealth.status === 'ready' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSyncTrendingToServer(sample);
                      }}
                      disabled={isSyncing}
                      title="Save to Server Vault"
                      className="hidden h-9 items-center gap-1 rounded-full border border-white/[0.1] bg-[#161821] px-3 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white sm:inline-flex"
                    >
                      {isSyncing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>Vault</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleTrendingPreview(sample);
                    }}
                    aria-label={isPlaying ? `Pause ${sample.name}` : `Preview ${sample.name}`}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all active:scale-95 ${
                      isPlaying
                        ? 'border-white bg-zinc-100 text-zinc-950'
                        : 'border-white/[0.1] bg-[#161821] text-zinc-200 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Server Voice Vault List */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-100">
          Your Server Voice Vault
        </h2>

        {filteredVoices.length === 0 ? (
          <div className="flex items-center justify-between gap-4 rounded-3xl border border-white/[0.08] bg-[#101218]/75 p-5">
            <div>
              <p className="text-sm font-semibold text-zinc-200">
                No custom voices uploaded to your server yet
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                Tap any voice above to clone immediately, or upload a 3–15s reference WAV/MP3.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#161821] px-4 text-xs font-semibold text-zinc-200 hover:border-white/25 hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Upload Voice</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] rounded-3xl border border-white/[0.09] bg-[#101218]/90 px-2 py-1">
            {filteredVoices.map((voice) => {
              const isPlaying = playingId === voice.id;
              const isLoadingPreview = loadingPreviewId === voice.id;
              const isConfirmingDelete = confirmDeleteId === voice.id;
              const isDeleting = deletingId === voice.id;

              return (
                <div
                  key={voice.id}
                  onClick={() => selectVoiceForStudio(voice.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectVoiceForStudio(voice.id);
                    }
                  }}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <VoiceOrb
                      seed={voice.name + voice.id}
                      size="md"
                      isPlaying={isPlaying}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-zinc-100">
                        {voice.name} - {voice.tag}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-zinc-400">
                        {voice.ref_text || 'Saved Server Character Voice'}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 rounded-full border border-white/[0.1] px-2.5 text-xs text-zinc-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(voice)}
                          disabled={isDeleting}
                          className="h-8 rounded-full bg-rose-600 px-3 text-xs font-semibold text-white"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleServerPreview(voice)}
                          disabled={isLoadingPreview}
                          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all active:scale-95 ${
                            isPlaying
                              ? 'border-white bg-zinc-100 text-zinc-950'
                              : 'border-white/[0.1] bg-[#161821] text-zinc-200 hover:border-white/30'
                          }`}
                        >
                          {isLoadingPreview ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : isPlaying ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(voice.id)}
                          aria-label={`Delete ${voice.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Upload Character Modal */}
      <AnimatePresence>
        {isUploadOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => !isUploading && setIsUploadOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-t-3xl border border-white/[0.1] bg-[#101119] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-zinc-100">
                    Add a new voice
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Clone a voice sample to your active GPU server
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !isUploading && setIsUploadOpen(false)}
                  aria-label="Close modal"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div>
                  <label htmlFor="vault-char-name" className="block text-xs font-medium text-zinc-300">
                    Character Name
                  </label>
                  <input
                    id="vault-char-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kabir Narrator"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#090A10] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-zinc-300">
                    Role Tag
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {ROLE_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(tag)}
                        className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium transition-colors active:scale-95 ${
                          selectedTag === tag
                            ? 'border-white bg-zinc-100 text-zinc-950'
                            : 'border-white/[0.08] bg-[#090A10] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  {selectedTag === 'Custom' && (
                    <input
                      type="text"
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      placeholder="Custom tag..."
                      className="mt-2 h-9 w-full rounded-xl border border-white/[0.1] bg-[#090A10] px-3 text-xs text-zinc-100"
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="vault-ref-text" className="block text-xs font-medium text-zinc-300">
                    Reference Transcript <span className="text-zinc-500">(Optional)</span>
                  </label>
                  <input
                    id="vault-ref-text"
                    type="text"
                    value={refText}
                    onChange={(e) => setRefText(e.target.value)}
                    placeholder="Words spoken in the audio sample..."
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.1] bg-[#090A10] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-zinc-300">
                    Audio Sample File
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac"
                    onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) setAudioFile(file);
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
                    className={`mt-1.5 flex cursor-pointer items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
                      isDragging
                        ? 'border-white/50 bg-white/[0.06]'
                        : 'border-white/[0.12] bg-[#090A10] hover:border-white/[0.22]'
                    }`}
                  >
                    {audioFile ? (
                      <div className="flex w-full items-center justify-between gap-3 text-left">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileAudio className="h-5 w-5 shrink-0 text-emerald-400" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-100">
                              {audioFile.name}
                            </p>
                            <p className="font-mono text-xs tabular-nums text-zinc-500">
                              {(audioFile.size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAudioFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <Upload className="mx-auto mb-1.5 h-5 w-5 text-zinc-400" />
                        <p className="text-xs font-medium text-zinc-200">
                          Drop audio sample or click to select
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setIsUploadOpen(false)}
                    className="min-h-[42px] rounded-full border border-white/[0.08] bg-[#161722] px-4 text-xs font-medium text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="flex min-h-[42px] items-center gap-2 rounded-full bg-zinc-100 px-5 text-xs font-bold text-zinc-950 hover:bg-white disabled:opacity-60"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <span>Save Voice</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
