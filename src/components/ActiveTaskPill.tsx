import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { NavTab } from '../types';

function tabForJobKind(kind: 'tts' | 'video-dub' | 'scene-dub'): NavTab {
  if (kind === 'video-dub') return 'video-dub';
  if (kind === 'scene-dub') return 'scene-dub';
  return 'studio';
}

export function ActiveTaskPill() {
  const { activeJobs, setActiveTab, dismissFailedJob } = useStudio();

  if (activeJobs.length === 0) return null;

  const primary = activeJobs[0];
  const extraCount = activeJobs.length - 1;
  const isFailed = primary.status === 'failed';

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[74px] z-40 flex justify-center md:inset-x-auto md:right-6 md:bottom-6 md:justify-end">
      <AnimatePresence mode="wait">
        <motion.div
          key={primary.id}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl shadow-black/60 backdrop-blur-xl ${
            isFailed
              ? 'border-rose-500/35 bg-[#171115]/95'
              : 'border-indigo-500/35 bg-[#10121C]/95'
          }`}
        >
          <div className="flex items-center gap-3 px-4 py-3">
            {isFailed ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
            )}

            <button
              type="button"
              onClick={() => setActiveTab(tabForJobKind(primary.kind))}
              className="min-w-0 flex-1 text-left focus-visible:outline-none"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-zinc-100">
                  {primary.title}
                  {extraCount > 0 && (
                    <span className="ml-1.5 font-mono text-[11px] text-indigo-300">
                      +{extraCount} more
                    </span>
                  )}
                </p>
                {!isFailed && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-cyan-300 shrink-0">
                    {Math.round(primary.progress)}%
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                {primary.stepMessage}
              </p>
            </button>

            {isFailed && (
              <button
                type="button"
                onClick={() => dismissFailedJob(primary.id)}
                aria-label="Dismiss failed job"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!isFailed && (
            <div className="h-1 w-full bg-white/[0.06]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${Math.max(6, primary.progress)}%` }}
              />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
