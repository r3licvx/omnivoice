import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clapperboard,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { DubbingLine } from '../types';
import type { DubbingApiLine } from '../services/omniApi';
import { StudioAudioPlayer } from './StudioAudioPlayer';
import { TactileStepper } from './SpeedStepper';

const CUSTOM_DESIGN_VALUE = '__custom_design__';

function createEmptyLine(defaultVoiceId?: string): DubbingLine {
  return {
    id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    voiceMode: defaultVoiceId ? 'saved' : 'design',
    voiceId: defaultVoiceId || '',
    instruct: defaultVoiceId ? '' : 'male, deep cinematic, calm',
    text: '',
    // Locked strictly to 1.0x default per specification
    speed: 1.0,
    pauseAfter: 0.35,
  };
}

export function DubbingTab() {
  const {
    apiConfig,
    voices,
    activeJobs,
    latestByKind,
    startSceneDubJob,
    setIsServerConfigOpen,
    notify,
  } = useStudio();

  const [lines, setLines] = useState<DubbingLine[]>(() => [
    {
      id: 'line-init-1',
      voiceMode: voices[0] ? 'saved' : 'design',
      voiceId: voices[0]?.id || '',
      instruct: 'male, calm deep detective, serious cinematic tone',
      text: 'रात के दो बज चुके थे, और स्टेशन के प्लेटफॉर्म पर सिर्फ़ एक ही इंसान खड़ा था।',
      speed: 1.0,
      pauseAfter: 0.4,
    },
    {
      id: 'line-init-2',
      voiceMode: voices[1] ? 'saved' : 'design',
      voiceId: voices[1]?.id || '',
      instruct: 'female, sharp intelligent analyst, clear natural cadence',
      text: 'Arjun, wait! The encrypted drive you are looking for was never on that train.',
      speed: 1.0,
      pauseAfter: 0.35,
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const addLine = () => {
    setLines((prev) => [...prev, createEmptyLine(voices[0]?.id)]);
  };

  const updateLine = (id: string, patch: Partial<DubbingLine>) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, ...patch } : line))
    );
  };

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((l) => l.id !== id)));
  };

  const moveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= lines.length) return;
    setLines((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const loadSampleScene = () => {
    const firstVoice = voices[0];
    const secondVoice = voices[1];
    setLines([
      {
        id: `sample-${Date.now()}-1`,
        voiceMode: firstVoice ? 'saved' : 'design',
        voiceId: firstVoice?.id || '',
        instruct: 'male, deep cinematic narrator, suspenseful slow cadence',
        text: 'रात के दो बज चुके थे, और स्टेशन के प्लेटफॉर्म पर सिर्फ़ एक ही इंसान खड़ा था।',
        speed: 1.0,
        pauseAfter: 0.4,
      },
      {
        id: `sample-${Date.now()}-2`,
        voiceMode: secondVoice ? 'saved' : 'design',
        voiceId: secondVoice?.id || '',
        instruct: 'female, sharp urgent tone, slightly breathless, realistic',
        text: 'Arjun, wait! The encrypted file you are looking for was never on that train.',
        speed: 1.0,
        pauseAfter: 0.35,
      },
      {
        id: `sample-${Date.now()}-3`,
        voiceMode: firstVoice ? 'saved' : 'design',
        voiceId: firstVoice?.id || '',
        instruct: 'male, calm confident hero, low resonant voice',
        text: 'मुझे पहले से पता था। इसीलिए मैंने असली कॉपी पहले ही सुरक्षित कर ली है।',
        speed: 1.0,
        pauseAfter: 0.3,
      },
    ]);
    notify('info', 'Sample scene loaded', '3 multi-character dialogue beats loaded.');
  };

  const handleGenerateScene = async () => {
    if (!apiConfig.baseUrl.trim()) {
      notify(
        'warning',
        'Server not connected',
        'Open Server Config to connect your Colab or Kaggle GPU endpoint.'
      );
      setIsServerConfigOpen(true);
      return;
    }

    const nonEmptyLines = lines.filter((l) => l.text.trim().length > 0);
    if (nonEmptyLines.length === 0) {
      notify(
        'warning',
        'No dialogue written',
        'Add dialogue text to at least one beat before rendering.'
      );
      return;
    }

    const payloadLines: DubbingApiLine[] = [];
    for (let i = 0; i < nonEmptyLines.length; i++) {
      const line = nonEmptyLines[i];
      if (line.voiceMode === 'saved' && voices.some((v) => v.id === line.voiceId)) {
        payloadLines.push({
          voice_id: line.voiceId,
          text: line.text.trim(),
          speed: Number(line.speed.toFixed(2)),
          pause_after: Number(line.pauseAfter.toFixed(2)),
        });
      } else {
        if (!line.instruct.trim()) {
          notify(
            'warning',
            `Beat ${i + 1} needs a voice prompt`,
            'Enter a Voice Design prompt for this character.'
          );
          return;
        }
        payloadLines.push({
          instruct: line.instruct.trim(),
          text: line.text.trim(),
          speed: Number(line.speed.toFixed(2)),
          pause_after: Number(line.pauseAfter.toFixed(2)),
        });
      }
    }

    setIsSubmitting(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(11, 19);
      await startSceneDubJob(payloadLines, {
        title: `Dubbed Scene (${payloadLines.length} beats)`,
        subtitle: `${payloadLines.reduce((acc, l) => acc + l.text.length, 0)} chars merged`,
        filename: `omnivoice-scene-${timestamp}.wav`,
        textPreview: payloadLines.map((l) => l.text).join(' — ').slice(0, 140),
      });
    } catch {
      // Handled by context
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeSceneJob = activeJobs.find(
    (j) => j.kind === 'scene-dub' && j.status !== 'failed'
  );
  const latestSceneTrack = latestByKind['scene-dub'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-[28px]">
            Multi-Character Scene Dub
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Sequence back-to-back character lines with tactile speed &amp; pause steppers — mastered into a single WAV scene.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadSampleScene}
            className="flex min-h-[40px] items-center gap-2 rounded-xl border border-white/[0.09] bg-[#101119]/90 px-3.5 py-2 text-xs font-semibold text-zinc-300 transition-all hover:border-white/[0.18] hover:text-white active:scale-95 whitespace-nowrap shrink-0"
          >
            <Clapperboard className="h-3.5 w-3.5 text-cyan-400" />
            <span>Load Sample Scene</span>
          </button>

          <button
            type="button"
            onClick={addLine}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition-all hover:bg-indigo-500/25 active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Dialogue Line</span>
          </button>
        </div>
      </div>

      {/* Timeline Cards */}
      <div className="space-y-3.5">
        {lines.map((line, index) => {
          const selectValue =
            line.voiceMode === 'saved' && voices.some((v) => v.id === line.voiceId)
              ? line.voiceId
              : CUSTOM_DESIGN_VALUE;

          return (
            <div
              key={line.id}
              className="rounded-2xl border border-white/[0.09] bg-[#101119]/85 p-4 backdrop-blur-xl transition-colors hover:border-white/[0.15] sm:p-5"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-[200px]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] font-mono text-xs font-semibold tabular-nums text-cyan-300">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <select
                    aria-label={`Character for beat ${index + 1}`}
                    value={selectValue}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === CUSTOM_DESIGN_VALUE) {
                        updateLine(line.id, {
                          voiceMode: 'design',
                          voiceId: '',
                          instruct: line.instruct || 'male, natural expressive voice',
                        });
                      } else {
                        updateLine(line.id, {
                          voiceMode: 'saved',
                          voiceId: val,
                        });
                      }
                    }}
                    className="h-10 min-w-[190px] flex-1 rounded-xl border border-white/[0.1] bg-[#090A10] px-3 text-xs font-semibold text-zinc-100 focus:border-indigo-500 focus:outline-none sm:max-w-[280px]"
                  >
                    {voices.length > 0 && (
                      <optgroup label="Saved Voice Vault" className="bg-[#101119] text-zinc-400">
                        {voices.map((v) => (
                          <option key={v.id} value={v.id} className="bg-[#101119] text-zinc-100">
                            {v.name} ({v.tag})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Prompt Synthesis" className="bg-[#101119] text-zinc-400">
                      <option value={CUSTOM_DESIGN_VALUE} className="bg-[#101119] text-indigo-300">
                        Custom Voice Design Prompt
                      </option>
                    </optgroup>
                  </select>
                </div>

                {/* Reorder + Delete */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveLine(index, -1)}
                    disabled={index === 0}
                    aria-label="Move line up"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#090A10] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-100 active:scale-95 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLine(index, 1)}
                    disabled={index === lines.length - 1}
                    aria-label="Move line down"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#090A10] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-100 active:scale-95 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    disabled={lines.length <= 1}
                    aria-label="Delete line"
                    className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#090A10] text-zinc-400 hover:border-rose-500/35 hover:bg-rose-500/10 hover:text-rose-400 active:scale-95 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {selectValue === CUSTOM_DESIGN_VALUE && (
                <div className="mb-3">
                  <input
                    type="text"
                    value={line.instruct}
                    onChange={(e) => updateLine(line.id, { instruct: e.target.value })}
                    placeholder="Voice design instruct (e.g. female, warm calm storyteller)"
                    className="h-10 w-full rounded-xl border border-indigo-500/25 bg-[#090A10] px-3.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <textarea
                rows={2}
                value={line.text}
                onChange={(e) => updateLine(line.id, { text: e.target.value })}
                placeholder={`Enter dialogue for beat ${index + 1} (Hindi or English)...`}
                className="w-full resize-y rounded-xl border border-white/[0.09] bg-[#090A10] p-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
              />

              {/* Zero Accidental Touch Stepper Controls for Speed & Pause */}
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <TactileStepper
                  label="Speed"
                  value={line.speed}
                  min={0.7}
                  max={1.4}
                  step={0.1}
                  unit="x"
                  precision={1}
                  onChange={(val) => updateLine(line.id, { speed: val })}
                />
                <TactileStepper
                  label="Pause After"
                  value={line.pauseAfter}
                  min={0}
                  max={2.0}
                  step={0.15}
                  unit="s"
                  precision={2}
                  onChange={(val) => updateLine(line.id, { pauseAfter: val })}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Master Render Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#101119]/85 p-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <button
          type="button"
          onClick={addLine}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#161722] px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-white/[0.2] hover:text-white active:scale-95 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 text-cyan-400" />
          <span>Add Dialogue Line</span>
        </button>

        <button
          type="button"
          onClick={handleGenerateScene}
          disabled={isSubmitting}
          className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-65 sm:w-auto whitespace-nowrap"
        >
          {isSubmitting || activeSceneJob ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {activeSceneJob
                  ? `${activeSceneJob.stepMessage} (${Math.round(activeSceneJob.progress)}%)`
                  : 'Submitting Scene...'}
              </span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Generate Full Dubbed Scene</span>
            </>
          )}
        </button>
      </div>

      {latestSceneTrack && (
        <StudioAudioPlayer track={latestSceneTrack} onNotify={notify} />
      )}
    </div>
  );
}
