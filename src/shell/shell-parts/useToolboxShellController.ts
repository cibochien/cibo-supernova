import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { APP_VERSION } from '../downloads';
import type { ExportPaneEntry } from '../ExportStudioModal';
import type { ManualMainTab } from '../HelpManualModal';
import { TOOL_NAME_EN, type Locale } from '../i18n';
import type { UiSkin } from '../preferences';
import type { SettingsTab } from '../SettingsModal';
import { playLayeredUiSound, type UiSoundLayer } from '../sound';
import {
  STARRY_WHALE_3D_EVENT,
  triggerStarlightEasterEgg,
  triggerStarryWhale3D,
} from '../supernovaEvents';
import type { useShellModals } from './useShellModals';
import type { useWorkspaceLayout } from './useWorkspaceLayout';

export function handleGlobalLayeredSound(event: ReactMouseEvent<HTMLDivElement>) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const interactive = target.closest('button, input[type="checkbox"]');
  if (!interactive) return;

  if (interactive.classList.contains('liquid-glass-btn') && interactive instanceof HTMLElement) {
    interactive.classList.remove('liquid-glass-rebound');
    void interactive.offsetWidth;
    interactive.classList.add('liquid-glass-rebound');
  }
  const glassCapsule = interactive.closest('.liquid-glass');
  if (glassCapsule instanceof HTMLElement) {
    glassCapsule.classList.remove('liquid-capsule-rebound');
    void glassCapsule.offsetWidth;
    glassCapsule.classList.add('liquid-capsule-rebound');
  }

  if (interactive.getAttribute('data-skip-ui-click') === 'true') return;
  if (interactive instanceof HTMLButtonElement && interactive.disabled) return;
  const layerHolder = interactive.closest('[data-sound-layer]');
  const rawLayer = layerHolder?.getAttribute('data-sound-layer');
  if (rawLayer === 'skip') return;
  const layer: UiSoundLayer =
    rawLayer === 'shell' || rawLayer === 'tab' || rawLayer === 'danger' ? rawLayer : 'action';
  playLayeredUiSound(layer, 0.72);
}

let glassLightRafId: number | null = null;
let pendingGlassLight: {
  readonly target: Element;
  readonly clientX: number;
  readonly clientY: number;
} | null = null;

function cancelGlobalGlassLightFrame() {
  if (glassLightRafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(glassLightRafId);
  }
  glassLightRafId = null;
  pendingGlassLight = null;
}

export function handleGlobalGlassLight(event: ReactPointerEvent<HTMLDivElement>) {
  if (event.buttons !== 0) return;
  if (typeof document !== 'undefined' && document.documentElement.dataset.perfMode === 'lite') {
    return;
  }
  const target = event.target;
  if (!(target instanceof Element)) return;
  pendingGlassLight = { target, clientX: event.clientX, clientY: event.clientY };
  if (glassLightRafId !== null || typeof window === 'undefined') return;

  glassLightRafId = window.requestAnimationFrame(() => {
    glassLightRafId = null;
    const latest = pendingGlassLight;
    pendingGlassLight = null;
    if (!latest) return;

    const candidates: HTMLElement[] = [];
    let cursor: Element | null = latest.target.closest('.liquid-glass, .cbs-diamond-surface');
    while (cursor instanceof HTMLElement) {
      candidates.push(cursor);
      cursor = cursor.parentElement?.closest('.liquid-glass, .cbs-diamond-surface') ?? null;
    }
    if (candidates.length === 0) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Read phase: batch all layout reads before any style writes (never use offsetParent === null)
    const writes: Array<{ readonly el: HTMLElement; readonly x: string; readonly y: string }> = [];
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) continue;
      writes.push({
        el,
        x: `${(latest.clientX - rect.left).toFixed(1)}px`,
        y: `${(latest.clientY - rect.top).toFixed(1)}px`,
      });
    }
    // Write phase: apply CSS custom properties in one pass
    for (const item of writes) {
      item.el.style.setProperty('--lg-x', item.x);
      item.el.style.setProperty('--lg-y', item.y);
    }
  });
}

interface UseToolboxShellControllerArgs {
  readonly theme: 'light' | 'dark';
  readonly locale: Locale;
  readonly uiSkin: UiSkin;
  readonly showOnboardingOnStartup: boolean;
  readonly toggleLocale: () => void;
  readonly layout: ReturnType<typeof useWorkspaceLayout>;
  readonly modals: ReturnType<typeof useShellModals>;
}

