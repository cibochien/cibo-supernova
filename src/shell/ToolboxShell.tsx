import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { getPlatformDownloads, isRunningInTauriDesktop } from './downloads';
import { FresnelRefractionDefs } from './FresnelRefractionDefs';
import { STARRY_WHALE_3D_EVENT, triggerStarlightEasterEgg, triggerStarryWhale3D } from './supernovaEvents';
import { ThemeDelightOverlay } from './ThemeDelightOverlay';
import type { ExportPaneEntry } from './ExportStudioModal';
import { FeatureLocatorOverlay } from './FeatureLocatorOverlay';
import type { ManualMainTab } from './HelpManualModal';
import { LocaleMagicOverlay } from './LocaleMagicOverlay';
import { SHELL_MESSAGES, TOOL_NAME_EN } from './i18n';
import { usePreferences } from './preferences';
import type { SettingsTab } from './SettingsModal';
import { playLayeredUiSound, type UiSoundLayer } from './sound';
import type { ToolDefinition } from './types';
import { ShellSidebar } from './shell-parts/ShellSidebar';
import { ShellTopBar } from './shell-parts/ShellTopBar';
import { useShellModals } from './shell-parts/useShellModals';
import { useWorkspaceLayout } from './shell-parts/useWorkspaceLayout';
import { WorkspacePaneGrid } from './shell-parts/WorkspacePaneGrid';

