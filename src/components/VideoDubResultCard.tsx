import { useState } from 'react';
import {
  Check,
  Columns2,
  Copy,
  Download,
  Film,
  FolderDown,
  Languages,
} from 'lucide-react';
import type { GeneratedMediaItem, ToastVariant } from '../types';
import { saveMediaToFolder, triggerFileDownload } from '../services/omniApi';
import { StudioAudioPlayer } from './StudioAudioPlayer';

interface VideoDubResultCardProps {
  item: GeneratedMediaItem;
  onNotify?: (variant: ToastVariant, title: string, description?: string) => void;
}

export function VideoDubResultCard({ item, onNotify }: VideoDubResultCardProps) {
  const [viewMode, setViewMode] = useState<'dubbed' | 'original' | 'split'>('dubbed');
  const [copiedField, setCopiedField] = useState<'orig' | 'hindi' | null>(null);
  const [isSavingFolder, setIsSavingFolder] = useState(false);

  const handleCopy = async (text: string, field: 'orig' | 'hindi') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleDownloadVideo = () => {
    const safeName = item.filename.endsWith('.mp4')
      ? item.filename
      : `${item.filename}.mp4`;
    triggerFileDownload(item.blob, safeName);
    onNotify?.('success', 'Dubbed video downloaded', `Saved ${safeName}`);
  };

  const handleSaveToFolder = async () => {
    if (isSavingFolder) return;
    setIsSavingFolder(true);
    try {
      const result = await saveMediaToFolder(item.blob, item.filename, 'video');
      if (result === 'saved-picker') {
        onNotify?.('success', 'Saved to folder', `${item.filename} written to disk.`);
      } else if (result === 'downloaded-fallback') {
        onNotify?.('info', 'Downloaded MP4', 'Folder picker unavailable; downloaded directly.');
      }
    } catch {
      onNotify?.('error', 'Save failed', 'Could not save dubbed video.');
    } finally {
      setIsSavingFolder(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-white/[0.1] bg-[#101119]/90 p-4 backdrop-blur-xl sm:p-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-cyan-400 shrink-0" />
            <h3 className="truncate text-sm font-semibold text-zinc-100">
              {item.title}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            {item.subtitle} ·{' '}
            <span className="font-mono tabular-nums">
              {item.generationSeconds.toFixed(1)}s render
            </span>
          </p>
        </div>

        {/* Preview Mode Toggle (only for video output when original exists) */}
        {item.mediaType === 'video' && item.originalVideoUrl && (
          <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#090A0F] p-1">
            {[
              { id: 'dubbed' as const, label: 'Dubbed Hindi' },
              { id: 'original' as const, label: 'Original' },
              { id: 'split' as const, label: 'Side-by-Side' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-all active:scale-95 whitespace-nowrap ${
                  viewMode === opt.id
                    ? 'bg-indigo-500/25 text-white border border-indigo-400/35'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.id === 'split' && <Columns2 className="h-3 w-3 hidden sm:inline" />}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Media Preview Area */}
      {item.mediaType === 'audio' ? (
        <StudioAudioPlayer track={item} onNotify={onNotify} />
      ) : (
        <>
          <div
            className={`grid gap-4 ${
              viewMode === 'split' && item.originalVideoUrl
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1'
            }`}
          >
            {(viewMode === 'dubbed' || viewMode === 'split') && (
              <div className="overflow-hidden rounded-xl border border-indigo-500/25 bg-black">
                <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#131420] px-3 py-2 text-xs">
                  <span className="font-semibold text-indigo-300">
                    Dubbed Output (.MP4)
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {item.filename}
                  </span>
                </div>
                <video
                  src={item.url}
                  controls
                  playsInline
                  className="max-h-[420px] w-full bg-black object-contain"
                />
              </div>
            )}

            {(viewMode === 'original' || viewMode === 'split') &&
              item.originalVideoUrl && (
                <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#131420] px-3 py-2 text-xs">
                    <span className="font-semibold text-zinc-300">
                      Original Source Video
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      Reference
                    </span>
                  </div>
                  <video
                    src={item.originalVideoUrl}
                    controls
                    playsInline
                    className="max-h-[420px] w-full bg-black object-contain"
                  />
                </div>
              )}
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.07] pt-3.5">
            <button
              type="button"
              onClick={handleDownloadVideo}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:brightness-110 active:scale-95 whitespace-nowrap sm:flex-initial"
            >
              <Download className="h-4 w-4" />
              <span>Download Dubbed Video (.MP4)</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToFolder}
              disabled={isSavingFolder}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#161722] px-4 text-xs font-semibold text-zinc-200 transition-all hover:border-cyan-400/40 hover:bg-cyan-500/10 active:scale-95 disabled:opacity-50 whitespace-nowrap sm:flex-initial"
            >
              <FolderDown className="h-4 w-4 text-cyan-400" />
              <span>{isSavingFolder ? 'Saving...' : 'Save to Folder'}</span>
            </button>
          </div>
        </>
      )}

      {/* Extracted Original Transcript & Natural Hindi Translation Cards */}
      {(item.originalTranscript || item.hindiTranslation) && (
        <div className="grid grid-cols-1 gap-3 border-t border-white/[0.07] pt-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/[0.08] bg-[#0A0B11] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-300">
                Original Transcript
              </span>
              {item.originalTranscript && (
                <button
                  type="button"
                  onClick={() => handleCopy(item.originalTranscript!, 'orig')}
                  className="flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-100"
                >
                  {copiedField === 'orig' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="text-xs leading-relaxed text-zinc-400">
              {item.originalTranscript || 'Transcript not returned by server.'}
            </p>
          </div>

          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.05] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
                <Languages className="h-3.5 w-3.5 text-cyan-400" />
                <span>Natural Hindi Translation</span>
              </span>
              {item.hindiTranslation && (
                <button
                  type="button"
                  onClick={() => handleCopy(item.hindiTranslation!, 'hindi')}
                  className="flex items-center gap-1 text-[11px] font-medium text-indigo-300 hover:text-white"
                >
                  {copiedField === 'hindi' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="text-xs leading-relaxed text-zinc-200">
              {item.hindiTranslation || 'Translation not returned by server.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