export function useToolboxShellController({
  theme,
  locale,
  uiSkin,
  showOnboardingOnStartup,
  toggleLocale,
  layout,
  modals,
}: UseToolboxShellControllerArgs) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [startupGuideOpen, setStartupGuideOpen] = useState<boolean>(false);
  const [spotlightTourOpen, setSpotlightTourOpen] = useState<boolean>(false);
  const [whale3dFlybyActive, setWhale3dFlybyActive] = useState<boolean>(false);
  const [manualInitialTab, setManualInitialTab] = useState<ManualMainTab>('quickstart');
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('appearance');
  const [returnToGuideOnSettingsClose, setReturnToGuideOnSettingsClose] = useState(false);
  const [guideReplayToast, setGuideReplayToast] = useState<string | null>(null);
  const guideToastTimerRef = useRef<number | null>(null);

  useEffect(() => () => cancelGlobalGlassLightFrame(), []);

  useEffect(() => {
    const onWhale3d = () => setWhale3dFlybyActive(true);
    window.addEventListener(STARRY_WHALE_3D_EVENT, onWhale3d);
    return () => window.removeEventListener(STARRY_WHALE_3D_EVENT, onWhale3d);
  }, []);

  // 延後 1 frame 再開啟歡迎導覽，讓首屏畫布先完成首次繪製，消除載入瞬間卡頓
  useEffect(() => {
    if (!showOnboardingOnStartup) return;
    const rafId = window.requestAnimationFrame(() => {
      setStartupGuideOpen(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [showOnboardingOnStartup]);

  const openSettingsAt = (tab: SettingsTab, returnToGuide = false) => {
    setSettingsInitialTab(tab);
    setReturnToGuideOnSettingsClose(returnToGuide);
    modals.setSettingsOpen(true);
  };

  const triggerGuideReplayToast = () => {
    if (guideToastTimerRef.current !== null) {
      window.clearTimeout(guideToastTimerRef.current);
    }
    setGuideReplayToast(
      locale === 'en'
        ? 'Tip: You can reopen the Welcome Guide anytime in Settings.'
        : '小提示：日後隨時可從「系統設定」再次體驗歡迎導覽。',
    );
    guideToastTimerRef.current = window.setTimeout(() => {
      setGuideReplayToast(null);
      guideToastTimerRef.current = null;
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (guideToastTimerRef.current !== null) {
        window.clearTimeout(guideToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const isEditable = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (uiSkin !== 'geist' || isEditable(event.target) || document.querySelector('[role="dialog"]')) {
        return;
      }
      if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key === '/') {
        event.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }
      if (!event.altKey || event.metaKey || event.ctrlKey) return;
      const code = event.code;
      if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
        event.preventDefault();
        layout.handleSelectLayoutCount(Number(code.slice(5)) as 1 | 2 | 3 | 4);
      } else if (code === 'KeyT') {
        event.preventDefault();
        modals.handleToggleThemeWithCurtain();
      } else if (code === 'KeyE') {
        event.preventDefault();
        modals.setExportStudioOpen(true);
      } else if (code === 'KeyH') {
        event.preventDefault();
        modals.setHelpManualOpen(true);
      } else if (code === 'KeyS') {
        event.preventDefault();
        modals.setSettingsOpen(true);
      } else if (code === 'KeyL') {
        event.preventDefault();
        toggleLocale();
      } else if (code === 'KeyW') {
        event.preventDefault();
        if (event.shiftKey) {
          triggerStarryWhale3D();
        } else {
          triggerStarlightEasterEgg();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [layout, modals, toggleLocale, uiSkin]);

  useEffect(() => {
    const onSelectToolEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ readonly toolId?: string }>).detail;
      if (detail?.toolId) {
        layout.setToolForActivePane(detail.toolId);
      }
    };
    const onOpenManualGuides = () => {
      setManualInitialTab('guides');
      modals.setHelpManualOpen(true);
    };
    const onOpenExportStudio = () => {
      modals.setExportStudioOpen(true);
    };
    const onOpenInstallCenter = () => {
      modals.setInstallModalOpen(true);
    };
    window.addEventListener('cbs:select-tool', onSelectToolEvent);
    window.addEventListener('cbs:open-manual-guides', onOpenManualGuides);
    window.addEventListener('cbs:open-export-studio', onOpenExportStudio);
    window.addEventListener('cbs:open-install-center', onOpenInstallCenter);
    return () => {
      window.removeEventListener('cbs:select-tool', onSelectToolEvent);
      window.removeEventListener('cbs:open-manual-guides', onOpenManualGuides);
      window.removeEventListener('cbs:open-export-studio', onOpenExportStudio);
      window.removeEventListener('cbs:open-install-center', onOpenInstallCenter);
    };
  }, [layout, modals]);

  const activeTool = layout.getToolByPane(layout.effectiveActivePane);
  const activeToolName = activeTool
    ? locale === 'en'
      ? (TOOL_NAME_EN[activeTool.id]?.name ?? activeTool.name)
      : activeTool.name
    : null;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = activeToolName
      ? `${activeToolName} · Cibo Supernova v${APP_VERSION}`
      : `Cibo Supernova v${APP_VERSION}`;
    const themeMeta = document.getElementById('cbs-theme-color');
    if (themeMeta instanceof HTMLMetaElement) {
      themeMeta.content = theme === 'dark' ? '#09090b' : '#f8fafc';
    }
  }, [activeToolName, theme]);

  const exportPanes: ExportPaneEntry[] = layout.visiblePaneIds.map((paneId, idx) => {
    const tool = layout.getToolByPane(paneId);
    const localized = tool && locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
    return {
      paneId,
      index: idx + 1,
      toolId: tool?.id ?? null,
      toolName: tool ? (localized?.name ?? tool.name) : null,
      isActive: layout.effectiveActivePane === paneId,
    };
  });

  return {
    exportPanes,
    commandPaletteOpen,
    setCommandPaletteOpen,
    startupGuideOpen,
    setStartupGuideOpen,
    spotlightTourOpen,
    setSpotlightTourOpen,
    whale3dFlybyActive,
    setWhale3dFlybyActive,
    manualInitialTab,
    setManualInitialTab,
    settingsInitialTab,
    setSettingsInitialTab,
    returnToGuideOnSettingsClose,
    setReturnToGuideOnSettingsClose,
    guideReplayToast,
    openSettingsAt,
    triggerGuideReplayToast,
  };
}
