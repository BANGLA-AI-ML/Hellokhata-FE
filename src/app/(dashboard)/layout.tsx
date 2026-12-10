'use client'
import VoiceModal from '@/components/ai/VoiceModal'
import CommandPalette from '@/components/common/CommandPalette'
import { useState, useEffect, useSyncExternalStore } from 'react';
import { AppLayout } from '@/components/layout';
import { useSessionStore } from '@/stores/sessionStore';
import { useUiStore } from '@/stores/uiStore';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import client from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useNotifications } from '@/hooks/api/useNotifications';
import NotificatoinProvider from '@/components/notifications/NotificatoinProvider';
import { AI_UI_ENABLED } from '@/lib/ai/config';
import { resolveDashboardAccessState } from '@/lib/dashboard-auth-guard';

// Simple store subscription for hydration
const emptySubscribe = () => () => {};

const DashboardLayout = ({ children }) => {
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Proper hydration detection using useSyncExternalStore
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Get state from stores after mount
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const isLoading = useSessionStore((state) => state.isLoading);
  const toggleAiDrawer = useUiStore((state) => state.toggleAiDrawer);
  const accessState = resolveDashboardAccessState({
    mounted,
    isLoading,
    isAuthenticated,
  });

  const router = useRouter()

  useEffect(() => {
    if (accessState === 'redirect_login') {
      router.replace('/login');
    }
  }, [accessState, router]);
  // Listen for command palette open event
  useEffect(() => {
    const handleOpenCommandPalette = () => setCommandPaletteOpen(true);
    const handleOpenVoiceModal = () => {
      if (AI_UI_ENABLED) setVoiceModalOpen(true);
    };

    window.addEventListener("openCommandPalette", handleOpenCommandPalette);
    window.addEventListener("openVoiceModal", handleOpenVoiceModal);
    return () => {
      window.removeEventListener(
        "openCommandPalette",
        handleOpenCommandPalette,
      );
      window.removeEventListener("openVoiceModal", handleOpenVoiceModal);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (AI_UI_ENABLED && e.ctrlKey && e.key === "\\") {
        e.preventDefault();
        toggleAiDrawer();
      }
      if (AI_UI_ENABLED && e.ctrlKey && e.key === "m") {
        e.preventDefault();
        setVoiceModalOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleAiDrawer]);


  // Loading or redirecting state - never trigger router navigation during render
  if (accessState !== 'authenticated') {
    return (
      <div
        className="h-screen flex items-center justify-center"
        style={{ backgroundColor: "#0F141B" }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div
            className="h-12 w-12 rounded-2xl flex items-center justify-center shadow-lg"
            style={{
              background: "linear-gradient(135deg, #0E5B43 0%, #052B20 100%)",
            }}
          >
            <Sparkles className="h-6 w-6 text-white animate-pulse" />
          </div>
          <p style={{ color: "#9DA7B3" }} className="text-sm">
            Loading Hello Khata...
          </p>
        </motion.div>
      </div>
    );
  }


  return (
    <NotificatoinProvider>
      <AppLayout>{children}</AppLayout>

      {/* Voice Modal */}
      <VoiceModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
      />

      {/* Command Palette */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </NotificatoinProvider>
  );
};

export default DashboardLayout;
