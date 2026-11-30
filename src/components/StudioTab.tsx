import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronDown,
  Clapperboard,
  Download,
  Film,
  FolderDown,
  Loader2,
  Mic2,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  fetchTrendingSampleAsFile,
  TRENDING_VOICES,
} from '../data/trendingVoices';
import { saveMediaToFolder, triggerFileDownload } from '../services/omniApi';
import { VoiceOrb } from './VoiceOrb';
import {
  type SelectedVoiceChoice,
  VoicesSheetModal,
} from './VoicesSheetModal';
import { TactileStepper } from './SpeedStepper';

interface SpeakerBlock {
  id: string;
  voice: SelectedVoiceChoice;
  text: string;
}

interface StudioProject {
  id: string;
  title: string;
  cardColor: string;
  blocks: SpeakerBlock[];
  updatedAt: number;
}

const DEFAULT_PROJECTS: StudioProject[] = [
  {
    id: 'proj-rich-morning',
    title: 'क्या होगा अगर कल सुबह उठते ही... मैं दुनिया का सबसे अमीर इंसान बन जाऊँ?',
    cardColor: 'bg-[#465314] hover:bg-[#505F17]',
    updatedAt: Date.now() - 3600_000,
    blocks: [
      {
        id: 'blk-1',
        voice: {
          source: 'trending',
          id: 'trending-viraj',
          name: 'Viraj',
          subtitle: 'Dramatic & Epic',
        },
        text: 'क्या होगा अगर कल सुबह उठते ही... मैं दुनिया का सबसे अमीर इंसान बन जाऊँ?\nसोचो भाई! सबसे पहले तो एलन मस्क की सारी अकड़ ढीली हो जाएगी! जो बंदा मंगल ग्रह पर बस्ती बसाने की बातें करता था, अब वो मेरे घर के बाहर खड़े होकर गाड़ी साफ़ करेगा।',
      },
    ],
  },
  {
    id: 'proj-channel-world',
    title: 'क्या होगा अगर हमारा ये चैनल... दुनिया का सबसे बड़ा चैनल बन जाए?',
    cardColor: 'bg-[#E65F4B] hover:bg-[#EE6854]',
    updatedAt: Date.now() - 7200_000,
    blocks: [
      {
        id: 'blk-2',
        voice: {
          source: 'trending',
          id: 'trending-aarush',
          name: 'Aarush',
          subtitle: 'Creator & Podcast',
        },
        text: 'क्या होगा अगर हमारा ये चैनल... दुनिया का सबसे बड़ा क्रिएटर चैनल बन जाए? सोचो, अगर कल अचानक तुम्हारा फोन बंद हो जाए, तो सबसे पहले तुम्हें कौन सा काम याद आएगा?',
      },
    ],
  },
  {
    id: 'proj-one-nation',
    title: 'अगर पूरी दुनिया आज अचानक से सिर्फ़ एक देश बन जाए तो क्या होगा?',
    cardColor: 'bg-[#DFB547] text-zinc-950 hover:bg-[#E7BE52]',
    updatedAt: Date.now() - 10800_000,
    blocks: [
      {
        id: 'blk-3',
        voice: {
          source: 'trending',
          id: 'trending-shardul',
          name: 'Shardul K',
          subtitle: 'Mythology Storyteller',
        },
        text: 'अगर पूरी दुनिया आज अचानक से सिर्फ़ एक देश बन जाए तो न कोई बॉर्डर होगा और न कोई पासपोर्ट। हनुमान जी जब समुद्र पार करने के लिए उठे, तो उनके भीतर का विश्वास ही उनकी सबसे बड़ी शक्ति बन गया।',
      },
    ],
  },
  {
    id: 'proj-midnight-mystery',
    title: 'अँधेरी रात में जब पूरा शहर सो रहा होता है, तब असली कहानी शुरू होती है',
    cardColor: 'bg-[#2E327A] hover:bg-[#363B8C]',
    updatedAt: Date.now() - 14400_000,
    blocks: [
      {
        id: 'blk-4',
        voice: {
          source: 'trending',
          id: 'trending-monika',
          name: 'Monika Sogam',
          subtitle: 'Premium Commercial',
        },
        text: 'अँधेरी रात में जब पूरा शहर सो रहा होता है, तब असली कहानी शुरू होती है। हर ख़ामोशी के पीछे एक राज़ छुपा है।',
      },
    ],
  },
];

