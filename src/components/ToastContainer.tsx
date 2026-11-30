import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES = {
  error: {
    icon: AlertCircle,
    iconColor: 'text-rose-400',
    border: 'border-rose-500/25',
    bg: 'bg-[#161216]/95',
  },
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-400',
    border: 'border-emerald-500/25',
    bg: 'bg-[#111716]/95',
  },
  warning: {
    icon: TriangleAlert,
    iconColor: 'text-amber-400',
    border: 'border-amber-500/25',
    bg: 'bg-[#171511]/95',
  },
  info: {
    icon: Info,
    iconColor: 'text-indigo-400',
    border: 'border-indigo-500/25',
    bg: 'bg-[#12131A]/95',
  },
} as const;

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed top-16 right-4 left-4 z-50 flex flex-col gap-2.5 md:top-auto md:right-6 md:bottom-6 md:left-auto md:w-[380px]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          const Icon = style.icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl shadow-black/50 backdrop-blur-md ${style.bg} ${style.border}`}
              role="status"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug text-zinc-100">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
