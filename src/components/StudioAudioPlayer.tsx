import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FolderDown, Pause, Play, Volume2 } from 'lucide-react';
import type { GeneratedMediaItem, ToastVariant } from '../types';
import { saveMediaToFolder, triggerFileDownload } from '../services/omniApi';

interface StudioAudioPlayerProps {
  track: GeneratedMediaItem;
  autoPlayOnLoad?: boolean;
  onNotify?: (variant: ToastVariant, title: string, description?: string) => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;
const BAR_COUNT = 28;

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function generateFallbackBars(seedText: string, count: number): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    const x = Math.sin(i * 0.44 + (hash % 19)) * 0.5 + 0.5;
    const y = Math.cos(i * 0.88 + ((hash >> 3) % 13)) * 0.5 + 0.5;
    const env = Math.sin(((i + 0.5) / count) * Math.PI);
    const val = 0.2 + (x * 0.48 + y * 0.32) * (0.45 + env * 0.55);
    bars.push(Math.max(0.18, Math.min(1, val)));
  }
  return bars;
}

export function StudioAudioPlayer({
  track,
  autoPlayOnLoad = false,
  onNotify,
}: StudioAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [isSavingFolder, setIsSavingFolder] = useState(false);
  const [decodedBars, setDecodedBars] = useState<number[] | null>(null);

  const fallbackBars = useMemo(
    () => generateFallbackBars(track.id + track.filename, BAR_COUNT),
    [track.id, track.filename]
  );

  const bars = decodedBars || fallbackBars;
  const playbackRate = SPEED_OPTIONS[speedIndex];

  useEffect(() => {
    let cancelled = false;
    setDecodedBars(null);

    async function extractPeaks() {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        const arrayBuf = await track.blob.arrayBuffer();
        if (cancelled) return;

        const ctx = new AudioCtx();
        try {
          const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
          if (cancelled) return;

          const channelData = audioBuffer.getChannelData(0);
          const blockSize = Math.max(1, Math.floor(channelData.length / BAR_COUNT));
          const rawPeaks: number[] = [];

          for (let i = 0; i < BAR_COUNT; i++) {
            const start = i * blockSize;
            let sum = 0;
            const end = Math.min(channelData.length, start + blockSize);
            for (let j = start; j < end; j++) {
              sum += Math.abs(channelData[j]);
            }
            rawPeaks.push(sum / Math.max(1, end - start));
          }

          const maxPeak = Math.max(...rawPeaks, 0.001);
          const normalized = rawPeaks.map((p) =>
            Math.max(0.18, Math.min(1, Math.pow(p / maxPeak, 0.72)))
          );
          if (!cancelled) setDecodedBars(normalized);
        } finally {
          ctx.close().catch(() => {});
        }
      } catch {
        // Keep deterministic bars
      }
    }

    extractPeaks();
    return () => {
      cancelled = true;
    };
  }, [track.blob, track.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = SPEED_OPTIONS[speedIndex];

    if (autoPlayOnLoad) {
      audio.play().catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.url]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        onNotify?.('error', 'Playback blocked', 'Tap Play again to start audio.');
      }
    } else {
      audio.pause();
    }
  };

  const handleSeek = (targetSeconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(duration) || duration <= 0) return;
    const clamped = Math.max(0, Math.min(duration, targetSeconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const handleDownload = () => {
    const safeName = track.filename.endsWith('.wav')
      ? track.filename
      : `${track.filename}.wav`;
    triggerFileDownload(track.blob, safeName);
    onNotify?.('success', 'WAV downloaded', `Saved ${safeName}`);
  };

  const handleSaveToFolder = async () => {
    if (isSavingFolder) return;
    setIsSavingFolder(true);
    try {
      const result = await saveMediaToFolder(track.blob, track.filename, 'audio');
      if (result === 'saved-picker') {
        onNotify?.('success', 'Saved to folder', `${track.filename} saved.`);
      } else if (result === 'downloaded-fallback') {
        onNotify?.('info', 'Downloaded WAV', 'Folder picker unavailable; downloaded directly.');
      }
    } catch {
      onNotify?.('error', 'Save failed', 'Could not write audio file.');
    } finally {
      setIsSavingFolder(false);
    }
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="rounded-2xl border border-white/[0.09] bg-[#101119]/90 p-4 backdrop-blur-xl sm:p-5">
      <audio
        ref={audioRef}
        src={track.url}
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

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-zinc-100">
            {track.title}
          </h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
            <span className="truncate">{track.subtitle}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="font-mono tabular-nums">{track.generationSeconds.toFixed(1)}s render</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="font-mono">WAV</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono text-xs tabular-nums text-zinc-300">
            {formatClock(currentTime)} <span className="text-zinc-600">/</span>{' '}
            {formatClock(duration)}
          </span>
          <button
            type="button"
            onClick={() => setSpeedIndex((prev) => (prev + 1) % SPEED_OPTIONS.length)}
            className="flex h-8 min-w-[48px] items-center justify-center rounded-lg border border-white/[0.1] bg-[#171824] px-2 font-mono text-xs font-medium text-zinc-200 transition-all hover:border-indigo-400/50 active:scale-95 whitespace-nowrap"
          >
            {playbackRate}x
          </button>
        </div>
      </div>

      {/* Play/Pause + 28-Bar Frequency Equalizer Visualizer + Seek Bar */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30 transition-transform hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <div
            role="presentation"
            onClick={(e) => {
              if (!duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              handleSeek(ratio * duration);
            }}
            className="flex h-12 cursor-pointer items-center gap-[3px] sm:gap-1"
            title="Click waveform to seek"
          >
            {bars.map((heightRatio, idx) => {
              const barProgress = (idx + 0.5) / bars.length;
              const isPlayed = barProgress <= progressRatio;
              return (
                <div
                  key={idx}
                  className="flex h-full flex-1 items-center justify-center"
                >
                  <div
                    className={`w-full rounded-full transition-colors duration-150 ${
                      isPlayed
                        ? 'bg-gradient-to-t from-indigo-500 via-violet-400 to-cyan-300'
                        : 'bg-white/[0.13] hover:bg-white/[0.24]'
                    } ${isPlaying ? 'animate-eq-bar' : ''}`}
                    style={{
                      height: `${Math.round(heightRatio * 100)}%`,
                      animationDelay: isPlaying ? `${(idx % 7) * 90}ms` : undefined,
                      animationDuration: isPlaying ? `${600 + (idx % 5) * 110}ms` : undefined,
                    }}
                  />
                </div>
              );
            })}
          </div>

          <input
            type="range"
            aria-label="Seek audio position"
            min={0}
            max={duration > 0 ? duration : 1}
            step={0.01}
            value={currentTime}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="studio-seek w-full"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3.5">
        <div className="hidden items-center gap-1.5 text-xs text-zinc-500 sm:flex">
          <Volume2 className="h-3.5 w-3.5" />
          <span className="truncate max-w-[260px] font-mono">{track.filename}</span>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={handleDownload}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#161722] px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-all hover:border-indigo-400/40 hover:bg-[#1C1D2B] active:scale-95 whitespace-nowrap sm:flex-initial"
          >
            <Download className="h-3.5 w-3.5 text-indigo-400" />
            <span>Download (.WAV)</span>
          </button>

          <button
            type="button"
            onClick={handleSaveToFolder}
            disabled={isSavingFolder}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#161722] px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-all hover:border-cyan-400/40 hover:bg-cyan-500/10 active:scale-95 disabled:opacity-50 whitespace-nowrap sm:flex-initial"
          >
            <FolderDown className="h-3.5 w-3.5 text-cyan-400" />
            <span>{isSavingFolder ? 'Saving...' : 'Save to Folder'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
