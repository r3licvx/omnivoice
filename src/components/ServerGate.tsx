import { useState } from 'react';
import {
  AudioWaveform,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  PlugZap,
  Terminal,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { normalizeBaseUrl } from '../services/omniApi';

interface ServerGateProps {
  onBypassToPreview: () => void;
}

export function ServerGate({ onBypassToPreview }: ServerGateProps) {
  const {
    apiConfig,
    serverHealth,
    modelProgress,
    isCheckingHealth,
    saveAndConnect,
    setIsSetupGuideOpen,
  } = useStudio();

  const [urlInput, setUrlInput] = useState(apiConfig.baseUrl);
  const [keyInput, setKeyInput] = useState(apiConfig.apiKey);
  const [showKey, setShowKey] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeBaseUrl(urlInput);
    setUrlInput(cleaned);
    await saveAndConnect({ baseUrl: cleaned, apiKey: keyInput.trim() });
  };

  return (
    <div className="relative z-20 flex h-dvh w-screen items-center justify-center overflow-hidden px-4 select-none">
      <div className="w-full max-w-[400px] rounded-3xl border border-white/[0.1] bg-[#0F1117]/95 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
        {/* Clean Brand Lockup */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-950 shadow-lg">
            <AudioWaveform className="h-6 w-6" />
          </div>
          <h1 className="mt-3.5 text-lg font-bold tracking-tight text-zinc-100">
            OmniVoice Studio
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Connect your Colab or Kaggle GPU server to start
          </p>
        </div>

        {/* Minimal Connection Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Endpoint URL (https://...trycloudflare.com)"
              aria-label="Endpoint URL"
              className="h-11 w-full rounded-2xl border border-white/[0.1] bg-[#090A0E] pr-3.5 pl-10 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
            />
          </div>

          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type={showKey ? 'text' : 'password'}
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="API Key (omni_sk_...)"
              aria-label="API Key"
              autoComplete="off"
              className="h-11 w-full rounded-2xl border border-white/[0.1] bg-[#090A0E] pr-10 pl-10 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/30 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
              className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Model Loading Progress when server is downloading weights */}
          {serverHealth.status === 'loading' && (
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate pr-2 text-amber-200">
                  {modelProgress?.message || 'Loading OmniVoice on GPU...'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-amber-300">
                  {Math.round(modelProgress?.progress ?? 15)}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${Math.max(8, modelProgress?.progress ?? 15)}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isCheckingHealth}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-zinc-100 text-xs font-bold text-zinc-950 shadow-lg transition-all hover:bg-white active:scale-[0.99] disabled:opacity-60"
          >
            {isCheckingHealth ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <PlugZap className="h-4 w-4" />
                <span>Connect Server</span>
              </>
            )}
          </button>
        </form>

        {/* Secondary Actions: 1-Click Colab/Kaggle Guide & Preview Workspace */}
        <div className="mt-4 flex flex-col gap-2 border-t border-white/[0.07] pt-4">
          <button
            type="button"
            onClick={() => setIsSetupGuideOpen(true)}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#151821] text-xs font-semibold text-zinc-200 transition-colors hover:border-white/25 hover:text-white active:scale-[0.99]"
          >
            <Terminal className="h-3.5 w-3.5 text-zinc-400" />
            <span>Get Free Server (Colab / Kaggle)</span>
          </button>

          <button
            type="button"
            onClick={onBypassToPreview}
            className="h-8 w-full text-center text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-300"
          >
            Preview Studio UI
          </button>
        </div>
      </div>
    </div>
  );
}
