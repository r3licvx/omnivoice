import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  FileAudio,
  Instagram,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  Wand2,
  X,
  Youtube,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { TRENDING_VOICES } from '../data/trendingVoices';
import type { SavedVoice, TrendingVoiceSample } from '../types';
import {
  deleteVoice,
  fetchVoicePreviewBlob,
  OmniApiError,
  uploadVoice,
} from '../services/omniApi';
import { VoiceOrb } from './VoiceOrb';

export interface SelectedVoiceChoice {
  source: 'trending' | 'saved' | 'design';
  id: string;
  name: string;
  subtitle: string;
  instruct?: string;
}

interface VoicesSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentChoice: SelectedVoiceChoice;
  onSelectVoice: (choice: SelectedVoiceChoice) => void;
  recentVoiceIds?: string[];
}

const ROLE_TAGS = ['Narrator', 'Male', 'Female', 'Dramatic', 'Commercial', 'Hero'] as const;

export function VoicesSheetModal({
  isOpen,
  onClose,
  currentChoice,
  onSelectVoice,
  recentVoiceIds = ['trending-viraj', 'trending-monika', 'trending-shardul'],
}: VoicesSheetModalProps) {
  const {
    apiConfig,
    voices,
    refreshVoices,
    setIsServerConfigOpen,
    notify,
  } = useStudio();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAllTrending, setShowAllTrending] = useState(true);
  const [activeSubModal, setActiveSubModal] = useState<'none' | 'upload' | 'design'>('none');

  // Upload new voice state
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('Narrator');
  const [newRefText, setNewRefText] = useState('');
  const [newAudioFile, setNewAudioFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Voice Design prompt state
  const [designName, setDesignName] = useState('Cinematic Narrator');
  const [designPrompt, setDesignPrompt] = useState(
    'male, deep cinematic, calm authoritative narrator, warm studio mic'
  );

  // Preview audio
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlsRef = useRef<Map<string, string>>(new Map());
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const mapRef = previewUrlsRef;
    return () => {
      mapRef.current.forEach((url) => URL.revokeObjectURL(url));
      mapRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!isOpen && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPlayingId(null);
      setActiveSubModal('none');
    }
  }, [isOpen]);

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

  const filteredServerVoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voices.filter(
      (v) =>
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.tag.toLowerCase().includes(q)
    );
  }, [voices, searchQuery]);

  const toggleTrendingPreview = async (
    e: React.MouseEvent,
    sample: TrendingVoiceSample
  ) => {
    e.stopPropagation();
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
    }
  };

  const toggleServerPreview = async (e: React.MouseEvent, voice: SavedVoice) => {
    e.stopPropagation();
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
      let url = previewUrlsRef.current.get(voice.id);
      if (!url) {
        setLoadingPreviewId(voice.id);
        const blob = await fetchVoicePreviewBlob(apiConfig, voice.id);
        url = URL.createObjectURL(blob);
        previewUrlsRef.current.set(voice.id, url);
      }
      audio.src = url;
      audio.currentTime = 0;
      await audio.play();
      setPlayingId(voice.id);
    } catch (err) {
      if (err instanceof OmniApiError) {
        notify('error', 'Preview failed', err.message);
      }
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiConfig.baseUrl.trim()) {
      notify('warning', 'Connect Server First', 'Connect your Colab/Kaggle server to upload voices.');
      setIsServerConfigOpen(true);
      return;
    }
    if (!newName.trim() || !newAudioFile) {
      notify('warning', 'Missing fields', 'Provide a name and a 3–15s reference audio sample.');
      return;
    }

    setIsUploading(true);
    try {
      const created = await uploadVoice(apiConfig, {
        name: newName.trim(),
        tag: newTag,
        refText: newRefText.trim(),
        audioFile: newAudioFile,
      });
      await refreshVoices(true);
      notify('success', 'Voice cloned to Vault', `${newName.trim()} is ready.`);
      setNewName('');
      setNewRefText('');
      setNewAudioFile(null);
      setActiveSubModal('none');
      if (created) {
        onSelectVoice({
          source: 'saved',
          id: created.id,
          name: created.name,
          subtitle: created.tag,
        });
        onClose();
      }
    } catch (err) {
      if (err instanceof OmniApiError) {
        notify('error', 'Upload failed', err.message);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteServerVoice = async (e: React.MouseEvent, voice: SavedVoice) => {
    e.stopPropagation();
    setDeletingId(voice.id);
    try {
      await deleteVoice(apiConfig, voice.id);
      notify('success', 'Voice removed', `${voice.name} deleted.`);
      await refreshVoices(true);
    } catch (err) {
      if (err instanceof OmniApiError) {
        notify('error', 'Delete failed', err.message);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const visibleTrending = showAllTrending
    ? filteredTrending
    : filteredTrending.slice(0, 4);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
        >
          <audio
            ref={previewAudioRef}
            onEnded={() => setPlayingId(null)}
            onPause={() => setPlayingId(null)}
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Voices"
            className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#0D0E12] shadow-2xl sm:rounded-3xl"
          >
            {/* Top Header: "Voices" + Close X */}
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <h2 className="text-lg font-bold tracking-tight text-zinc-100">
                Voices
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close voices picker"
                className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search Input Pill */}
            <div className="px-5 pb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search voices"
                  className="h-11 w-full rounded-full border border-white/[0.1] bg-[#14161D] pr-4 pl-11 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
                />
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 pt-1 pb-6">
              {/* "+ Add a new voice" & "Voice Design" Quick Rows */}
              {activeSubModal === 'none' ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubModal('upload')}
                    className="flex w-full items-center gap-3.5 rounded-2xl p-2 text-left transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-sm">
                      <Plus className="h-5 w-5" strokeWidth={2.25} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-100">
                        Add a new voice
                      </p>
                      <p className="text-xs text-zinc-400">
                        Create or clone a voice in seconds
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSubModal('design')}
                    className="flex w-full items-center gap-3.5 rounded-2xl p-2 text-left transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#171922] text-zinc-200">
                      <Wand2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-100">
                        Custom Voice Design
                      </p>
                      <p className="text-xs text-zinc-400">
                        Describe any character voice with a text prompt
                      </p>
                    </div>
                  </button>
                </div>
              ) : activeSubModal === 'upload' ? (
                <form
                  onSubmit={handleUploadSubmit}
                  className="space-y-3 rounded-2xl border border-white/[0.1] bg-[#13151C] p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-zinc-100">
                      Clone a New Voice to Server Vault
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSubModal('none')}
                      className="text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Character name (e.g. Kabir)"
                    className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#0B0C10] px-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setNewTag(tag)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          newTag === tag
                            ? 'bg-zinc-100 text-zinc-950'
                            : 'bg-[#0B0C10] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.wav,.mp3,.m4a,.ogg,.flac"
                    onChange={(e) => setNewAudioFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.15] bg-[#0B0C10] px-3 py-3 text-xs text-zinc-300 hover:border-white/30"
                  >
                    {newAudioFile ? (
                      <>
                        <FileAudio className="h-4 w-4 text-emerald-400" />
                        <span className="truncate">{newAudioFile.name}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 text-zinc-400" />
                        <span>Select 3–15s WAV / MP3 voice clip</span>
                      </>
                    )}
                  </button>

                  <input
                    type="text"
                    value={newRefText}
                    onChange={(e) => setNewRefText(e.target.value)}
                    placeholder="Optional reference transcript..."
                    className="h-9 w-full rounded-xl border border-white/[0.1] bg-[#0B0C10] px-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={isUploading}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-zinc-100 text-xs font-bold text-zinc-950 hover:bg-white disabled:opacity-50"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Cloning Voice...</span>
                      </>
                    ) : (
                      <span>Save &amp; Use Voice</span>
                    )}
                  </button>
                </form>
              ) : (
                <div className="space-y-3 rounded-2xl border border-white/[0.1] bg-[#13151C] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-zinc-100">
                      Prompt Voice Design
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSubModal('none')}
                      className="text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                  </div>
                  <input
                    type="text"
                    value={designName}
                    onChange={(e) => setDesignName(e.target.value)}
                    placeholder="Display Name"
                    className="h-9 w-full rounded-xl border border-white/[0.1] bg-[#0B0C10] px-3 text-xs text-zinc-100"
                  />
                  <textarea
                    rows={2}
                    value={designPrompt}
                    onChange={(e) => setDesignPrompt(e.target.value)}
                    placeholder="e.g. male, deep cinematic, calm authoritative narrator"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0B0C10] p-2.5 text-xs text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSelectVoice({
                        source: 'design',
                        id: `design-${Date.now()}`,
                        name: designName.trim() || 'Voice Design',
                        subtitle: designPrompt.trim(),
                        instruct: designPrompt.trim(),
                      });
                      setActiveSubModal('none');
                      onClose();
                    }}
                    className="flex h-10 w-full items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-950 hover:bg-white"
                  >
                    Use Voice Prompt
                  </button>
                </div>
              )}

              {/* Recently Used Horizontal Pill Chips (Exact Screenshot 1 Match) */}
              {!searchQuery && (
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">
                    Recently used
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Voices you&apos;ve used recently
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {recentVoiceIds.map((id) => {
                      const sample = TRENDING_VOICES.find((v) => v.id === id);
                      if (!sample) return null;
                      const isCurrent = currentChoice.id === sample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => {
                            onSelectVoice({
                              source: 'trending',
                              id: sample.id,
                              name: sample.name,
                              subtitle: sample.role,
                            });
                            onClose();
                          }}
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                            isCurrent
                              ? 'border-white/30 bg-zinc-100 text-zinc-950'
                              : 'border-white/[0.1] bg-[#161820] text-zinc-100 hover:border-white/25'
                          }`}
                        >
                          <VoiceOrb seed={sample.name} size="xs" />
                          <span>{sample.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Trending on Instagram and YouTube Section */}
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-tr from-amber-500 via-pink-500 to-violet-600 text-white">
                    <Instagram className="h-3 w-3" />
                  </span>
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-rose-600 text-white">
                    <Youtube className="h-3 w-3" />
                  </span>
                  <h3 className="text-sm font-bold text-zinc-100">
                    Trending on Instagram &amp; YouTube
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Instant zero-shot voices pre-loaded with OmniVoice v4
                </p>

                <div className="mt-3 space-y-1">
                  {visibleTrending.map((sample) => {
                    const isPlaying = playingId === sample.id;
                    const isSelected = currentChoice.id === sample.id;

                    return (
                      <div
                        key={sample.id}
                        onClick={() => {
                          onSelectVoice({
                            source: 'trending',
                            id: sample.id,
                            name: sample.name,
                            subtitle: sample.role,
                          });
                          onClose();
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectVoice({
                              source: 'trending',
                              id: sample.id,
                              name: sample.name,
                              subtitle: sample.role,
                            });
                            onClose();
                          }
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-2.5 transition-colors ${
                          isSelected
                            ? 'bg-white/[0.08]'
                            : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <VoiceOrb
                            seed={sample.name}
                            size="md"
                            isPlaying={isPlaying}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-zinc-100">
                              {sample.name} - {sample.role}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-zinc-400">
                              Hindi · {sample.gender} · Conversational · Zero-Shot
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSelected && (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-100">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => toggleTrendingPreview(e, sample)}
                            aria-label={
                              isPlaying
                                ? `Pause ${sample.name}`
                                : `Preview ${sample.name}`
                            }
                            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all active:scale-95 ${
                              isPlaying
                                ? 'border-white bg-zinc-100 text-zinc-950'
                                : 'border-white/[0.1] bg-[#161820] text-zinc-300 hover:border-white/30 hover:text-white'
                            }`}
                          >
                            {isPlaying ? (
                              <Pause className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredTrending.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTrending((prev) => !prev)}
                    className="mt-2.5 flex h-10 w-full items-center justify-center rounded-full bg-[#171922] text-xs font-semibold text-zinc-200 transition-colors hover:bg-[#1E202B]"
                  >
                    {showAllTrending ? 'Show fewer' : 'Show more'}
                  </button>
                )}
              </div>

              {/* Remote Server Voice Vault */}
              {filteredServerVoices.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">
                    Your Server Voice Vault
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Custom cloned voices on your active Colab / Kaggle GPU
                  </p>

                  <div className="mt-3 space-y-1">
                    {filteredServerVoices.map((voice) => {
                      const isPlaying = playingId === voice.id;
                      const isLoading = loadingPreviewId === voice.id;
                      const isSelected = currentChoice.id === voice.id;

                      return (
                        <div
                          key={voice.id}
                          onClick={() => {
                            onSelectVoice({
                              source: 'saved',
                              id: voice.id,
                              name: voice.name,
                              subtitle: voice.tag,
                            });
                            onClose();
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectVoice({
                                source: 'saved',
                                id: voice.id,
                                name: voice.name,
                                subtitle: voice.tag,
                              });
                              onClose();
                            }
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-2.5 transition-colors ${
                            isSelected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <VoiceOrb
                              seed={voice.name + voice.id}
                              size="md"
                              isPlaying={isPlaying}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-zinc-100">
                                {voice.name} - {voice.tag}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-zinc-400">
                                {voice.ref_text || 'Custom Cloned Server Voice'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => toggleServerPreview(e, voice)}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-[#161820] text-zinc-300 hover:text-white"
                            >
                              {isLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : isPlaying ? (
                                <Pause className="h-3.5 w-3.5 fill-current" />
                              ) : (
                                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteServerVoice(e, voice)}
                              disabled={deletingId === voice.id}
                              aria-label={`Delete ${voice.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
