import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  PlugZap,
  RefreshCw,
  Terminal,
  Unplug,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { normalizeBaseUrl } from '../services/omniApi';

export function ServerConfigDrawer() {
  const {
    isServerConfigOpen,
    setIsServerConfigOpen,
    setIsSetupGuideOpen,
    apiConfig,
    serverHealth,
    modelProgress,
    isCheckingHealth,
    saveAndConnect,
    disconnectServer,
  } = useStudio();

  const [urlInput, setUrlInput] = useState(apiConfig.baseUrl);
  const [keyInput, setKeyInput] = useState(apiConfig.apiKey);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setUrlInput(apiConfig.baseUrl);
    setKeyInput(apiConfig.apiKey);
  }, [apiConfig.baseUrl, apiConfig.apiKey, isServerConfigOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeBaseUrl(urlInput);
    setUrlInput(cleaned);
    await saveAndConnect({ baseUrl: cleaned, apiKey: keyInput.trim() });
  };

  const statusMeta = (() => {
    switch (serverHealth.status) {
      case 'ready':
        return { label: 'LIVE GPU', dot: 'bg-emerald-400', text: 'text-emerald-300', pulse: true };
      case 'loading':
        return { label: 'LOADING MODEL', dot: 'bg-amber-400', text: 'text-amber-300', pulse: true };
      case 'checking':
        return { label: 'CONNECTING', dot: 'bg-cyan-400', text: 'text-cyan-300', pulse: true };
      default:
        return { label: 'OFFLINE', dot: 'bg-zinc-500', text: 'text-zinc-400', pulse: false };
    }
  })();

  return (
    <AnimatePresence>
      {isServerConfigOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => setIsServerConfigOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Server Configuration"
            className="flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0D0E14] shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-zinc-100">Server Config</h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Connect your Colab or Kaggle GPU FastAPI backend
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsServerConfigOpen(false)}
                aria-label="Close server config"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Live GPU Telemetry Card */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#13141D] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                    <Cpu className="h-4 w-4 text-indigo-400" />
                    <span>GPU Server Status</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      {statusMeta.pulse && (
                        <span
                          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${statusMeta.dot}`}
                        />
                      )}
                      <span
                        className={`relative inline-flex h-2 w-2 rounded-full ${statusMeta.dot}`}
                      />
                    </span>
                    <span className={`font-mono text-[11px] font-semibold ${statusMeta.text}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </div>

                <dl className="mt-3.5 divide-y divide-white/[0.06] text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-zinc-500">Engine Model</dt>
                    <dd className="font-mono text-zinc-200">{serverHealth.model}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-zinc-500">VRAM Usage</dt>
                    <dd className="font-mono font-semibold tabular-nums text-zinc-100">
                      {serverHealth.vramUsed}
                    </dd>
                  </div>
                </dl>

                {serverHealth.status === 'loading' && (
                  <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate pr-2 text-amber-200">
                        {modelProgress?.message || 'Downloading weights...'}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-amber-300">
                        {Math.round(modelProgress?.progress ?? 0)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-500"
                        style={{ width: `${Math.max(5, modelProgress?.progress ?? 10)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Endpoint + Bearer Key Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="drawer-endpoint" className="block text-xs font-medium text-zinc-300">
                    Endpoint URL
                  </label>
                  <div className="relative mt-1.5">
                    <Link2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="drawer-endpoint"
                      type="url"
                      required
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://xxxx.trycloudflare.com"
                      className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#090A0F] pr-3.5 pl-10 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="drawer-apikey" className="block text-xs font-medium text-zinc-300">
                    API Key (Bearer)
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="drawer-apikey"
                      type={showKey ? 'text' : 'password'}
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      placeholder="omni_sk_••••••••••••••••"
                      autoComplete="off"
                      className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#090A0F] pr-11 pl-10 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={isCheckingHealth}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:brightness-110 active:scale-95 disabled:opacity-60"
                  >
                    {isCheckingHealth ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Connecting...</span>
                      </>
                    ) : (
                      <>
                        <PlugZap className="h-4 w-4" />
                        <span>Save & Connect</span>
                      </>
                    )}
                  </button>

                  {apiConfig.baseUrl && (
                    <button
                      type="button"
                      onClick={() => saveAndConnect(apiConfig)}
                      disabled={isCheckingHealth}
                      aria-label="Re-check server health"
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-white/[0.1] bg-[#14151E] text-zinc-300 hover:text-white active:scale-95"
                    >
                      <RefreshCw className={`h-4 w-4 ${isCheckingHealth ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                </div>

                {apiConfig.baseUrl && (
                  <button
                    type="button"
                    onClick={disconnectServer}
                    className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.07] bg-transparent text-xs font-medium text-zinc-400 transition-colors hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <Unplug className="h-3.5 w-3.5" />
                    <span>Clear Saved Credentials</span>
                  </button>
                )}
              </form>

              {/* Setup Guide Shortcut */}
              <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.06] p-4">
                <p className="text-xs font-semibold text-zinc-100">
                  Need a free cloud GPU server?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Launch OmniVoice on Google Colab (T4 GPU) or Kaggle (30 hrs/week free GPU) with a single command.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsServerConfigOpen(false);
                    setIsSetupGuideOpen(true);
                  }}
                  className="mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 text-xs font-semibold text-indigo-200 transition-all hover:bg-indigo-500/25 active:scale-95"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Open Colab & Kaggle Setup Guide</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