const ButtonLabModal = lazy(() =>
  import('./ButtonLabModal').then((m) => ({ default: m.ButtonLabModal })),
);
const CommandPaletteModal = lazy(() =>
  import('./CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal })),
);
const NodeLabModal = lazy(() =>
  import('./NodeLabModal').then((m) => ({ default: m.NodeLabModal })),
);
const ThemeLabModal = lazy(() =>
  import('./ThemeLabModal').then((m) => ({ default: m.ThemeLabModal })),
);
const ArchitectureInspectorModal = lazy(() =>
  import('../ui/dev-inspector/ArchitectureInspectorModal').then((m) => ({
    default: m.ArchitectureInspectorModal,
  })),
);
const TreePerfSandboxModal = lazy(() =>
  import('../ui/sandbox/TreePerfSandboxModal').then((m) => ({
    default: m.TreePerfSandboxModal,
  })),
);
const StarryWhaleLabModal = lazy(() =>
  import('../ui/visuals/StarryWhaleLabModal').then((m) => ({
    default: m.StarryWhaleLabModal,
  })),
);
const StarryWhaleFlybyOverlay = lazy(() =>
  import('../ui/visuals/StarryWhaleFlybyOverlay').then((m) => ({
    default: m.StarryWhaleFlybyOverlay,
  })),
);
const ExportStudioModal = lazy(() =>
  import('./ExportStudioModal').then((m) => ({ default: m.ExportStudioModal })),
);
const HelpManualModal = lazy(() =>
  import('./HelpManualModal').then((m) => ({ default: m.HelpManualModal })),
);
const SettingsModal = lazy(() =>
  import('./SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const InstallCenterModal = lazy(() =>
  import('./shell-parts/InstallCenterModal').then((m) => ({
    default: m.InstallCenterModal,
  })),
);
const StartupGuideModal = lazy(() =>
  import('./OnboardingTour').then((m) => ({ default: m.StartupGuideModal })),
);
const SpotlightTourOverlay = lazy(() =>
  import('./OnboardingTour').then((m) => ({ default: m.SpotlightTourOverlay })),
);

interface ToolboxShellProps {
  readonly tools: readonly ToolDefinition[];
}

function handleGlobalLayeredSound(event: ReactMouseEvent<HTMLDivElement>) {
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

function handleGlobalGlassLight(event: ReactPointerEvent<HTMLDivElement>) {
  if (event.buttons !== 0) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const glass = target.closest('.liquid-glass');
  if (!(glass instanceof HTMLElement)) return;
  const rect = glass.getBoundingClientRect();
  glass.style.setProperty('--lg-x', `${(event.clientX - rect.left).toFixed(1)}px`);
  glass.style.setProperty('--lg-y', `${(event.clientY - rect.top).toFixed(1)}px`);
}

export function ToolboxShell({ tools }: ToolboxShellProps) {
  const {
    theme,
    locale,
    uiSkin,
    showOnboardingOnStartup,
    toggleTheme,
    toggleLocale,
    setUiSkin,
  } = usePreferences();
  const t = SHELL_MESSAGES[locale];
  const layout = useWorkspaceLayout(tools);
  const modals = useShellModals(theme, toggleTheme, t, uiSkin);

  const isDesktopApp = isRunningInTauriDesktop();
  const platformDownloads = getPlatformDownloads(locale);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [startupGuideOpen, setStartupGuideOpen] = useState<boolean>(false);
  const [spotlightTourOpen, setSpotlightTourOpen] = useState<boolean>(false);
  const [whale3dFlybyActive, setWhale3dFlybyActive] = useState<boolean>(false);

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
  const [manualInitialTab, setManualInitialTab] = useState<ManualMainTab>('quickstart');
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('appearance');
  const [returnToGuideOnSettingsClose, setReturnToGuideOnSettingsClose] = useState(false);
  const [guideReplayToast, setGuideReplayToast] = useState<string | null>(null);
  const guideToastTimerRef = useRef<number | null>(null);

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
    window.addEventListener('cbs:select-tool', onSelectToolEvent);
    return () => window.removeEventListener('cbs:select-tool', onSelectToolEvent);
  }, [layout]);

  return (
    <div
      onClickCapture={handleGlobalLayeredSound}
      onPointerMove={handleGlobalGlassLight}
      className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-100 text-slate-900"
    >
      <ShellTopBar
        sidebarOpen={modals.sidebarOpen}
        onToggleSidebar={() => modals.setSidebarOpen((prev) => !prev)}
        tools={tools}
        activeToolId={layout.activeTool?.id}
        onSelectToolForActivePane={layout.setToolForActivePane}
        layoutCount={layout.layoutCount}
        visiblePaneIds={layout.visiblePaneIds}
        effectiveActivePane={layout.effectiveActivePane}
        maximizedPane={layout.maximizedPane}
        minimizedPanes={layout.minimizedPanes}
        onSelectPaneTab={(paneId) => {
          if (layout.minimizedPanes.has(paneId)) layout.toggleMinimizePane(paneId);
          if (layout.maximizedPane && layout.maximizedPane !== paneId) {
            layout.setMaximizedPane(paneId);
          }
          layout.setActivePane(paneId);
        }}
        onToggleMaximizePane={layout.toggleMaximizePane}
        onToggleMinimizePane={layout.toggleMinimizePane}
        syncPlaybackEnabled={layout.syncPlaybackEnabled}
        onSetSyncPlaybackEnabled={layout.setSyncPlaybackEnabled}
        syncPlaying={layout.syncPlaying}
        syncResetSpinSeq={layout.syncResetSpinSeq}
        onTriggerSyncReset={() => {
          layout.setSyncResetSpinSeq((s) => s + 1);
          layout.broadcastSyncPlayback('reset');
        }}
        onBroadcastSyncPlayback={layout.broadcastSyncPlayback}
        theme={theme}
        locale={locale}
        uiSkin={uiSkin}
        cleanPreview={layout.cleanPreview}
        onToggleCleanPreview={() => layout.setCleanPreview((prev) => !prev)}
        layoutMenuOpen={layout.layoutMenuOpen}
        onToggleLayoutMenu={() => layout.setLayoutMenuOpen((prev) => !prev)}
        layoutHoverPreview={layout.layoutHoverPreview}
        onStartLayoutHoverCycle={layout.startLayoutHoverCycle}
        onStopLayoutHoverCycle={layout.stopLayoutHoverCycle}
        onSelectLayoutCount={layout.handleSelectLayoutCount}
        onToggleThemeWithCurtain={modals.handleToggleThemeWithCurtain}
        onToggleLocale={toggleLocale}
        onOpenExportStudio={() => modals.setExportStudioOpen(true)}
        onOpenHelpManual={() => modals.setHelpManualOpen(true)}
        onOpenSettings={() => modals.setSettingsOpen(true)}
        t={t}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <ShellSidebar
          open={modals.sidebarOpen}
          onClose={() => modals.setSidebarOpen(false)}
          tools={tools}
          activeToolId={layout.activeTool?.id}
          onSelectTool={layout.setToolForActivePane}
          locale={locale}
          uiSkin={uiSkin}
          onSelectUiSkin={setUiSkin}
          onOpenInstall={() => modals.setInstallModalOpen(true)}
          onOpenSettings={() => modals.setSettingsOpen(true)}
          t={t}
        />

        <div data-tour="workspace-canvas" className="flex min-h-0 flex-1 flex-col">
          <WorkspacePaneGrid
          layoutCount={layout.layoutCount}
          cleanPreview={layout.cleanPreview}
          locale={locale}
          effectiveActivePane={layout.effectiveActivePane}
          maximizedPane={layout.maximizedPane}
          minimizedPanes={layout.minimizedPanes}
          panePresets={layout.panePresets}
          syncPlaybackEnabled={layout.syncPlaybackEnabled}
          syncPlaybackSignal={layout.syncPlaybackSignal}
          sharedToolbarHost={layout.sharedToolbarHost}
          setSharedToolbarHost={layout.setSharedToolbarHost}
          splitRatio={layout.splitRatio}
          setSplitRatio={layout.setSplitRatio}
          rowRatio={layout.rowRatio}
          setRowRatio={layout.setRowRatio}
          isResizingSplit={layout.isResizingSplit}
          isResizingRow={layout.isResizingRow}
          splitContainerRef={layout.splitContainerRef}
          gridContainerRef={layout.gridContainerRef}
          onSplitDown={layout.handleSplitDividerPointerDown}
          onSplitMove={layout.handleSplitDividerPointerMove}
          onSplitUp={layout.handleSplitDividerPointerUp}
          onRowDown={layout.handleRowDividerPointerDown}
          onRowMove={layout.handleRowDividerPointerMove}
          onRowUp={layout.handleRowDividerPointerUp}
          getToolByPane={layout.getToolByPane}
          setActivePane={layout.setActivePane}
          setToolForPane={layout.setToolForPane}
          t={t}
        />
        </div>
      </div>

      <FresnelRefractionDefs />

      <Suspense fallback={null}>
        {modals.installModalOpen ? (
          <InstallCenterModal
            open={modals.installModalOpen}
            onClose={() => modals.setInstallModalOpen(false)}
            isDesktopApp={isDesktopApp}
            platformDownloads={platformDownloads}
            installTip={modals.installTip}
            onSetInstallTip={modals.setInstallTip}
            onPlatformAction={modals.handlePlatformAction}
            t={t}
          />
        ) : null}
      </Suspense>

      {modals.themeCurtain ? (
        <div
          key={modals.themeCurtain.seq}
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[80] ${
            modals.themeCurtain.kind === 'diagonal-sweep'
              ? 'theme-curtain-diagonal-sweep'
              : modals.themeCurtain.kind === 'wash-up'
                ? 'theme-curtain-wash-up'
                : 'theme-curtain-wash-down'
          }`}
        />
      ) : null}

      <Suspense fallback={null}>
        {modals.helpManualOpen ? (
          <HelpManualModal
            open={modals.helpManualOpen}
            onClose={() => modals.setHelpManualOpen(false)}
            activeToolId={layout.activeTool?.id}
            onSelectTool={layout.setToolForActivePane}
            onReplayTour={() => setSpotlightTourOpen(true)}
            initialTab={manualInitialTab}
          />
        ) : null}
        {modals.settingsOpen ? (
          <SettingsModal
            open={modals.settingsOpen}
            initialSection={settingsInitialTab}
            onClose={() => {
              const shouldReturn = returnToGuideOnSettingsClose && showOnboardingOnStartup;
              modals.setSettingsOpen(false);
              setSettingsInitialTab('appearance');
              setReturnToGuideOnSettingsClose(false);
              if (shouldReturn) {
                setStartupGuideOpen(true);
              }
            }}
            onOpenButtonLab={() => {
              setReturnToGuideOnSettingsClose(false);
              modals.setButtonLabOpen(true);
            }}
            onOpenNodeLab={() => {
              setReturnToGuideOnSettingsClose(false);
              modals.setNodeLabOpen(true);
            }}
            onOpenThemeLab={() => {
              setReturnToGuideOnSettingsClose(false);
              modals.setThemeLabOpen(true);
            }}
            onOpenPerfSandbox={() => {
              setReturnToGuideOnSettingsClose(false);
              modals.setPerfSandboxOpen(true);
            }}
            onOpenWhaleLab={() => {
              setReturnToGuideOnSettingsClose(false);
              modals.setWhaleLabOpen(true);
            }}
            onOpenArchInspector={() => {
              setReturnToGuideOnSettingsClose(false);
              modals.setArchInspectorOpen(true);
            }}
            onToggleThemeWithCurtain={modals.handleToggleThemeWithCurtain}
            onOpenStartupGuide={() => {
              setReturnToGuideOnSettingsClose(false);
              setStartupGuideOpen(true);
            }}
          />
        ) : null}
        {modals.buttonLabOpen ? (
          <ButtonLabModal
            open={modals.buttonLabOpen}
            onClose={() => modals.setButtonLabOpen(false)}
            onBackToSettings={() => {
              modals.setButtonLabOpen(false);
              openSettingsAt('interface');
            }}
          />
        ) : null}
        {modals.nodeLabOpen ? (
          <NodeLabModal
            open={modals.nodeLabOpen}
            onClose={() => modals.setNodeLabOpen(false)}
            onBackToSettings={() => {
              modals.setNodeLabOpen(false);
              openSettingsAt('interface');
            }}
          />
        ) : null}
        {modals.themeLabOpen ? (
          <ThemeLabModal
            open={modals.themeLabOpen}
            onClose={() => modals.setThemeLabOpen(false)}
            onBackToSettings={() => {
              modals.setThemeLabOpen(false);
              openSettingsAt('interface');
            }}
          />
        ) : null}
        {modals.perfSandboxOpen ? (
          <TreePerfSandboxModal
            open={modals.perfSandboxOpen}
            onClose={() => modals.setPerfSandboxOpen(false)}
            onBackToSettings={() => {
              modals.setPerfSandboxOpen(false);
              openSettingsAt('interface');
            }}
          />
        ) : null}
        {modals.whaleLabOpen ? (
          <StarryWhaleLabModal
            open={modals.whaleLabOpen}
            onClose={() => modals.setWhaleLabOpen(false)}
            onBackToSettings={() => {
              modals.setWhaleLabOpen(false);
              openSettingsAt('interface');
            }}
          />
        ) : null}
        {modals.archInspectorOpen ? (
          <ArchitectureInspectorModal
            open={modals.archInspectorOpen}
            onClose={() => modals.setArchInspectorOpen(false)}
            onBackToSettings={() => {
              modals.setArchInspectorOpen(false);
              openSettingsAt('interface');
            }}
            activeToolId={layout.activeTool?.id}
            activePaneCount={layout.visiblePaneIds.length}
            registeredToolCount={tools.length}
          />
        ) : null}
        {commandPaletteOpen ? (
          <CommandPaletteModal
            open={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            tools={tools}
            onSelectTool={layout.setToolForActivePane}
            onSelectLayoutCount={layout.handleSelectLayoutCount}
            onToggleTheme={modals.handleToggleThemeWithCurtain}
            onOpenExportStudio={() => modals.setExportStudioOpen(true)}
            onOpenHelpManual={() => modals.setHelpManualOpen(true)}
            onOpenSettings={() => modals.setSettingsOpen(true)}
            onOpenInstall={() => modals.setInstallModalOpen(true)}
          />
        ) : null}
      </Suspense>
      <ThemeDelightOverlay onOpenCommandPalette={() => setCommandPaletteOpen(true)} />
      <FeatureLocatorOverlay />
      <LocaleMagicOverlay />
      <Suspense fallback={null}>
        {startupGuideOpen ? (
          <StartupGuideModal
            open={startupGuideOpen}
            onClose={() => setStartupGuideOpen(false)}
            onOpenManual={(tab) => {
              setManualInitialTab(tab ?? 'quickstart');
              modals.setHelpManualOpen(true);
              triggerGuideReplayToast();
            }}
            onStartTour={() => {
              setSpotlightTourOpen(true);
              triggerGuideReplayToast();
            }}
            onOpenPerfSettings={() => openSettingsAt('perf', true)}
          />
        ) : null}
        {spotlightTourOpen ? (
          <SpotlightTourOverlay
            open={spotlightTourOpen}
            onClose={() => setSpotlightTourOpen(false)}
          />
        ) : null}
        {whale3dFlybyActive ? (
          <StarryWhaleFlybyOverlay
            active={whale3dFlybyActive}
            theme={theme}
            onComplete={() => setWhale3dFlybyActive(false)}
          />
        ) : null}
      </Suspense>
      {guideReplayToast ? (
        <div
          role="status"
          aria-live="polite"
          className="liquid-glass pointer-events-none fixed left-1/2 top-5 z-[90] -translate-x-1/2 rounded-full border border-indigo-400/40 px-4 py-2 text-xs font-semibold text-zinc-900 shadow-xl dark:border-indigo-400/35 dark:text-zinc-100"
        >
          {guideReplayToast}
        </div>
      ) : null}
      <Suspense fallback={null}>
        {modals.exportStudioOpen ? (
          <ExportStudioModal
            open={modals.exportStudioOpen}
            onClose={() => modals.setExportStudioOpen(false)}
            panes={layout.visiblePaneIds.map((paneId, idx): ExportPaneEntry => {
              const tool = layout.getToolByPane(paneId);
              const localized = tool && locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
              return {
                paneId,
                index: idx + 1,
                toolId: tool?.id ?? null,
                toolName: tool ? (localized?.name ?? tool.name) : null,
                isActive: layout.effectiveActivePane === paneId,
              };
            })}
          />
        ) : null}
      </Suspense>
    </div>
  );
}
