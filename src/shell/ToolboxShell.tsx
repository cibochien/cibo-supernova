import { Suspense, lazy } from 'react';
import { getPlatformDownloads, isRunningInTauriDesktop } from './downloads';
import { FresnelRefractionDefs } from './FresnelRefractionDefs';
import { ThemeDelightOverlay } from './ThemeDelightOverlay';
import { FeatureLocatorOverlay } from './FeatureLocatorOverlay';
import { LocaleMagicOverlay } from './LocaleMagicOverlay';
import { LiveAutoDemoOverlay } from './shell-parts/LiveAutoDemoOverlay';
import { PerfMonitorHud } from './PerfMonitorHud';
import { SHELL_MESSAGES } from './i18n';
import { usePreferences } from './preferences';
import type { ToolDefinition } from './types';
import { ShellSidebar } from './shell-parts/ShellSidebar';
import { ShellTopBar } from './shell-parts/ShellTopBar';
import { useShellModals } from './shell-parts/useShellModals';
import {
  handleGlobalGlassLight,
  handleGlobalLayeredSound,
  useToolboxShellController,
} from './shell-parts/useToolboxShellController';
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
  const {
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
  } = useToolboxShellController({
    theme,
    locale,
    uiSkin,
    showOnboardingOnStartup,
    toggleLocale,
    layout,
    modals,
  });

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

        <div data-tour="workspace-canvas" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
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
      <LiveAutoDemoOverlay />
      <PerfMonitorHud />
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
            panes={exportPanes}
          />
        ) : null}
      </Suspense>
    </div>
  );
}
