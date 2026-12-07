import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  FUTURE_PLATFORMS,
  getPlatformDownloads,
  isRunningInTauriDesktop,
  RELEASES_PAGE_URL,
  type PlatformDownloadItem,
} from './downloads';
import { BeginnerTip } from './BeginnerTip';
import { HelpManualModal } from './HelpManualModal';
import { SHELL_MESSAGES, TOOL_NAME_EN } from './i18n';
import { PaneEmptyPicker } from './PaneEmptyPicker';
import { usePreferences } from './preferences';
import type { ToolDefinition } from './types';
import {
  WorkspacePaneProvider,
  type SyncPlaybackSignal,
  type WorkspaceLayoutCount,
  type WorkspacePaneId,
} from './workspacePane';

const ALL_PANE_IDS: readonly WorkspacePaneId[] = ['pane-1', 'pane-2', 'pane-3', 'pane-4'];
const LAYOUT_CHOICES: readonly WorkspaceLayoutCount[] = [1, 2, 3, 4];

function LayoutGlyph({ count }: { readonly count: WorkspaceLayoutCount }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1.25" y="1.25" width="11.5" height="11.5" rx="2" stroke="currentColor" strokeWidth="1.4" />
      {count >= 2 ? (
        <line x1="7" y1="1.5" x2="7" y2="12.5" stroke="currentColor" strokeWidth="1.3" />
      ) : null}
      {count === 3 ? (
        <line x1="7" y1="7" x2="12.5" y2="7" stroke="currentColor" strokeWidth="1.3" />
      ) : null}
      {count === 4 ? (
        <line x1="1.5" y1="7" x2="12.5" y2="7" stroke="currentColor" strokeWidth="1.3" />
      ) : null}
    </svg>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToolboxShellProps {
  readonly tools: readonly ToolDefinition[];
}

export function ToolboxShell({ tools }: ToolboxShellProps) {
  const { theme, locale, toggleTheme, toggleLocale } = usePreferences();
  const t = SHELL_MESSAGES[locale];
  const defaultToolId = tools[0]?.id ?? '';
  const [paneToolIds, setPaneToolIds] = useState<Record<WorkspacePaneId, string | null>>({
    'pane-1': defaultToolId,
    'pane-2': null,
    'pane-3': null,
    'pane-4': null,
  });
  const [panePresets, setPanePresets] = useState<Record<WorkspacePaneId, string | null>>({
    'pane-1': null,
    'pane-2': null,
    'pane-3': null,
    'pane-4': null,
  });
  const [layoutCount, setLayoutCount] = useState<WorkspaceLayoutCount>(1);
  const [layoutMenuOpen, setLayoutMenuOpen] = useState<boolean>(false);
  const [cleanPreview, setCleanPreview] = useState<boolean>(false);
  const [activePane, setActivePane] = useState<WorkspacePaneId>('pane-1');
  const [maximizedPane, setMaximizedPane] = useState<WorkspacePaneId | null>(null);
  const [minimizedPanes, setMinimizedPanes] = useState<ReadonlySet<WorkspacePaneId>>(
    () => new Set(),
  );
  const [syncPlaybackEnabled, setSyncPlaybackEnabled] = useState<boolean>(false);
  const [syncPlaybackSignal, setSyncPlaybackSignal] = useState<SyncPlaybackSignal | null>(null);
  const [sharedToolbarHost, setSharedToolbarHost] = useState<HTMLDivElement | null>(null);
  const [splitRatio, setSplitRatio] = useState<number>(0.5);
  const [rowRatio, setRowRatio] = useState<number>(0.5);
  const [isResizingSplit, setIsResizingSplit] = useState<boolean>(false);
  const [isResizingRow, setIsResizingRow] = useState<boolean>(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const splitRafRef = useRef<number | null>(null);
  const rowRafRef = useRef<number | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState<boolean>(false);
  const [helpManualOpen, setHelpManualOpen] = useState<boolean>(false);
  const [installTip, setInstallTip] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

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

  const visiblePaneIds = ALL_PANE_IDS.slice(0, layoutCount);
  const effectiveActivePane: WorkspacePaneId = visiblePaneIds.includes(activePane)
    ? activePane
    : 'pane-1';
  const activeToolId = paneToolIds[effectiveActivePane] ?? '';
  const activeTool = tools.find((tool) => tool.id === activeToolId);
  const getToolByPane = (paneId: WorkspacePaneId) => {
    const id = paneToolIds[paneId];
    return id ? tools.find((tool) => tool.id === id) : undefined;
  };
  const LeftComponent = getToolByPane('pane-1')?.component;
  const RightComponent = getToolByPane('pane-2')?.component;

  const setToolForPane = (paneId: WorkspacePaneId, toolId: string, preset?: string) => {
    setPaneToolIds((prev) => ({ ...prev, [paneId]: toolId }));
    setPanePresets((prev) => ({ ...prev, [paneId]: preset ?? null }));
    setActivePane(paneId);
  };

  const setToolForActivePane = (toolId: string) => {
    setToolForPane(effectiveActivePane, toolId);
  };

  const handleSelectLayoutCount = (count: WorkspaceLayoutCount) => {
    setLayoutCount(count);
    setLayoutMenuOpen(false);
    setMaximizedPane(null);
    setMinimizedPanes(new Set());
    const nextVisible = ALL_PANE_IDS.slice(0, count);
    if (!nextVisible.includes(activePane)) {
      setActivePane('pane-1');
    }
  };

  const broadcastSyncPlayback = (action: 'play' | 'pause' | 'reset') => {
    setSyncPlaybackSignal((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      action,
    }));
  };

  const toggleMaximizePane = (paneId: WorkspacePaneId) => {
    setMinimizedPanes((prev) => {
      if (!prev.has(paneId)) return prev;
      const next = new Set(prev);
      next.delete(paneId);
      return next;
    });
    setMaximizedPane((prev) => (prev === paneId ? null : paneId));
    setActivePane(paneId);
  };

  const toggleMinimizePane = (paneId: WorkspacePaneId) => {
    setMaximizedPane((prev) => (prev === paneId ? null : prev));
    setMinimizedPanes((prev) => {
      const next = new Set(prev);
      if (next.has(paneId)) {
        next.delete(paneId);
      } else if (visiblePaneIds.length - next.size > 1) {
        next.add(paneId);
      }
      return next;
    });
  };

  const handleSplitDividerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizingSplit(true);
  };

  const handleSplitDividerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isResizingSplit) {
      return;
    }
    const container = splitContainerRef.current;
    if (!container) {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const nextRatio = Math.min(0.75, Math.max(0.25, (event.clientX - rect.left) / rect.width));
    if (splitRafRef.current !== null) {
      cancelAnimationFrame(splitRafRef.current);
    }
    splitRafRef.current = requestAnimationFrame(() => {
      splitRafRef.current = null;
      setSplitRatio(nextRatio);
    });
  };

  const handleSplitDividerPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsResizingSplit(false);
  };

  const handleRowDividerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizingRow(true);
  };

  const handleRowDividerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isResizingRow) {
      return;
    }
    const container = gridContainerRef.current;
    if (!container) {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.height <= 0) {
      return;
    }
    const nextRatio = Math.min(0.75, Math.max(0.25, (event.clientY - rect.top) / rect.height));
    if (rowRafRef.current !== null) {
      cancelAnimationFrame(rowRafRef.current);
    }
    rowRafRef.current = requestAnimationFrame(() => {
      rowRafRef.current = null;
      setRowRatio(nextRatio);
    });
  };

  const handleRowDividerPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsResizingRow(false);
  };

  const isDesktopApp = isRunningInTauriDesktop();
  const platformDownloads = getPlatformDownloads(locale);

  async function handlePlatformAction(item: PlatformDownloadItem) {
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
  }

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
      {/* 最上方統一單一控制 Bar：左側欄收合 + 圖一/圖二切換 + 工具切換 + 雙視窗/深色/中英（永不遮擋畫布） */}
      <header className="z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-1.5 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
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

          <span className="hidden text-xs font-extrabold tracking-wide text-indigo-600 dark:text-indigo-400 sm:inline">
            Cibo Supernova
          </span>

          {layoutCount > 1 ? (
            <>
              <span
                className="hidden h-3.5 w-px bg-slate-200 dark:bg-slate-700 sm:inline-block"
                aria-hidden="true"
              />
              <div className="inline-flex items-center rounded-full bg-slate-100 p-0.5 dark:bg-slate-800">
                {visiblePaneIds.map((paneId, idx) => {
                  const isCurrent = effectiveActivePane === paneId;
                  const isMin = minimizedPanes.has(paneId);
                  return (
                    <button
                      key={paneId}
                      type="button"
                      onClick={() => {
                        if (isMin) {
                          toggleMinimizePane(paneId);
                        }
                        if (maximizedPane && maximizedPane !== paneId) {
                          setMaximizedPane(paneId);
                        }
                        setActivePane(paneId);
                      }}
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

              {/* 單一放大 / 最小化目前焦點視窗（緊湊圖示膠囊） */}
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => toggleMaximizePane(effectiveActivePane)}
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
                  onClick={() => toggleMinimizePane(effectiveActivePane)}
                  disabled={visiblePaneIds.length - minimizedPanes.size <= 1}
                  title={locale === 'en' ? 'Minimize active pane' : '最小化目前視窗'}
                  aria-label={locale === 'en' ? 'Minimize active pane' : '最小化目前視窗'}
                  className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  —
                </button>
              </div>

              {/* 勾選同時播放走訪動畫 */}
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
                    onChange={(e) => setSyncPlaybackEnabled(e.target.checked)}
                    className="h-3 w-3 accent-indigo-600"
                  />
                  <span>{locale === 'en' ? 'Sync Play' : '同時播放'}</span>
                </label>
                {syncPlaybackEnabled ? (
                  <>
                    <button
                      type="button"
                      onClick={() => broadcastSyncPlayback('play')}
                      className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-indigo-700"
                    >
                      ▶
                    </button>
                    <button
                      type="button"
                      onClick={() => broadcastSyncPlayback('pause')}
                      className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200"
                    >
                      ⏸
                    </button>
                    <button
                      type="button"
                      onClick={() => broadcastSyncPlayback('reset')}
                      className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200"
                    >
                      ↺
                    </button>
                  </>
                ) : null}
                </div>
              </BeginnerTip>
            </>
          ) : null}

          <span
            className="hidden h-3.5 w-px bg-slate-200 dark:bg-slate-700 sm:inline-block"
            aria-hidden="true"
          />

          {/* 工具快速切換按鈕（單視窗切換主畫面；雙視窗切換目前選中的圖一或圖二） */}
          <div className="inline-flex items-center gap-1">
            {tools.map((tool) => {
              const localized = locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
              const isSelected = activeTool?.id === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setToolForActivePane(tool.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:ring-indigo-500/50'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {localized?.name ?? tool.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 右側統一開關群組：純淨預覽 + 多圖佈局 + 深色 + 中英 + 說明書（極簡不換行） */}
        <div className="flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50/90 px-1.5 py-0.5 dark:border-slate-700 dark:bg-slate-800/90">
          <BeginnerTip
            titleZh="純淨預覽模式"
            titleEn="Clean Preview"
            descZh="一鍵隱藏所有工具面板、抽屜與圖例，留下 100% 純畫布方便簡報或截圖。"
            descEn="Hide all toolbars, drawers, and legends for a distraction-free canvas."
            align="right"
          >
            <button
              type="button"
              onClick={() => setCleanPreview((prev) => !prev)}
              aria-pressed={cleanPreview}
              title={t.cleanPreviewTitle}
              className={`rounded-full px-2 py-0.5 text-xs font-semibold transition ${
                cleanPreview
                  ? 'bg-amber-500 text-white shadow-sm hover:bg-amber-600'
                  : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cleanPreview ? `✨ ${t.cleanPreviewDisable}` : '✨'}
            </button>
          </BeginnerTip>
          <span className="h-3.5 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          <div className="relative hidden lg:block">
            <BeginnerTip
              titleZh="1～4 圖多工視窗"
              titleEn="1–4 Multi-View Layout"
              descZh="同時開啟 2、3 或 4 個獨立畫布對照不同資料結構，支援拖曳調整比例與跨視窗複製貼上。"
              descEn="Open 2, 3, or 4 panes side by side with resizable dividers and cross-pane copy/paste."
              align="right"
            >
              <button
                type="button"
                onClick={() => setLayoutMenuOpen((prev) => !prev)}
                aria-expanded={layoutMenuOpen}
                title={t.splitViewTitle}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold transition ${
                  layoutCount > 1
                    ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                    : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <LayoutGlyph count={layoutCount} />
                <span>{layoutCount}</span>
              </button>
            </BeginnerTip>
            {layoutMenuOpen ? (
              <div className="absolute right-0 top-8 z-50 flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
                {LAYOUT_CHOICES.map((count) => {
                  const selected = layoutCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleSelectLayoutCount(count)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        selected
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <LayoutGlyph count={count} />
                      <span>
                        {locale === 'en' ? `${count} View${count > 1 ? 's' : ''}` : `${count} 圖`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          <span
            className="hidden h-3.5 w-px bg-slate-200 dark:bg-slate-700 lg:inline-block"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            title={theme === 'dark' ? t.themeToLightTitle : t.themeToDarkTitle}
            className={`rounded-full px-1.5 py-0.5 text-xs font-semibold transition ${
              theme === 'dark'
                ? 'text-slate-200 hover:bg-slate-700 hover:text-white'
                : 'text-slate-700 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <span className="h-3.5 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          <button
            type="button"
            onClick={toggleLocale}
            aria-label="Switch language"
            title={t.langToggleTitle}
            className="rounded-full px-1.5 py-0.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-700"
          >
            {t.langToggleLabel}
          </button>
          <span className="h-3.5 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setHelpManualOpen(true)}
            aria-label={locale === 'en' ? 'Open user manual' : '開啟操作說明書'}
            title={locale === 'en' ? 'User Manual & Beginner Hints' : '操作說明書與新手提示開關'}
            className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-50 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/70 dark:text-indigo-200 dark:hover:bg-indigo-500"
          >
            ?
          </button>
        </div>
      </header>

      {/* 下方主體：可收合左側抽屜 + 最大化畫布工作區 */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* 側欄遮罩（點擊空白處自動收合） */}
        {sidebarOpen ? (
          <div
            className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        ) : null}

        {/* Left Sidebar: 可縮進去的抽屜式工具大廳 */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 dark:border-slate-700 dark:bg-slate-900 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Cibo Supernova
              </p>
              <h1 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                {t.appTitle}
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.appSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label={t.modalClose}
              className="rounded-lg px-2 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              ✕
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3" aria-label={t.navAriaLabel}>
            <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-400">
              {t.categoryTreesAndGraphs} ({tools.length})
            </p>
            <ul className="space-y-1.5">
              {tools.map((tool) => {
                const isActive = tool.id === activeTool?.id;
                const localizedTool = locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setToolForActivePane(tool.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                        isActive
                          ? 'border-indigo-400 bg-indigo-50 text-indigo-950 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100'
                          : 'border-slate-300 bg-slate-50/70 text-slate-950 hover:border-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold">
                          {localizedTool?.name ?? tool.name}
                        </span>
                        {tool.badge ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isActive
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {tool.badge}
                          </span>
                        ) : null}
                      </div>
                      <p
                        className={`mt-1 line-clamp-2 text-[11px] leading-relaxed ${
                          isActive
                            ? 'text-indigo-900 dark:text-indigo-200'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {localizedTool?.description ?? tool.shortDescription}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* 下載與安裝中心入口 */}
          <div className="border-t border-slate-200 p-3 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setInstallModalOpen(true);
              }}
              className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              ⬇ {t.installButton}
            </button>
          </div>
        </aside>

        {/* Main Workspace: 1 圖 / 2 圖（維持獨立列）/ 3・4 圖（單一共用 Bar + 狀態燈號） */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* 3/4 圖專用：上方單一共用控制列插槽（由目前亮燈焦點視窗透過 Portal 投射進來） */}
          {layoutCount >= 3 && !cleanPreview ? (
            <div ref={setSharedToolbarHost} className="shrink-0" />
          ) : null}

          {layoutCount === 2 ? (
            <div
              ref={splitContainerRef}
              className={`flex min-h-0 flex-1 flex-row overflow-hidden ${
                isResizingSplit ? 'select-none cursor-col-resize' : ''
              }`}
            >
              {/* 圖 1（左視窗） */}
              <section
                onPointerDownCapture={() => setActivePane('pane-1')}
                style={{
                  flexBasis:
                    maximizedPane === 'pane-1' || minimizedPanes.has('pane-2')
                      ? '100%'
                      : `${(splitRatio * 100).toFixed(2)}%`,
                }}
                className={`relative flex min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
                  maximizedPane === 'pane-2' || minimizedPanes.has('pane-1') ? 'hidden' : ''
                }`}
              >
                <div
                  className={`h-0.5 shrink-0 transition-colors ${
                    effectiveActivePane === 'pane-1' ? 'bg-indigo-500/80' : 'bg-transparent'
                  }`}
                />
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  <WorkspacePaneProvider
                    paneId="pane-1"
                    isActive={effectiveActivePane === 'pane-1'}
                    isSplitView
                    layoutCount={2}
                    cleanPreview={cleanPreview}
                    syncPlaybackSignal={syncPlaybackEnabled ? syncPlaybackSignal : null}
                  >
                    {LeftComponent ? (
                      <LeftComponent />
                    ) : (
                      <div className="flex flex-1 items-center justify-center p-8 text-slate-500">
                        {t.emptyWorkspace}
                      </div>
                    )}
                  </WorkspacePaneProvider>
                </div>
              </section>

              {/* 柔和可拖曳分隔條（減少割裂感，hover 才顯色） */}
              {!maximizedPane && minimizedPanes.size === 0 ? (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={t.splitResizeAriaLabel}
                onPointerDown={handleSplitDividerPointerDown}
                onPointerMove={handleSplitDividerPointerMove}
                onPointerUp={handleSplitDividerPointerUp}
                onPointerCancel={handleSplitDividerPointerUp}
                onDoubleClick={() => setSplitRatio(0.5)}
                className="group relative z-20 flex w-2 shrink-0 cursor-col-resize items-center justify-center bg-transparent transition-colors hover:bg-indigo-500/10"
              >
                <div
                  className={`h-full w-px transition-colors ${
                    isResizingSplit
                      ? 'bg-indigo-500/80'
                      : 'bg-slate-200/80 group-hover:bg-indigo-400/70 dark:bg-slate-700/70'
                  }`}
                />
                <div
                  className={`pointer-events-none absolute h-8 w-1 rounded-full transition-opacity ${
                    isResizingSplit
                      ? 'bg-indigo-500 opacity-100'
                      : 'bg-indigo-400/80 opacity-0 group-hover:opacity-100'
                  }`}
                />
              </div>
              ) : null}

              {/* 圖 2（右視窗） */}
              <section
                onPointerDownCapture={() => setActivePane('pane-2')}
                style={{
                  flexBasis:
                    maximizedPane === 'pane-2' || minimizedPanes.has('pane-1')
                      ? '100%'
                      : `${((1 - splitRatio) * 100).toFixed(2)}%`,
                }}
                className={`relative flex min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
                  maximizedPane === 'pane-1' || minimizedPanes.has('pane-2') ? 'hidden' : ''
                }`}
              >
                <div
                  className={`h-0.5 shrink-0 transition-colors ${
                    effectiveActivePane === 'pane-2' ? 'bg-indigo-500/80' : 'bg-transparent'
                  }`}
                />
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  <WorkspacePaneProvider
                    paneId="pane-2"
                    isActive={effectiveActivePane === 'pane-2'}
                    isSplitView
                    layoutCount={2}
                    cleanPreview={cleanPreview}
                    showCornerLegend={false}
                    syncPlaybackSignal={syncPlaybackEnabled ? syncPlaybackSignal : null}
                    initialPreset={panePresets['pane-2']}
                  >
                    {RightComponent ? (
                      <RightComponent />
                    ) : (
                      <PaneEmptyPicker
                        locale={locale}
                        paneNumber={2}
                        onSelect={(toolId, preset) => setToolForPane('pane-2', toolId, preset)}
                      />
                    )}
                  </WorkspacePaneProvider>
                </div>
              </section>
            </div>
          ) : layoutCount >= 3 ? (
            <div
              ref={(el) => {
                splitContainerRef.current = el;
                gridContainerRef.current = el;
              }}
              className={`flex min-h-0 flex-1 flex-row overflow-hidden ${
                isResizingSplit
                  ? 'select-none cursor-col-resize'
                  : isResizingRow
                    ? 'select-none cursor-row-resize'
                    : ''
              }`}
            >
              {/* 左半部：3 圖時為單一高視窗（pane-1）；4 圖時為上下可拉（pane-1 / pane-3） */}
              <div
                style={{
                  flexBasis:
                    maximizedPane === 'pane-1' ||
                    maximizedPane === 'pane-3' ||
                    (minimizedPanes.has('pane-2') &&
                      minimizedPanes.has(layoutCount === 3 ? 'pane-3' : 'pane-4'))
                      ? '100%'
                      : `${(splitRatio * 100).toFixed(2)}%`,
                }}
                className={`flex min-h-0 min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
                  maximizedPane === 'pane-2' ||
                  maximizedPane === 'pane-4' ||
                  (layoutCount === 3 && (maximizedPane === 'pane-3' || minimizedPanes.has('pane-1'))) ||
                  (layoutCount === 4 && minimizedPanes.has('pane-1') && minimizedPanes.has('pane-3'))
                    ? 'hidden'
                    : ''
                }`}
              >
                {(() => {
                  const renderGridPane = (
                    paneId: WorkspacePaneId,
                    idx: number,
                    showLegend: boolean,
                  ) => {
                    const isCurrent = effectiveActivePane === paneId;
                    const paneTool = getToolByPane(paneId);
                    const PaneComponent = paneTool?.component;
                    const localized =
                      paneTool && locale === 'en' ? TOOL_NAME_EN[paneTool.id] : undefined;
                    return (
                      <section
                        key={paneId}
                        onPointerDownCapture={() => setActivePane(paneId)}
                        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
                      >
                        {!cleanPreview ? (
                          <div className="pointer-events-none absolute left-2.5 top-2 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
                            <span
                              className={`h-2 w-2 rounded-full transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                                  : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                            />
                            <span>{locale === 'en' ? `View ${idx + 1}` : `圖 ${idx + 1}`}</span>
                            <span className="font-normal text-slate-400">·</span>
                            <span className="font-medium text-slate-500 dark:text-slate-400">
                              {localized?.name ?? paneTool?.name}
                            </span>
                          </div>
                        ) : null}
                        <WorkspacePaneProvider
                          paneId={paneId}
                          isActive={isCurrent}
                          isSplitView
                          layoutCount={layoutCount}
                          cleanPreview={cleanPreview}
                          showCornerLegend={showLegend}
                          sharedToolbarHost={sharedToolbarHost}
                          syncPlaybackSignal={syncPlaybackEnabled ? syncPlaybackSignal : null}
                          initialPreset={panePresets[paneId]}
                        >
                          {PaneComponent ? (
                            <PaneComponent />
                          ) : (
                            <PaneEmptyPicker
                              locale={locale}
                              paneNumber={idx + 1}
                              onSelect={(toolId, preset) => setToolForPane(paneId, toolId, preset)}
                            />
                          )}
                        </WorkspacePaneProvider>
                      </section>
                    );
                  };

                  if (layoutCount === 3) {
                    return renderGridPane('pane-1', 0, true);
                  }
                  return (
                    <>
                      <div
                        style={{
                          flexBasis:
                            maximizedPane === 'pane-1' || minimizedPanes.has('pane-3')
                              ? '100%'
                              : `${(rowRatio * 100).toFixed(2)}%`,
                        }}
                        className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                          maximizedPane === 'pane-3' || minimizedPanes.has('pane-1') ? 'hidden' : ''
                        }`}
                      >
                        {renderGridPane('pane-1', 0, false)}
                      </div>
                      <div
                        role="separator"
                        aria-orientation="horizontal"
                        onPointerDown={handleRowDividerPointerDown}
                        onPointerMove={handleRowDividerPointerMove}
                        onPointerUp={handleRowDividerPointerUp}
                        onPointerCancel={handleRowDividerPointerUp}
                        onDoubleClick={() => setRowRatio(0.5)}
                        className="group relative z-20 flex h-2 shrink-0 cursor-row-resize items-center justify-center bg-transparent transition-colors hover:bg-indigo-500/10"
                      >
                        <div
                          className={`h-px w-full transition-colors ${
                            isResizingRow
                              ? 'bg-indigo-500/80'
                              : 'bg-slate-200/80 group-hover:bg-indigo-400/70 dark:bg-slate-700/70'
                          }`}
                        />
                        <div
                          className={`pointer-events-none absolute h-1 w-8 rounded-full transition-opacity ${
                            isResizingRow
                              ? 'bg-indigo-500 opacity-100'
                              : 'bg-indigo-400/80 opacity-0 group-hover:opacity-100'
                          }`}
                        />
                      </div>
                      <div
                        style={{
                          flexBasis:
                            maximizedPane === 'pane-3' || minimizedPanes.has('pane-1')
                              ? '100%'
                              : `${((1 - rowRatio) * 100).toFixed(2)}%`,
                        }}
                        className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                          maximizedPane === 'pane-1' || minimizedPanes.has('pane-3') ? 'hidden' : ''
                        }`}
                      >
                        {renderGridPane('pane-3', 2, true)}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* 中央左右可拖曳分隔條 */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={t.splitResizeAriaLabel}
                onPointerDown={handleSplitDividerPointerDown}
                onPointerMove={handleSplitDividerPointerMove}
                onPointerUp={handleSplitDividerPointerUp}
                onPointerCancel={handleSplitDividerPointerUp}
                onDoubleClick={() => setSplitRatio(0.5)}
                className="group relative z-20 flex w-2 shrink-0 cursor-col-resize items-center justify-center bg-transparent transition-colors hover:bg-indigo-500/10"
              >
                <div
                  className={`h-full w-px transition-colors ${
                    isResizingSplit
                      ? 'bg-indigo-500/80'
                      : 'bg-slate-200/80 group-hover:bg-indigo-400/70 dark:bg-slate-700/70'
                  }`}
                />
                <div
                  className={`pointer-events-none absolute h-8 w-1 rounded-full transition-opacity ${
                    isResizingSplit
                      ? 'bg-indigo-500 opacity-100'
                      : 'bg-indigo-400/80 opacity-0 group-hover:opacity-100'
                  }`}
                />
              </div>

              {/* 右半部：上下可拖曳（3 圖為 pane-2 / pane-3；4 圖為 pane-2 / pane-4） */}
              <div
                style={{
                  flexBasis:
                    maximizedPane === 'pane-2' ||
                    maximizedPane === 'pane-4' ||
                    (layoutCount === 3 && (maximizedPane === 'pane-3' || minimizedPanes.has('pane-1'))) ||
                    (layoutCount === 4 && minimizedPanes.has('pane-1') && minimizedPanes.has('pane-3'))
                      ? '100%'
                      : `${((1 - splitRatio) * 100).toFixed(2)}%`,
                }}
                className={`flex min-h-0 min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
                  maximizedPane === 'pane-1' ||
                  (layoutCount === 4 && maximizedPane === 'pane-3') ||
                  (minimizedPanes.has('pane-2') &&
                    minimizedPanes.has(layoutCount === 3 ? 'pane-3' : 'pane-4'))
                    ? 'hidden'
                    : ''
                }`}
              >
                {(() => {
                  const topPaneId: WorkspacePaneId = 'pane-2';
                  const bottomPaneId: WorkspacePaneId = layoutCount === 3 ? 'pane-3' : 'pane-4';
                  const bottomIdx = layoutCount === 3 ? 2 : 3;

                  const renderRightPane = (paneId: WorkspacePaneId, idx: number) => {
                    const isCurrent = effectiveActivePane === paneId;
                    const paneTool = getToolByPane(paneId);
                    const PaneComponent = paneTool?.component;
                    const localized =
                      paneTool && locale === 'en' ? TOOL_NAME_EN[paneTool.id] : undefined;
                    return (
                      <section
                        key={paneId}
                        onPointerDownCapture={() => setActivePane(paneId)}
                        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
                      >
                        {!cleanPreview ? (
                          <div className="pointer-events-none absolute left-2.5 top-2 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
                            <span
                              className={`h-2 w-2 rounded-full transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                                  : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                            />
                            <span>{locale === 'en' ? `View ${idx + 1}` : `圖 ${idx + 1}`}</span>
                            <span className="font-normal text-slate-400">·</span>
                            <span className="font-medium text-slate-500 dark:text-slate-400">
                              {localized?.name ?? paneTool?.name}
                            </span>
                          </div>
                        ) : null}
                        <WorkspacePaneProvider
                          paneId={paneId}
                          isActive={isCurrent}
                          isSplitView
                          layoutCount={layoutCount}
                          cleanPreview={cleanPreview}
                          showCornerLegend={false}
                          sharedToolbarHost={sharedToolbarHost}
                          syncPlaybackSignal={syncPlaybackEnabled ? syncPlaybackSignal : null}
                          initialPreset={panePresets[paneId]}
                        >
                          {PaneComponent ? (
                            <PaneComponent />
                          ) : (
                            <PaneEmptyPicker
                              locale={locale}
                              paneNumber={idx + 1}
                              onSelect={(toolId, preset) => setToolForPane(paneId, toolId, preset)}
                            />
                          )}
                        </WorkspacePaneProvider>
                      </section>
                    );
                  };

                  return (
                    <>
                      <div
                        style={{
                          flexBasis:
                            maximizedPane === topPaneId || minimizedPanes.has(bottomPaneId)
                              ? '100%'
                              : `${(rowRatio * 100).toFixed(2)}%`,
                        }}
                        className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                          maximizedPane === bottomPaneId || minimizedPanes.has(topPaneId)
                            ? 'hidden'
                            : ''
                        }`}
                      >
                        {renderRightPane(topPaneId, 1)}
                      </div>
                      <div
                        role="separator"
                        aria-orientation="horizontal"
                        onPointerDown={handleRowDividerPointerDown}
                        onPointerMove={handleRowDividerPointerMove}
                        onPointerUp={handleRowDividerPointerUp}
                        onPointerCancel={handleRowDividerPointerUp}
                        onDoubleClick={() => setRowRatio(0.5)}
                        className="group relative z-20 flex h-2 shrink-0 cursor-row-resize items-center justify-center bg-transparent transition-colors hover:bg-indigo-500/10"
                      >
                        <div
                          className={`h-px w-full transition-colors ${
                            isResizingRow
                              ? 'bg-indigo-500/80'
                              : 'bg-slate-200/80 group-hover:bg-indigo-400/70 dark:bg-slate-700/70'
                          }`}
                        />
                        <div
                          className={`pointer-events-none absolute h-1 w-8 rounded-full transition-opacity ${
                            isResizingRow
                              ? 'bg-indigo-500 opacity-100'
                              : 'bg-indigo-400/80 opacity-0 group-hover:opacity-100'
                          }`}
                        />
                      </div>
                      <div
                        style={{
                          flexBasis:
                            maximizedPane === bottomPaneId || minimizedPanes.has(topPaneId)
                              ? '100%'
                              : `${((1 - rowRatio) * 100).toFixed(2)}%`,
                        }}
                        className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                          maximizedPane === topPaneId || minimizedPanes.has(bottomPaneId)
                            ? 'hidden'
                            : ''
                        }`}
                      >
                        {renderRightPane(bottomPaneId, bottomIdx)}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          ) : (
            <WorkspacePaneProvider
              paneId="pane-1"
              isActive
              isSplitView={false}
              layoutCount={1}
              cleanPreview={cleanPreview}
            >
              {LeftComponent ? (
                <LeftComponent />
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-slate-500">
                  {t.emptyWorkspace}
                </div>
              )}
            </WorkspacePaneProvider>
          )}
        </main>
      </div>

      {/* 三合一安裝下載中心彈窗 */}
      {installModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.modalAriaLabel}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setInstallModalOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setInstallModalOpen(false);
            }
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {t.modalTitle}
                  </h2>
                  {isDesktopApp ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {t.modalDesktopBadge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {t.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                className="shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                {t.modalClose}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {platformDownloads.map((item) => {
                const isPrimary = item.id === 'pwa';
                const isAvailable = item.availability === 'available';
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl p-4 ${
                      isPrimary
                        ? 'border-2 border-indigo-200 bg-indigo-50/40'
                        : isAvailable
                          ? 'border border-emerald-200 bg-emerald-50/30'
                          : 'border border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isPrimary
                            ? 'bg-indigo-600 text-white'
                            : isAvailable
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                      <h3 className="mt-2 text-sm font-bold text-slate-900">{item.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePlatformAction(item)}
                      className={`mt-4 w-full rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        isPrimary
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : isAvailable
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.actionLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <span className="font-semibold text-slate-700">{t.modalFutureLabel}</span>
              {FUTURE_PLATFORMS.map((fp) => (
                <span
                  key={fp.id}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600"
                >
                  {fp.label} ({fp.format})
                </span>
              ))}
            </div>

            {installTip ? (
              <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/90 dark:text-white">
                {installTip}
              </div>
            ) : null}

            <div className="mt-3 text-right">
              <a
                href={RELEASES_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-300"
              >
                {t.modalReleasesLink}
              </a>
            </div>
          </div>
        </div>
      ) : null}

      <HelpManualModal open={helpManualOpen} onClose={() => setHelpManualOpen(false)} />
    </div>
  );
}