const CARD_PALETTES = [
  'bg-[#465314] hover:bg-[#505F17]',
  'bg-[#E65F4B] hover:bg-[#EE6854]',
  'bg-[#DFB547] text-zinc-950 hover:bg-[#E7BE52]',
  'bg-[#2E327A] hover:bg-[#363B8C]',
  'bg-[#165B4C] hover:bg-[#1B6B5A]',
];

const SAMPLE_SCRIPTS = [
  'क्या होगा अगर कल सुबह उठते ही... मैं दुनिया का सबसे अमीर इंसान बन जाऊँ?\nसोचो भाई! सबसे पहले तो एलन मस्क की सारी अकड़ ढीली हो जाएगी!',
  'अँधेरी रात में जब पूरा शहर सो रहा होता है, तब असली कहानी शुरू होती है। हर ख़ामोशी के पीछे एक राज़ छुपा है।',
  'हनुमान जी जब समुद्र पार करने के लिए उठे, तो उनके भीतर का विश्वास ही उनकी सबसे बड़ी शक्ति बन गया।',
  'In a world shaped by silence, one voice can rewrite everything. Welcome to OmniVoice Studio.',
];

function formatShortTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function StudioTab() {
  const {
    apiConfig,
    preselectedVoiceId,
    clearPreselectedVoice,
    preselectedTrendingId,
    clearPreselectedTrending,
    voices,
    activeJobs,
    history,
    startTtsJob,
    startSceneDubJob,
    setActiveTab,
    setIsServerConfigOpen,
    notify,
  } = useStudio();

  const [projects, setProjects] = useState<StudioProject[]>(DEFAULT_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);

  // Voice sheet modal state
  const [isVoicesOpen, setIsVoicesOpen] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [recentVoiceIds, setRecentVoiceIds] = useState<string[]>([
    'trending-viraj',
    'trending-monika',
    'trending-shardul',
  ]);

  // Tactile speed stepper popover (locked to 1.0x default)
  const [speed, setSpeed] = useState<number>(1.0);
  const [showSpeedPopover, setShowSpeedPopover] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);

  // Docked studio audio player state (hidden <audio>, zero browser default bar)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playingCardId, setPlayingCardId] = useState<string | null>(null);
  const cardPreviewAudioRef = useRef<HTMLAudioElement | null>(null);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || null;

  // Handle incoming voice selection from Vault tab
  useEffect(() => {
    if (preselectedVoiceId) {
      const matched = voices.find((v) => v.id === preselectedVoiceId);
      if (matched) {
        const newProj: StudioProject = {
          id: `proj-${Date.now()}`,
          title: `${matched.name} — नया प्रोजेक्ट`,
          cardColor: CARD_PALETTES[projects.length % CARD_PALETTES.length],
          updatedAt: Date.now(),
          blocks: [
            {
              id: `blk-${Date.now()}`,
              voice: {
                source: 'saved',
                id: matched.id,
                name: matched.name,
                subtitle: matched.tag,
              },
              text: SAMPLE_SCRIPTS[0],
            },
          ],
        };
        setProjects((prev) => [newProj, ...prev]);
        setActiveProjectId(newProj.id);
      }
      clearPreselectedVoice();
    }
  }, [preselectedVoiceId, voices, clearPreselectedVoice, projects.length]);

  useEffect(() => {
    if (preselectedTrendingId) {
      const matched = TRENDING_VOICES.find((v) => v.id === preselectedTrendingId);
      if (matched) {
        const newProj: StudioProject = {
          id: `proj-${Date.now()}`,
          title: matched.refText.slice(0, 48),
          cardColor: CARD_PALETTES[projects.length % CARD_PALETTES.length],
          updatedAt: Date.now(),
          blocks: [
            {
              id: `blk-${Date.now()}`,
              voice: {
                source: 'trending',
                id: matched.id,
                name: matched.name,
                subtitle: matched.role,
              },
              text: matched.refText,
            },
          ],
        };
        setProjects((prev) => [newProj, ...prev]);
        setActiveProjectId(newProj.id);
      }
      clearPreselectedTrending();
    }
  }, [preselectedTrendingId, clearPreselectedTrending, projects.length]);

  // Latest generated audio track from global history
  const latestAudioTrack =
    history.find((item) => item.mode === 'tts' || item.mode === 'scene-dub') ||
    null;

  // Active background job for TTS / Scene
  const activeJob = activeJobs.find(
    (j) => (j.kind === 'tts' || j.kind === 'scene-dub') && j.status !== 'failed'
  );

  // Sync docked audio element when a new track finishes or when project switches
  const primaryBlockVoice = activeProject?.blocks[0]?.voice;
  const fallbackPreviewUrl =
    primaryBlockVoice?.source === 'trending'
      ? TRENDING_VOICES.find((v) => v.id === primaryBlockVoice.id)?.audioUrl
      : TRENDING_VOICES[0].audioUrl;

  const activeAudioUrl = latestAudioTrack?.url || fallbackPreviewUrl || '';

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setIsPlaying(false);
    setCurrentTime(0);
    audio.pause();
    audio.currentTime = 0;
  }, [activeAudioUrl, activeProjectId]);

  const togglePlayDocked = async () => {
    const audio = audioRef.current;
    if (!audio || !activeAudioUrl) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        notify('error', 'Playback blocked', 'Tap play again to start audio.');
      }
    } else {
      audio.pause();
    }
  };

  const handleSeekDocked = (targetSec: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(duration) || duration <= 0) return;
    const clamped = Math.max(0, Math.min(duration, targetSec));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const createNewTtsProject = (multiSpeaker = false) => {
    const firstSample = TRENDING_VOICES[0];
    const secondSample = TRENDING_VOICES[1];
    const blocks: SpeakerBlock[] = [
      {
        id: `blk-${Date.now()}-1`,
        voice: {
          source: 'trending',
          id: firstSample.id,
          name: firstSample.name,
          subtitle: firstSample.role,
        },
        text: SAMPLE_SCRIPTS[0],
      },
    ];

    if (multiSpeaker) {
      blocks.push({
        id: `blk-${Date.now()}-2`,
        voice: {
          source: 'trending',
          id: secondSample.id,
          name: secondSample.name,
          subtitle: secondSample.role,
        },
        text: 'अरे भाई! सपने देखना अच्छी बात है, लेकिन पहले आज का नया वीडियो तो रिकॉर्ड कर लो!',
      });
    }

    const newProj: StudioProject = {
      id: `proj-${Date.now()}`,
      title: blocks[0].text.slice(0, 46),
      cardColor: CARD_PALETTES[projects.length % CARD_PALETTES.length],
      updatedAt: Date.now(),
      blocks,
    };

    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newProj.id);
    setIsNewProjectModalOpen(false);
  };

  const updateBlockText = (blockId: string, text: string) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== activeProject.id) return proj;
        const nextBlocks = proj.blocks.map((b) =>
          b.id === blockId ? { ...b, text } : b
        );
        const firstText = nextBlocks[0]?.text.trim();
        return {
          ...proj,
          title: firstText ? firstText.slice(0, 52) : proj.title,
          updatedAt: Date.now(),
          blocks: nextBlocks,
        };
      })
    );
  };

  const updateBlockVoice = (blockId: string, voice: SelectedVoiceChoice) => {
    if (!activeProject) return;
    if (voice.source === 'trending') {
      setRecentVoiceIds((prev) => [
        voice.id,
        ...prev.filter((id) => id !== voice.id),
      ].slice(0, 4));
    }
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== activeProject.id) return proj;
        return {
          ...proj,
          updatedAt: Date.now(),
          blocks: proj.blocks.map((b) =>
            b.id === blockId ? { ...b, voice } : b
          ),
        };
      })
    );
  };

  const addSpeakerBlock = () => {
    if (!activeProject) return;
    const nextSample =
      TRENDING_VOICES[activeProject.blocks.length % TRENDING_VOICES.length];
    const newBlock: SpeakerBlock = {
      id: `blk-${Date.now()}`,
      voice: {
        source: 'trending',
        id: nextSample.id,
        name: nextSample.name,
        subtitle: nextSample.role,
      },
      text: '',
    };
    setProjects((prev) =>
      prev.map((proj) =>
        proj.id === activeProject.id
          ? { ...proj, blocks: [...proj.blocks, newBlock], updatedAt: Date.now() }
          : proj
      )
    );
  };

  const removeSpeakerBlock = (blockId: string) => {
    if (!activeProject || activeProject.blocks.length <= 1) return;
    setProjects((prev) =>
      prev.map((proj) =>
        proj.id === activeProject.id
          ? {
              ...proj,
              blocks: proj.blocks.filter((b) => b.id !== blockId),
              updatedAt: Date.now(),
            }
          : proj
      )
    );
  };

  const handleCycleSampleScript = () => {
    if (!activeProject) return;
    const nextIdx = (sampleIdx + 1) % SAMPLE_SCRIPTS.length;
    setSampleIdx(nextIdx);
    const firstBlock = activeProject.blocks[0];
    if (firstBlock) {
      updateBlockText(firstBlock.id, SAMPLE_SCRIPTS[nextIdx]);
    }
  };

  const handleGenerateProject = async () => {
    if (!activeProject) return;
    const validBlocks = activeProject.blocks.filter((b) => b.text.trim().length > 0);
    if (validBlocks.length === 0) {
      notify('warning', 'Script is empty', 'Type your Hindi or English dialogue above.');
      return;
    }

    if (!apiConfig.baseUrl.trim()) {
      notify(
        'warning',
        'Connect GPU Server',
        'Paste your Colab or Kaggle Endpoint URL & API Key to synthesize.'
      );
      setIsServerConfigOpen(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(11, 19);

      if (validBlocks.length === 1) {
        const blk = validBlocks[0];
        if (blk.voice.source === 'trending') {
          const sample =
            TRENDING_VOICES.find((v) => v.id === blk.voice.id) ||
            TRENDING_VOICES[0];
          const sampleFile = await fetchTrendingSampleAsFile(sample);
          await startTtsJob(
            {
              text: blk.text,
              speed,
              refAudio: sampleFile,
              refText: sample.refText,
            },
            {
              title: activeProject.title.slice(0, 42),
              subtitle: `${sample.name} - ${sample.role}`,
              filename: `omnivoice-${sample.name.toLowerCase()}-${timestamp}.wav`,
              textPreview: blk.text.slice(0, 120),
            }
          );
        } else if (blk.voice.source === 'saved') {
          await startTtsJob(
            {
              text: blk.text,
              speed,
              voiceId: blk.voice.id,
            },
            {
              title: activeProject.title.slice(0, 42),
              subtitle: `${blk.voice.name} - ${blk.voice.subtitle}`,
              filename: `omnivoice-vault-${timestamp}.wav`,
              textPreview: blk.text.slice(0, 120),
            }
          );
        } else {
          await startTtsJob(
            {
              text: blk.text,
              speed,
              instruct: blk.voice.instruct || blk.voice.subtitle,
            },
            {
              title: activeProject.title.slice(0, 42),
              subtitle: `${blk.voice.name}`,
              filename: `omnivoice-design-${timestamp}.wav`,
              textPreview: blk.text.slice(0, 120),
            }
          );
        }
      } else {
        // Multi-speaker project -> sends lines to /api/v1/dubbing/generate
        const lines = validBlocks.map((b) => {
          if (b.voice.source === 'saved') {
            return {
              voice_id: b.voice.id,
              text: b.text.trim(),
              speed,
              pause_after: 0.35,
            };
          }
          const sample = TRENDING_VOICES.find((v) => v.id === b.voice.id);
          return {
            instruct:
              b.voice.instruct ||
              (sample
                ? `${sample.gender.toLowerCase()}, ${sample.role.toLowerCase()}, expressive natural hindi`
                : 'male, deep cinematic, calm'),
            text: b.text.trim(),
            speed,
            pause_after: 0.35,
          };
        });

        await startSceneDubJob(lines, {
          title: activeProject.title.slice(0, 42),
          subtitle: `${validBlocks.length} Speakers Merged`,
          filename: `omnivoice-scene-${timestamp}.wav`,
          textPreview: validBlocks.map((b) => b.text).join(' · ').slice(0, 120),
        });
      }
    } catch {
      // Handled by context toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleProjectCardPreview = async (
    e: React.MouseEvent,
    proj: StudioProject
  ) => {
    e.stopPropagation();
    const audio = cardPreviewAudioRef.current;
    if (!audio) return;

    if (playingCardId === proj.id && !audio.paused) {
      audio.pause();
      setPlayingCardId(null);
      return;
    }

    const firstVoice = proj.blocks[0]?.voice;
    const sample =
      TRENDING_VOICES.find((v) => v.id === firstVoice?.id) || TRENDING_VOICES[0];

    try {
      audio.pause();
      audio.src = sample.audioUrl;
      audio.currentTime = 0;
      await audio.play();
      setPlayingCardId(proj.id);
    } catch {
      setPlayingCardId(null);
    }
  };

  const currentEditingBlock =
    activeProject?.blocks.find((b) => b.id === editingBlockId) ||
    activeProject?.blocks[0];

  // ============================================================================
  // VIEW 1: CLEAN PROJECT EDITOR (Matches Screenshot 2 — Script at the Top!)
  // ============================================================================
  if (activeProject) {
    const primaryVoice = activeProject.blocks[0]?.voice || {
      source: 'trending' as const,
      id: TRENDING_VOICES[0].id,
      name: TRENDING_VOICES[0].name,
      subtitle: TRENDING_VOICES[0].role,
    };

    return (
      <div className="mx-auto flex h-full max-w-3xl flex-col justify-between">
        <audio
          ref={audioRef}
          src={activeAudioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d)) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
        />

        {/* Top Bar: < Back | Truncated Project Title | + Add Speaker */}
        <div>
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
            <button
              type="button"
              onClick={() => setActiveProjectId(null)}
              aria-label="Back to Home projects"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/[0.08] active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <input
              type="text"
              value={activeProject.title}
              onChange={(e) => {
                const val = e.target.value;
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === activeProject.id ? { ...p, title: val } : p
                  )
                );
              }}
              aria-label="Project title"
              className="min-w-0 flex-1 truncate bg-transparent text-base font-bold tracking-tight text-zinc-100 focus:outline-none sm:text-lg"
            />

            <button
              type="button"
              onClick={addSpeakerBlock}
              title="Add another speaker block"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-95"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          {/* Open-Canvas Script Blocks — Immediately at the Top of the Screen! */}
          <div className="mt-5 space-y-6">
            {activeProject.blocks.map((block, idx) => (
              <motion.div
                key={block.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="group relative"
              >
                {/* Speaker Orb + Name Selector Button (Click opens Voices Sheet) */}
                <div className="mb-2.5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBlockId(block.id);
                      setIsVoicesOpen(true);
                    }}
                    className="inline-flex items-center gap-2.5 rounded-full py-1 pr-2.5 pl-1 text-sm font-bold text-zinc-100 transition-colors hover:bg-white/[0.06] active:scale-95"
                  >
                    <VoiceOrb seed={block.voice.name} size="sm" />
                    <span>{block.voice.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  </button>

                  {activeProject.blocks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSpeakerBlock(block.id)}
                      aria-label={`Remove speaker ${idx + 1}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Clean Open-Canvas Script Textarea */}
                <textarea
                  rows={activeProject.blocks.length === 1 ? 6 : 3}
                  value={block.text}
                  onChange={(e) => updateBlockText(block.id, e.target.value)}
                  placeholder="यहाँ अपनी हिन्दी या English स्क्रिप्ट लिखें..."
                  className="w-full resize-none bg-transparent text-[16px] leading-[1.7] font-normal text-zinc-100 placeholder:text-zinc-600 focus:outline-none sm:text-[17px]"
                />
              </motion.div>
            ))}

            {/* Pill Action Row Below Script: "+ Add a speaker" & "Sample Script" */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={addSpeakerBlock}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/[0.1] bg-[#14161D] px-4 py-2 text-xs font-semibold text-zinc-200 transition-all hover:border-white/25 hover:bg-[#1A1C25] active:scale-95"
              >
                <UserPlus className="h-3.5 w-3.5 text-zinc-300" />
                <span>Add a speaker</span>
              </button>

              <button
                type="button"
                onClick={handleCycleSampleScript}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/[0.1] bg-[#14161D] px-4 py-2 text-xs font-semibold text-zinc-200 transition-all hover:border-white/25 hover:bg-[#1A1C25] active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5 text-zinc-300" />
                <span>Sample script</span>
              </button>
            </div>
          </div>
        </div>

        {/* Docked Bottom Player Card + Regenerate Bar (Matches Screenshot 2) */}
        <div className="mt-8 space-y-3 pt-4">
          {/* Tactile Speed Stepper Popover when Sliders button is toggled */}
          <AnimatePresence>
            {showSpeedPopover && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.15 }}
                className="rounded-2xl border border-white/[0.1] bg-[#13151C] p-3 shadow-xl"
              >
                <TactileStepper
                  label="Voice Speaking Speed (Default 1.0x)"
                  value={speed}
                  min={0.8}
                  max={1.2}
                  step={0.1}
                  unit="x"
                  precision={1}
                  onChange={setSpeed}
                  compact
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sleek Rounded Audio Player Card */}
          <div className="rounded-3xl border border-white/[0.1] bg-[#12141B]/95 p-4 shadow-2xl backdrop-blur-xl">
            {/* Seek Scrubber Bar */}
            <input
              type="range"
              aria-label="Seek audio position"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.01}
              value={currentTime}
              onChange={(e) => handleSeekDocked(Number(e.target.value))}
              className="studio-seek w-full"
            />
            <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums text-zinc-400">
              <span>{formatShortTime(currentTime)}</span>
              <span>{formatShortTime(duration)}</span>
            </div>

            {/* Play Button + Title + Voice Orb Subtitle + Download Actions */}
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={togglePlayDocked}
                  aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-md transition-transform hover:scale-105 active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-zinc-100">
                    {latestAudioTrack ? latestAudioTrack.title : activeProject.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                    <VoiceOrb seed={primaryVoice.name} size="xs" />
                    <span className="truncate">
                      {primaryVoice.name} - {primaryVoice.subtitle}
                    </span>
                    {!latestAudioTrack && (
                      <span className="text-[11px] text-zinc-500">· Sample preview</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Download & Save to Folder Icons */}
              {latestAudioTrack && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      triggerFileDownload(
                        latestAudioTrack.blob,
                        latestAudioTrack.filename
                      );
                      notify('success', 'WAV downloaded', latestAudioTrack.filename);
                    }}
                    title="Download .WAV"
                    aria-label="Download WAV"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-[#191B24] text-zinc-200 transition-colors hover:border-white/30 hover:text-white active:scale-95"
                  >
                    <Download className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const res = await saveMediaToFolder(
                        latestAudioTrack.blob,
                        latestAudioTrack.filename,
                        'audio'
                      );
                      if (res === 'saved-picker') {
                        notify('success', 'Saved to folder', latestAudioTrack.filename);
                      }
                    }}
                    title="Save to Folder"
                    aria-label="Save to Folder"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-[#191B24] text-zinc-200 transition-colors hover:border-white/30 hover:text-white active:scale-95"
                  >
                    <FolderDown className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Bar: Circular Settings/Speed Button + Full-Width Pill Generate/Regenerate CTA */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSpeedPopover((prev) => !prev)}
              aria-label="Toggle speaking speed control"
              title={`Speaking Speed: ${speed.toFixed(1)}x`}
              className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-full border transition-all active:scale-95 ${
                showSpeedPopover
                  ? 'border-white/40 bg-white/15 text-white'
                  : 'border-white/[0.1] bg-[#151720] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleGenerateProject}
              disabled={isSubmitting}
              className="flex h-13 flex-1 items-center justify-center gap-2.5 rounded-full bg-zinc-100 px-6 text-sm font-bold text-zinc-950 shadow-xl transition-all hover:bg-white active:scale-[0.99] disabled:opacity-60"
            >
              {isSubmitting || activeJob ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {activeJob
                      ? `${activeJob.stepMessage} (${Math.round(activeJob.progress)}%)`
                      : 'Starting on GPU...'}
                  </span>
                </>
              ) : (
                <span>{latestAudioTrack ? 'Regenerate' : 'Generate'}</span>
              )}
            </button>
          </div>
        </div>

        {/* Clean Voices Sheet Modal (Screenshot 1) */}
        <VoicesSheetModal
          isOpen={isVoicesOpen}
          onClose={() => setIsVoicesOpen(false)}
          currentChoice={currentEditingBlock?.voice || primaryVoice}
          recentVoiceIds={recentVoiceIds}
          onSelectVoice={(choice) => {
            const targetId = editingBlockId || activeProject.blocks[0]?.id;
            if (targetId) {
              updateBlockVoice(targetId, choice);
            }
          }}
        />
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: HOME & PROJECTS WORKSPACE (Matches Screenshot 3!)
  // ============================================================================
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <audio
        ref={cardPreviewAudioRef}
        onEnded={() => setPlayingCardId(null)}
        onPause={() => setPlayingCardId(null)}
      />

      {/* Top Row: "Home" + Voices Trigger */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">
          Home
        </h1>

        <button
          type="button"
          onClick={() => setIsVoicesOpen(true)}
          className="inline-flex min-h-[40px] items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#13151C] py-1.5 pr-4 pl-2 text-xs font-semibold text-zinc-100 shadow-sm transition-all hover:border-white/25 active:scale-95"
        >
          <VoiceOrb seed="Viraj" size="sm" />
          <span>Explore Voices</span>
        </button>
      </div>

      {/* Primary Full-Width "+ Create new" Pill Button */}
      <button
        type="button"
        onClick={() => setIsNewProjectModalOpen(true)}
        className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-zinc-100 text-sm font-bold text-zinc-950 shadow-lg transition-all hover:bg-white active:scale-[0.99]"
      >
        <Plus className="h-4 w-4" strokeWidth={2.5} />
        <span>Create new</span>
      </button>

      {/* Quick Action Horizontal Pills */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => createNewTtsProject(false)}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/[0.09] bg-[#13151C] px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/25 hover:bg-[#191B24] active:scale-95"
        >
          <Mic2 className="h-3.5 w-3.5 text-zinc-300" />
          <span>Text To Speech</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('video-dub')}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/[0.09] bg-[#13151C] px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/25 hover:bg-[#191B24] active:scale-95"
        >
          <Film className="h-3.5 w-3.5 text-zinc-300" />
          <span>Video Dubbing</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scene-dub')}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/[0.09] bg-[#13151C] px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/25 hover:bg-[#191B24] active:scale-95"
        >
          <Clapperboard className="h-3.5 w-3.5 text-zinc-300" />
          <span>Scene Dub</span>
        </button>

        <button
          type="button"
          onClick={() => setIsVoicesOpen(true)}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/[0.09] bg-[#13151C] px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/25 hover:bg-[#191B24] active:scale-95"
        >
          <Volume2 className="h-3.5 w-3.5 text-zinc-300" />
          <span>Voices</span>
        </button>
      </div>

      {/* OmniVoice v4 Feature Spotlight Banner (Matches Screenshot 3's V4 Banner) */}
      <div
        onClick={() => createNewTtsProject(false)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            createNewTtsProject(false);
          }
        }}
        className="flex cursor-pointer items-center gap-4 overflow-hidden rounded-3xl border border-white/[0.09] bg-[#12141B] p-3 transition-colors hover:border-white/20 sm:p-4"
      >
        <div
          className="flex h-20 w-24 shrink-0 items-center justify-center rounded-2xl sm:h-24 sm:w-28"
          style={{
            background:
              'linear-gradient(135deg, #EA580C 0%, #BE123C 52%, #064E3B 100%)',
          }}
        >
          <span className="rounded-full border-2 border-white/90 px-3.5 py-1 text-lg font-extrabold tracking-tight text-white shadow-sm">
            V4
          </span>
        </div>
        <div className="min-w-0 flex-1 pr-2">
          <p className="text-xs font-medium text-zinc-400">
            Introducing OmniVoice v4
          </p>
          <p className="mt-0.5 text-sm font-bold leading-snug text-zinc-100 sm:text-base">
            Our fastest zero-shot Hindi voice cloning &amp; video dubbing model.
          </p>
        </div>
      </div>

      {/* Recent Projects Grid (Matches Screenshot 3 Colorful Cards) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-200">
            Recent projects
          </h2>
          <button
            type="button"
            onClick={() => createNewTtsProject(false)}
            className="text-xs font-semibold text-zinc-400 hover:text-zinc-100"
          >
            + New script
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {projects.map((proj) => {
            const isCardPlaying = playingCardId === proj.id;
            const isLightCard = proj.cardColor.includes('text-zinc-950');
            const firstVoice = proj.blocks[0]?.voice;

            return (
              <motion.div
                key={proj.id}
                layout
                whileHover={{ y: -2 }}
                onClick={() => setActiveProjectId(proj.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveProjectId(proj.id);
                  }
                }}
                className={`group relative flex h-44 cursor-pointer flex-col justify-between rounded-3xl p-4 shadow-lg transition-all sm:h-48 ${proj.cardColor}`}
              >
                {/* Top Row: Play Preview Button + Delete Button */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => toggleProjectCardPreview(e, proj)}
                    aria-label={isCardPlaying ? 'Pause preview' : 'Play preview'}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-90 ${
                      isLightCard
                        ? 'bg-black/15 text-zinc-950 hover:bg-black/25'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {isCardPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    )}
                  </button>

                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setProjects((prev) => prev.filter((p) => p.id !== proj.id));
                      }}
                      aria-label="Delete project"
                      className={`flex h-8 w-8 items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100 ${
                        isLightCard ? 'text-zinc-900' : 'text-white/80'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Bottom Row: Hindi/English Script Headline + Speaker Subtitle */}
                <div>
                  <p
                    className={`line-clamp-2 text-sm font-bold leading-snug ${
                      isLightCard ? 'text-zinc-950' : 'text-white'
                    }`}
                  >
                    {proj.title}
                  </p>
                  <p
                    className={`mt-1 truncate text-xs ${
                      isLightCard ? 'text-zinc-800/80' : 'text-white/70'
                    }`}
                  >
                    {firstVoice ? `${firstVoice.name} · ` : ''}
                    {proj.blocks[0]?.text}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Animated "+ Create New Project" Picker Modal */}
      <AnimatePresence>
        {isNewProjectModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setIsNewProjectModalOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl border border-white/[0.1] bg-[#0F1117] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            >
              <h2 className="text-lg font-bold text-zinc-100">
                Create new project
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Choose what you want to create in OmniVoice Studio
              </p>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => createNewTtsProject(false)}
                  className="flex w-full items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#151821] p-3.5 text-left transition-all hover:border-white/25 hover:bg-[#1A1E29] active:scale-[0.99]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-950">
                    <Mic2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-zinc-100">
                      Text to Speech &amp; Voice Clone
                    </p>
                    <p className="text-xs text-zinc-400">
                      Write narration with Trending Instagram/YouTube voices
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsNewProjectModalOpen(false);
                    setActiveTab('video-dub');
                  }}
                  className="flex w-full items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#151821] p-3.5 text-left transition-all hover:border-white/25 hover:bg-[#1A1E29] active:scale-[0.99]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    <Film className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-zinc-100">
                      Video Dubbing (Hindi Dub)
                    </p>
                    <p className="text-xs text-zinc-400">
                      Upload video, clone original speaker &amp; dub into Hindi
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => createNewTtsProject(true)}
                  className="flex w-full items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#151821] p-3.5 text-left transition-all hover:border-white/25 hover:bg-[#1A1E29] active:scale-[0.99]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <Clapperboard className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-zinc-100">
                      Multi-Character Scene Dub
                    </p>
                    <p className="text-xs text-zinc-400">
                      Multi-speaker story &amp; podcast conversation builder
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Voices Sheet Modal */}
      <VoicesSheetModal
        isOpen={isVoicesOpen}
        onClose={() => setIsVoicesOpen(false)}
        currentChoice={{
          source: 'trending',
          id: TRENDING_VOICES[0].id,
          name: TRENDING_VOICES[0].name,
          subtitle: TRENDING_VOICES[0].role,
        }}
        recentVoiceIds={recentVoiceIds}
        onSelectVoice={(choice) => {
          const newProj: StudioProject = {
            id: `proj-${Date.now()}`,
            title: `${choice.name} — क्या होगा अगर कल सुबह उठते ही...`,
            cardColor: CARD_PALETTES[projects.length % CARD_PALETTES.length],
            updatedAt: Date.now(),
            blocks: [
              {
                id: `blk-${Date.now()}`,
                voice: choice,
                text: SAMPLE_SCRIPTS[0],
              },
            ],
          };
          setProjects((prev) => [newProj, ...prev]);
          setActiveProjectId(newProj.id);
        }}
      />
    </div>
  );
}
