import { useEffect, useRef, useState } from 'react';
import type { PlatformDownloadItem } from '../downloads';
import type { ShellMessages } from '../i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface ThemeCurtainState {
  readonly kind: 'wash-up' | 'wash-down' | 'diagonal-sweep';
  readonly seq: number;
}

export function useShellModals(
  theme: 'light' | 'dark',
  toggleTheme: () => void,
  t: ShellMessages,
  uiSkin?: string,
) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState<boolean>(false);
  const [helpManualOpen, setHelpManualOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [buttonLabOpen, setButtonLabOpen] = useState<boolean>(false);
  const [nodeLabOpen, setNodeLabOpen] = useState<boolean>(false);
  const [themeLabOpen, setThemeLabOpen] = useState<boolean>(false);
  const [perfSandboxOpen, setPerfSandboxOpen] = useState<boolean>(false);
  const [whaleLabOpen, setWhaleLabOpen] = useState<boolean>(false);
  const [archInspectorOpen, setArchInspectorOpen] = useState<boolean>(false);
  const [exportStudioOpen, setExportStudioOpen] = useState<boolean>(false);
  const [themeCurtain, setThemeCurtain] = useState<ThemeCurtainState | null>(null);
  const themeCurtainTimerRef = useRef<number | null>(null);
  const [installTip, setInstallTip] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (themeCurtainTimerRef.current !== null) {
        window.clearTimeout(themeCurtainTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setInstallTip(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handlePwaInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        setInstallTip(t.pwaAcceptedTip);
      }
      return;
    }
    setInstallTip(t.pwaManualTip);
  };

  const handlePlatformAction = async (item: PlatformDownloadItem) => {
    if (item.id === 'pwa') {
      await handlePwaInstall();
      return;
    }
    if (item.availability === 'ci-ready') {
      setInstallTip(item.note ?? t.ciReadyFallbackTip);
      return;
    }
    if (item.downloadUrl) {
      const anchor = document.createElement('a');
      anchor.href = item.downloadUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      if (item.filename) {
        anchor.download = item.filename;
      }
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      const targetName = item.filename ?? item.name;
      setInstallTip(
        item.note
          ? `${t.downloadStartedPrefix} ${targetName}. ${item.note}`
          : `${t.downloadStartedPrefix} ${targetName}.`,
      );
    }
  };

  const handleToggleThemeWithCurtain = () => {
    const isApple = uiSkin === 'apple';
    const nextKind: 'wash-up' | 'wash-down' | 'diagonal-sweep' = isApple
      ? 'diagonal-sweep'
      : theme === 'dark'
        ? 'wash-up'
        : 'wash-down';
    setThemeCurtain((prev) => ({ kind: nextKind, seq: (prev?.seq ?? 0) + 1 }));
    if (themeCurtainTimerRef.current !== null) {
      window.clearTimeout(themeCurtainTimerRef.current);
    }
    themeCurtainTimerRef.current = window.setTimeout(() => {
      setThemeCurtain(null);
      themeCurtainTimerRef.current = null;
    }, 600);
    toggleTheme();
  };

  return {
    installModalOpen,
    setInstallModalOpen,
    helpManualOpen,
    setHelpManualOpen,
    settingsOpen,
    setSettingsOpen,
    buttonLabOpen,
    setButtonLabOpen,
    nodeLabOpen,
    setNodeLabOpen,
    themeLabOpen,
    setThemeLabOpen,
    perfSandboxOpen,
    setPerfSandboxOpen,
    whaleLabOpen,
    setWhaleLabOpen,
    archInspectorOpen,
    setArchInspectorOpen,
    exportStudioOpen,
    setExportStudioOpen,
    themeCurtain,
    installTip,
    setInstallTip,
    sidebarOpen,
    setSidebarOpen,
    handlePlatformAction,
    handleToggleThemeWithCurtain,
  };
}
