import { useEffect, useState } from 'react';

/** Evento no estándar de Chromium para instalar la PWA. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/**
 * Custom hook to capture the 'beforeinstallprompt' event.
 * Allows the app to trigger the PWA installation prompt manually.
 */
export function useBeforeInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  return [deferredPrompt, setDeferredPrompt] as const;
}

// Only for testing purposes to mock the prompt state
export const __setDeferredPrompt = (prompt: unknown) => { void prompt; };
