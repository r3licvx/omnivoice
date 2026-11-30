import {
  AudioWaveform,
  Clapperboard,
  Film,
  Library,
  Mic2,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { NavTab } from '../types';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof Mic2;
}> = [
  { id: 'studio', label: 'Studio', mobileLabel: 'Studio', icon: Mic2 },
  { id: 'video-dub', label: 'Video Dub', mobileLabel: 'Video Dub', icon: Film },
  { id: 'scene-dub', label: 'Scene Dub', mobileLabel: 'Scene Dub', icon: Clapperboard },
  { id: 'vault', label: 'Voice Vault', mobileLabel: 'Vault', icon: Library },
];

export function TopHeader() {
  const {
    serverHealth,
    setIsServerConfigOpen,
    setIsSetupGuideOpen,
  } = useStudio();

  const statusMeta = (() => {
    switch (serverHealth.status) {
      case 'ready':
        return {
          label: 'LIVE GPU',
          dot: 'bg-emerald-400',
          pulse: true,
          pill: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
        };
      case 'loading':
        return {
          label: 'LOADING',
          dot: 'bg-amber-400',
          pulse: true,
          pill: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
        };
      case 'checking':
        return {
          label: 'CONNECTING',
          dot: 'bg-cyan-400',
          pulse: true,
          pill: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
        };
      default:
        return {
          label: 'OFFLINE',
          dot: 'bg-zinc-500',
          pulse: false,
          pill: 'border-white/[0.09] bg-white/[0.03] text-zinc-400',
        };
    }
  })();

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#07080C]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1220px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        {/* Brand Mark */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
            <AudioWaveform className="h-4 w-4" />
          </div>
          <span className="truncate text-[15px] font-bold tracking-tight text-zinc-100 sm:text-base whitespace-nowrap">
            OmniVoice Studio
          </span>
        </div>

        {/* Right Controls: Live Status Pill + Run Server + Server Config */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsServerConfigOpen(true)}
            title="View GPU server status"
            className={`flex min-h-[34px] items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide transition-all hover:brightness-110 active:scale-95 whitespace-nowrap ${statusMeta.pill}`}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              {statusMeta.pulse && (
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-65 ${statusMeta.dot}`}
                />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${statusMeta.dot}`}
              />
            </span>
            <span>{statusMeta.label}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSetupGuideOpen(true)}
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/12 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition-all hover:border-indigo-400/50 hover:bg-indigo-500/20 hover:text-white active:scale-95 whitespace-nowrap"
          >
            <Terminal className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
            <span className="hidden sm:inline">Run Server</span>
            <span className="sm:hidden">Run</span>
          </button>

          <button
            type="button"
            onClick={() => setIsServerConfigOpen(true)}
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#12131B] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-all hover:border-white/[0.2] hover:text-white active:scale-95 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span className="hidden sm:inline">Server Config</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function DesktopSectionPillBar() {
  const { activeTab, setActiveTab, voices, activeJobs } = useStudio();

  return (
    <div className="hidden md:flex justify-center pt-5 pb-2 px-4">
      <nav
        aria-label="Workspace sections"
        className="inline-flex items-center gap-1 rounded-full border border-white/[0.09] bg-[#0F1017]/90 p-1.5 shadow-xl shadow-black/40 backdrop-blur-xl"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const hasActiveJob = activeJobs.some(
            (j) =>
              (item.id === 'studio' && j.kind === 'tts') ||
              (item.id === 'video-dub' && j.kind === 'video-dub') ||
              (item.id === 'scene-dub' && j.kind === 'scene-dub')
          );

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex min-h-[40px] items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                  : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
              {item.id === 'vault' && voices.length > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-indigo-100' : 'text-zinc-500'
                  }`}
                >
                  {voices.length}
                </span>
              )}
              {hasActiveJob && (
                <span className="h-2 w-2 rounded-full bg-cyan-300 animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function MobileBottomNav() {
  const { activeTab, setActiveTab, activeJobs } = useStudio();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#090A10]/95 backdrop-blur-xl pb-safe md:hidden"
    >
      <div className="grid h-[60px] grid-cols-4 items-center px-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const hasActiveJob = activeJobs.some(
            (j) =>
              (item.id === 'studio' && j.kind === 'tts') ||
              (item.id === 'video-dub' && j.kind === 'video-dub') ||
              (item.id === 'scene-dub' && j.kind === 'scene-dub')
          );

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isActive ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <div className="relative">
                <Icon className="h-[20px] w-[20px]" strokeWidth={isActive ? 2.25 : 1.75} />
                {hasActiveJob && (
                  <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                )}
              </div>
              <span className="text-[10px] font-semibold leading-none tracking-tight whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function StudioFooter() {
  const { setIsSetupGuideOpen } = useStudio();

  return (
    <footer className="mt-10 border-t border-white/[0.07] py-6 text-center text-xs text-zinc-500">
      <div className="mx-auto flex max-w-[1220px] flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 sm:text-left">
        <p className="leading-relaxed">
          AI Voice Engine powered by{' '}
          <a
            href="https://github.com/k2-fsa/OmniVoice"
            target="_blank"
            rel="noreferrer"
            className="text-zinc-300 transition-colors hover:text-white"
          >
            k2-fsa/OmniVoice
          </a>{' '}
          &amp;{' '}
          <a
            href="https://github.com/debpalash/VoiceStudio"
            target="_blank"
            rel="noreferrer"
            className="text-zinc-300 transition-colors hover:text-white"
          >
            VoiceStudio (github.com/debpalash)
          </a>{' '}
          <span aria-hidden="true" className="mx-1 text-zinc-600">·</span>
          Studio UI &amp; Architecture by{' '}
          <a
            href="https://github.com/UmangSattawan"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-indigo-300 transition-colors hover:text-indigo-200"
          >
            github.com/UmangSattawan
          </a>
        </p>

        <button
          type="button"
          onClick={() => setIsSetupGuideOpen(true)}
          className="font-medium text-zinc-400 transition-colors hover:text-cyan-300 whitespace-nowrap shrink-0"
        >
          Colab &amp; Kaggle Setup Guide
        </button>
      </div>
    </footer>
  );
}
