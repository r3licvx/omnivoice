import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { StudioProvider, useStudio } from './context/StudioContext';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import {
  DesktopSectionPillBar,
  MobileBottomNav,
  StudioFooter,
  TopHeader,
} from './components/NavigationShell';
import { StudioTab } from './components/StudioTab';
import { VideoDubTab } from './components/VideoDubTab';
import { DubbingTab } from './components/DubbingTab';
import { VoiceVaultTab } from './components/VoiceVaultTab';
import { ActiveTaskPill } from './components/ActiveTaskPill';
import { SetupGuideModal } from './components/SetupGuideModal';
import { ServerConfigDrawer } from './components/ServerConfigDrawer';
import { ServerGate } from './components/ServerGate';
import { ToastContainer } from './components/ToastContainer';

function StudioWorkspace() {
  const {
    activeTab,
    apiConfig,
    serverHealth,
    modelProgress,
    isSetupGuideOpen,
    setIsSetupGuideOpen,
    setIsServerConfigOpen,
    toasts,
    dismissToast,
  } = useStudio();

  const [bypassGate, setBypassGate] = useState(false);

  const isConnectedOrConfigured =
    bypassGate ||
    serverHealth.status === 'ready' ||
    Boolean(apiConfig.baseUrl.trim());

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#08090C] text-zinc-100">
      {/* Dark Architectural Grid Background (Low Density in Center, Visible on Sides) */}
      <AmbientBackdrop />

      {!isConnectedOrConfigured ? (
        <ServerGate onBypassToPreview={() => setBypassGate(true)} />
      ) : (
        /* Native Locked-Viewport App Shell — Scrollable Inner Area, Zero Outer Bounce */
        <div className="relative z-10 flex h-dvh flex-col overflow-hidden">
          <TopHeader />
          <DesktopSectionPillBar />

          <div className="flex-1 overflow-y-auto overscroll-contain">
            <main className="mx-auto w-full max-w-[1140px] px-4 pt-4 pb-28 sm:px-6 md:pt-4 md:pb-12">
              {serverHealth.status === 'loading' && (
                <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3 backdrop-blur-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-amber-200">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                      <span className="font-semibold">
                        {modelProgress?.message ||
                          'Downloading & loading k2-fsa/OmniVoice into GPU VRAM...'}
                      </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-amber-300">
                      {Math.round(modelProgress?.progress ?? 0)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all duration-500"
                      style={{
                        width: `${Math.max(6, modelProgress?.progress ?? 10)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'studio' && <StudioTab />}
                  {activeTab === 'video-dub' && <VideoDubTab />}
                  {activeTab === 'scene-dub' && <DubbingTab />}
                  {activeTab === 'vault' && <VoiceVaultTab />}
                </motion.div>
              </AnimatePresence>
            </main>

            <StudioFooter />
          </div>

          <MobileBottomNav />
        </div>
      )}

      {/* Persistent Global Background Task Progress Pill */}
      <ActiveTaskPill />

      {/* Slide-over Server Config Drawer */}
      <ServerConfigDrawer />

      {/* Interactive Colab & Kaggle Setup Guide Modal */}
      <SetupGuideModal
        isOpen={isSetupGuideOpen}
        onClose={() => setIsSetupGuideOpen(false)}
        onOpenServerConfig={() => setIsServerConfigOpen(true)}
      />

      {/* Dismissible Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <StudioWorkspace />
    </StudioProvider>
  );
}
