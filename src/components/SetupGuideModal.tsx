import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Cpu, ExternalLink, Terminal, X } from 'lucide-react';

interface SetupGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenServerConfig?: () => void;
}

const ONE_CLICK_CMD =
  '!curl -sL https://raw.githubusercontent.com/UmangSattawan/OmniVoice-Studio/main/server.py -o server.py && python3 server.py';

type PlatformTab = 'colab' | 'kaggle';

export function SetupGuideModal({
  isOpen,
  onClose,
  onOpenServerConfig,
}: SetupGuideModalProps) {
  const [platform, setPlatform] = useState<PlatformTab>('colab');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ONE_CLICK_CMD);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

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
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="setup-guide-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#0F1016] p-5 shadow-2xl sm:rounded-2xl sm:p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-indigo-300">
                  <Terminal className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="setup-guide-title"
                    className="text-base font-bold tracking-tight text-zinc-100 sm:text-lg"
                  >
                    Server Setup Guide (Colab & Kaggle)
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Launch your free cloud GPU OmniVoice backend in under 60 seconds.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close setup guide"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Platform Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Cloud GPU platform"
              className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#090A0F] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={platform === 'colab'}
                onClick={() => setPlatform('colab')}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                  platform === 'colab'
                    ? 'bg-gradient-to-r from-indigo-500/25 to-violet-500/25 text-white border border-indigo-500/35'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Cpu className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="truncate">Google Colab (Free T4 GPU)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={platform === 'kaggle'}
                onClick={() => setPlatform('kaggle')}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                  platform === 'kaggle'
                    ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/25 text-white border border-cyan-500/35'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Cpu className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">Kaggle (30 Hrs/Week Free GPU)</span>
              </button>
            </div>

            {/* Steps Body */}
            <div className="mt-5 space-y-3.5">
              {platform === 'colab' ? (
                <>
                  <div className="rounded-xl border border-white/[0.07] bg-[#14151E] p-4">
                    <p className="text-xs font-semibold text-indigo-300">
                      01. Enable Free T4 GPU Runtime
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                      Open Google Colab and set{' '}
                      <span className="font-mono text-xs text-zinc-100">
                        Runtime -&gt; Change runtime type -&gt; T4 GPU
                      </span>
                      .
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-[#14151E] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-indigo-300">
                        02. Paste & Run One-Click Server Command
                      </p>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                          copied
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/[0.1] bg-[#0B0C12] text-zinc-200 hover:border-indigo-500/40 hover:text-white'
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Command</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/[0.06] bg-[#08090D] p-3 font-mono text-xs leading-relaxed text-cyan-300">
                      <code>{ONE_CLICK_CMD}</code>
                    </pre>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-[#14151E] p-4">
                    <p className="text-xs font-semibold text-indigo-300">
                      03. Connect to OmniVoice Studio
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                      Copy the generated{' '}
                      <span className="font-mono text-xs text-zinc-100">Endpoint URL</span> and{' '}
                      <span className="font-mono text-xs text-zinc-100">API Key</span> from the Colab output and paste them into OmniVoice Studio.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-xl border border-white/[0.07] bg-[#14151E] p-4">
                    <p className="text-xs font-semibold text-cyan-300">
                      01. Enable Internet & GPU T4 x2 Accelerator
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                      Create a New Notebook on Kaggle, open right sidebar Settings, turn{' '}
                      <strong className="font-semibold text-zinc-100">Internet ON</strong>, and select{' '}
                      <strong className="font-semibold text-zinc-100">GPU T4 x2</strong> Accelerator.
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-[#14151E] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-cyan-300">
                        02. Paste & Run One-Click Server Command
                      </p>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                          copied
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/[0.1] bg-[#0B0C12] text-zinc-200 hover:border-cyan-500/40 hover:text-white'
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Command</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/[0.06] bg-[#08090D] p-3 font-mono text-xs leading-relaxed text-cyan-300">
                      <code>{ONE_CLICK_CMD}</code>
                    </pre>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-[#14151E] p-4">
                    <p className="text-xs font-semibold text-cyan-300">
                      03. Connect to OmniVoice Studio
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                      Paste the printed{' '}
                      <span className="font-mono text-xs text-zinc-100">Endpoint URL</span> and{' '}
                      <span className="font-mono text-xs text-zinc-100">API Key</span> into the Server Config connection panel.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Action & Attribution Footer */}
            <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-zinc-400">
                Powered by{' '}
                <a
                  href="https://github.com/k2-fsa/OmniVoice"
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-200 underline decoration-white/20 underline-offset-2 hover:text-white"
                >
                  k2-fsa/OmniVoice
                </a>{' '}
                &amp;{' '}
                <a
                  href="https://github.com/debpalash/VoiceStudio"
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-200 underline decoration-white/20 underline-offset-2 hover:text-white"
                >
                  VoiceStudio (github.com/debpalash)
                </a>{' '}
                · Built by{' '}
                <a
                  href="https://github.com/UmangSattawan"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-indigo-300 underline decoration-indigo-400/30 underline-offset-2 hover:text-indigo-200"
                >
                  github.com/UmangSattawan
                </a>
              </p>

              {onOpenServerConfig && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenServerConfig();
                  }}
                  className="flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 hover:brightness-110 active:scale-95 whitespace-nowrap"
                >
                  <span>Open Server Config</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
