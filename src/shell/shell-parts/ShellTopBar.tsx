import { BeginnerTip } from '../BeginnerTip';
import { APP_VERSION } from '../downloads';
import { TOOL_NAME_EN, type ShellMessages } from '../i18n';
import { PlayPauseButton } from '../PlayPauseButton';
import type { UiSkin } from '../preferences';
import type { ToolDefinition } from '../types';
import type { WorkspaceLayoutCount, WorkspacePaneId } from '../workspacePane';
import { ShellActionCapsule } from './ShellActionCapsule';

interface ShellTopBarProps {
  readonly sidebarOpen: boolean;
  readonly onToggleSidebar: () => void;
  readonly tools: readonly ToolDefinition[];
  readonly activeToolId: string | undefined;
  readonly onSelectToolForActivePane: (toolId: string) => void;
  readonly layoutCount: WorkspaceLayoutCount;
  readonly visiblePaneIds: readonly WorkspacePaneId[];
  readonly effectiveActivePane: WorkspacePaneId;
  readonly maximizedPane: WorkspacePaneId | null;
  readonly minimizedPanes: ReadonlySet<WorkspacePaneId>;
  readonly onSelectPaneTab: (paneId: WorkspacePaneId) => void;
  readonly onToggleMaximizePane: (paneId: WorkspacePaneId) => void;
  readonly onToggleMinimizePane: (paneId: WorkspacePaneId) => void;
  readonly syncPlaybackEnabled: boolean;
  readonly onSetSyncPlaybackEnabled: (enabled: boolean) => void;
  readonly syncPlaying: boolean;
  readonly syncResetSpinSeq: number;
  readonly onTriggerSyncReset: () => void;
  readonly onBroadcastSyncPlayback: (action: 'play' | 'pause' | 'reset') => void;
  readonly theme: 'light' | 'dark';
  readonly locale: 'zh-TW' | 'en';
  readonly uiSkin: UiSkin;
  readonly cleanPreview: boolean;
  readonly onToggleCleanPreview: () => void;
  readonly layoutMenuOpen: boolean;
  readonly onToggleLayoutMenu: () => void;
  readonly layoutHoverPreview: WorkspaceLayoutCount | null;
  readonly onStartLayoutHoverCycle: () => void;
  readonly onStopLayoutHoverCycle: () => void;
  readonly onSelectLayoutCount: (count: WorkspaceLayoutCount) => void;
  readonly onToggleThemeWithCurtain: () => void;
  readonly onToggleLocale: () => void;
  readonly onOpenExportStudio: () => void;
  readonly onOpenHelpManual: () => void;
  readonly onOpenSettings: () => void;
  readonly t: ShellMessages;
}

