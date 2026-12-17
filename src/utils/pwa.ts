import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/**
 * Generates an inline Web App Manifest JSON data URL as a resilient fallback
 * alongside the VitePWA generated /manifest.webmanifest so any browser/OS
 * inspecting <link rel="manifest"> sees valid Rabbit AI install metadata.
 */
export function ensureInlineManifest(): void {
  if (typeof document === 'undefined') return;
  const existingManifest = document.querySelector('link[rel="manifest"]');
  if (existingManifest) return;

  const manifestData = {
    id: '/',
    name: 'Rabbit AI',
    short_name: 'Rabbit AI',
    description:
      'Adaptive Liquid Glass AI assistant with multi-model Gemini switching, voice wake-word, and Google cloud sync.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    theme_color: '#000000',
    background_color: '#000000',
    icons: [
      {
        src: `${window.location.origin}/pwa-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${window.location.origin}/pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${window.location.origin}/pwa-maskable-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'New Chat',
        short_name: 'New Chat',
        description: 'Start a new conversation with Rabbit AI',
        url: '/?action=new-chat',
        icons: [
          {
            src: `${window.location.origin}/pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
      {
        name: 'APK Portal',
        short_name: 'APK Portal',
        description: 'Open Rabbit AI News & Android APK Portal',
        url: '/?action=apk-portal',
        icons: [
          {
            src: `${window.location.origin}/pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
    ],
  };

  const blob = new Blob([JSON.stringify(manifestData)], {
    type: 'application/manifest+json',
  });
  const manifestUrl = URL.createObjectURL(blob);
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = manifestUrl;
  document.head.appendChild(link);
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    ensureInlineManifest();

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (ua.includes('macintosh') && 'ontouchend' in document);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}