export function ShellTopBar(props: ShellTopBarProps) {
  const {
    sidebarOpen,
    onToggleSidebar,
    tools,
    activeToolId,
    onSelectToolForActivePane,
    layoutCount,
    visiblePaneIds,
    effectiveActivePane,
    maximizedPane,
    minimizedPanes,
    onSelectPaneTab,
    onToggleMaximizePane,
    onToggleMinimizePane,
    syncPlaybackEnabled,
    onSetSyncPlaybackEnabled,
    syncPlaying,
    syncResetSpinSeq,
    onTriggerSyncReset,
    onBroadcastSyncPlayback,
    locale,
    t,
  } = props;

  return (
    <header
      data-sound-layer="shell"
      className="z-30 flex shrink-0 flex-col gap-1.5 border-b border-slate-200 bg-white/95 px-2.5 py-1.5 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-2 md:overflow-visible md:px-3"
    >
      <div className="flex min-w-0 items-center justify-between gap-2 md:justify-start">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={t.navAriaLabel}
            aria-expanded={sidebarOpen}
            title={t.sidebarToggleTitle}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition ${
              sidebarOpen
                ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            ☰
          </button>

          <span className="inline-flex items-center gap-1.5">
            <img
              src="./icon.svg?v=0.9.1"
              alt=""
              aria-hidden="true"
              className="h-[18px] w-[18px] shrink-0 rounded-[5px] shadow-xs"
            />
            <span className="cbs-brand-wordmark hidden text-xs font-extrabold tracking-wide text-indigo-600 dark:text-indigo-400 sm:inline">
              Cibo Supernova
            </span>
            <span className="cbs-version-badge rounded-full border border-indigo-200/80 bg-indigo-50/80 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-indigo-700 dark:border-indigo-700/60 dark:bg-indigo-950/60 dark:text-indigo-300">
              v{APP_VERSION}
            </span>
          </span>
        </div>

        {/* 手機專屬：上列右側獨立放置中英／黑白／設定膠囊，與下方功能列完全分離不重疊 */}
        <div className="md:hidden">
          <ShellActionCapsule
            theme={props.theme}
            locale={locale}
            uiSkin={props.uiSkin}
            cleanPreview={props.cleanPreview}
            onToggleCleanPreview={props.onToggleCleanPreview}
            layoutCount={layoutCount}
            layoutMenuOpen={props.layoutMenuOpen}
            onToggleLayoutMenu={props.onToggleLayoutMenu}
            layoutHoverPreview={props.layoutHoverPreview}
            onStartLayoutHoverCycle={props.onStartLayoutHoverCycle}
            onStopLayoutHoverCycle={props.onStopLayoutHoverCycle}
            onSelectLayoutCount={props.onSelectLayoutCount}
            onToggleThemeWithCurtain={props.onToggleThemeWithCurtain}
            onToggleLocale={props.onToggleLocale}
            onOpenExportStudio={props.onOpenExportStudio}
            onOpenHelpManual={props.onOpenHelpManual}
            onOpenSettings={props.onOpenSettings}
            t={t}
          />
        </div>

        {layoutCount > 1 ? (
          <>
            <span className="hidden h-3.5 w-px bg-slate-200 dark:bg-slate-700 sm:inline-block" aria-hidden="true" />
            <div className="inline-flex items-center rounded-full bg-slate-100 p-0.5 dark:bg-slate-800">
              {visiblePaneIds.map((paneId, idx) => {
                const isCurrent = effectiveActivePane === paneId;
                const isMin = minimizedPanes.has(paneId);
                return (
                  <button
                    key={paneId}
                    type="button"
                    onClick={() => onSelectPaneTab(paneId)}
                    title={
                      isMin
                        ? locale === 'en'
                          ? 'Click to restore minimized pane'
                          : '點擊還原已最小化的視窗'
                        : undefined
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold transition ${
                      isMin
                        ? 'text-slate-400 line-through hover:text-slate-700 dark:text-slate-500'
                        : isCurrent
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isMin
                          ? 'bg-slate-300'
                          : isCurrent
                            ? 'bg-emerald-300'
                            : 'bg-slate-400/60'
                      }`}
                    />
                    {locale === 'en' ? `View ${idx + 1}` : `圖 ${idx + 1}`}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onToggleMaximizePane(effectiveActivePane)}
                title={
                  maximizedPane === effectiveActivePane
                    ? locale === 'en'
                      ? 'Restore split view'
                      : '還原多視窗分割'
                    : locale === 'en'
                      ? 'Maximize active pane'
                      : '單一放大目前視窗'
                }
                aria-label={
                  maximizedPane === effectiveActivePane
                    ? locale === 'en'
                      ? 'Restore split view'
                      : '還原多視窗分割'
                    : locale === 'en'
                      ? 'Maximize active pane'
                      : '單一放大目前視窗'
                }
                className={`rounded-md px-1.5 py-0.5 text-xs font-bold transition ${
                  maximizedPane === effectiveActivePane
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {maximizedPane === effectiveActivePane ? '⤡' : '⤢'}
              </button>
              <button
                type="button"
                onClick={() => onToggleMinimizePane(effectiveActivePane)}
                disabled={visiblePaneIds.length - minimizedPanes.size <= 1}
                title={locale === 'en' ? 'Minimize active pane' : '最小化目前視窗'}
                aria-label={locale === 'en' ? 'Minimize active pane' : '最小化目前視窗'}
                className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                —
              </button>
            </div>

            <BeginnerTip
              titleZh="多視窗同時播放"
              titleEn="Sync Playback"
              descZh="勾選後可用 ▶ / ⏸ / ↺ 同時控制所有視窗的演算法走訪動畫，方便同框比較速度與步驟。"
              descEn="Check to broadcast ▶ / ⏸ / ↺ playback commands across all panes at once."
              align="left"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800">
                <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={syncPlaybackEnabled}
                    onChange={(e) => onSetSyncPlaybackEnabled(e.target.checked)}
                    className="h-3 w-3 accent-indigo-600"
                  />
                  <span>{locale === 'en' ? 'Sync Play' : '同時播放'}</span>
                </label>
                {syncPlaybackEnabled ? (
                  <>
                    <PlayPauseButton
                      compact
                      isPlaying={syncPlaying}
                      labelPlay={locale === 'en' ? 'Play All' : '全部播放'}
                      labelPause={locale === 'en' ? 'Pause All' : '全部暫停'}
                      onClick={() => onBroadcastSyncPlayback(syncPlaying ? 'pause' : 'play')}
                    />
                    <button
                      type="button"
                      onClick={onTriggerSyncReset}
                      title={locale === 'en' ? 'Reset all views' : '重設全部視窗'}
                      aria-label={locale === 'en' ? 'Reset all views' : '重設全部視窗'}
                      className="group/spin inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-200"
                    >
                      <svg
                        key={syncResetSpinSeq}
                        width="11"
                        height="11"
                        viewBox="0 0 12 12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        className={syncResetSpinSeq > 0 ? 'icon-spin-ccw-triggered' : 'icon-spin-ccw'}
                      >
                        <path d="M2 6a4 4 0 1 0 1.2-2.8M2 2.5v2.7h2.7" />
                      </svg>
                    </button>
                  </>
                ) : null}
              </div>
            </BeginnerTip>
          </>
        ) : null}

        <span className="hidden h-3.5 w-px bg-slate-200 dark:bg-slate-700 md:inline-block" aria-hidden="true" />
      </div>

      {/* 手機版獨立第二列可橫滑工具列；桌機版（md:）維持原位並排 */}
      <div
        data-tour="tools-nav"
        className="flex w-full items-center gap-1 overflow-x-auto pb-0.5 md:mr-auto md:w-auto md:overflow-visible md:pb-0"
      >
        {tools.map((tool) => {
          const localized = locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
          const isSelected = activeToolId === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectToolForActivePane(tool.id)}
              className={`btn-craft-linear shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                isSelected
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-transparent text-slate-600 hover:border-zinc-200 hover:bg-zinc-100/80 dark:text-slate-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'
              }`}
            >
              {localized?.name ?? tool.name}
            </button>
          );
        })}
      </div>

      {/* 桌機版（md:）右側操作膠囊，完全維持既有排版 */}
      <div className="hidden md:block">
        <ShellActionCapsule
          theme={props.theme}
          locale={locale}
          uiSkin={props.uiSkin}
          cleanPreview={props.cleanPreview}
          onToggleCleanPreview={props.onToggleCleanPreview}
          layoutCount={layoutCount}
          layoutMenuOpen={props.layoutMenuOpen}
          onToggleLayoutMenu={props.onToggleLayoutMenu}
          layoutHoverPreview={props.layoutHoverPreview}
          onStartLayoutHoverCycle={props.onStartLayoutHoverCycle}
          onStopLayoutHoverCycle={props.onStopLayoutHoverCycle}
          onSelectLayoutCount={props.onSelectLayoutCount}
          onToggleThemeWithCurtain={props.onToggleThemeWithCurtain}
          onToggleLocale={props.onToggleLocale}
          onOpenExportStudio={props.onOpenExportStudio}
          onOpenHelpManual={props.onOpenHelpManual}
          onOpenSettings={props.onOpenSettings}
          t={t}
        />
      </div>
    </header>
  );
}
