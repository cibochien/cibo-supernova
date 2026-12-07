import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  FUTURE_PLATFORMS,
  getPlatformDownloads,
  isRunningInTauriDesktop,
  RELEASES_PAGE_URL,
  type PlatformDownloadItem,
} from './downloads';
import { BeginnerTip } from './BeginnerTip';
import { ButtonLabModal } from './ButtonLabModal';
import { ExportStudioModal, type ExportPaneEntry } from './ExportStudioModal';
import { HelpManualModal } from './HelpManualModal';
import { PlayPauseButton } from './PlayPauseButton';
import { SettingsModal } from './SettingsModal';
import { SHELL_MESSAGES, TOOL_NAME_EN } from './i18n';
import { PaneEmptyPicker } from './PaneEmptyPicker';
import { usePreferences, type UiSkin } from './preferences';
import { playLayeredUiSound, type UiSoundLayer } from './sound';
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
  const { theme, locale, uiSkin, toggleTheme, toggleLocale, setUiSkin } = usePreferences();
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
  const [layoutHoverPreview, setLayoutHoverPreview] = useState<WorkspaceLayoutCount | null>(null);
  const layoutCycleTimerRef = useRef<number | null>(null);
  const [cleanPreview, setCleanPreview] = useState<boolean>(false);
  const [activePane, setActivePane] = useState<WorkspacePaneId>('pane-1');
  const [maximizedPane, setMaximizedPane] = useState<WorkspacePaneId | null>(null);
  const [minimizedPanes, setMinimizedPanes] = useState<ReadonlySet<WorkspacePaneId>>(
    () => new Set(),
  );
  const [syncPlaybackEnabled, setSyncPlaybackEnabled] = useState<boolean>(false);
  const [syncPlaying, setSyncPlaying] = useState<boolean>(false);
  const [syncResetSpinSeq, setSyncResetSpinSeq] = useState<number>(0);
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
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [buttonLabOpen, setButtonLabOpen] = useState<boolean>(false);
  const [exportStudioOpen, setExportStudioOpen] = useState<boolean>(false);
  const [themeCurtain, setThemeCurtain] = useState<{
    readonly kind: 'sunrise' | 'nightfall';
    readonly seq: number;
  } | null>(null);
  const themeCurtainTimerRef = useRef<number | null>(null);
  const [installTip, setInstallTip] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // 卸載時清理計時器與 rAF，防止殘留非同步回呼（空間與資源零洩漏）
  useEffect(() => {
    return () => {
      if (splitRafRef.current !== null) cancelAnimationFrame(splitRafRef.current);
      if (rowRafRef.current !== null) cancelAnimationFrame(rowRafRef.current);
      if (themeCurtainTimerRef.current !== null) window.clearTimeout(themeCurtainTimerRef.current);
      if (layoutCycleTimerRef.current !== null) window.clearInterval(layoutCycleTimerRef.current);
    };
  }, []);

  const startLayoutHoverCycle = () => {
    if (layoutCycleTimerRef.current !== null) return;
    let next = ((layoutCount % 4) + 1) as WorkspaceLayoutCount;
    setLayoutHoverPreview(next);
    layoutCycleTimerRef.current = window.setInterval(() => {
      next = ((next % 4) + 1) as WorkspaceLayoutCount;
      setLayoutHoverPreview(next);
    }, 420);
  };

  const stopLayoutHoverCycle = () => {
    if (layoutCycleTimerRef.current !== null) {
      window.clearInterval(layoutCycleTimerRef.current);
      layoutCycleTimerRef.current = null;
    }
    setLayoutHoverPreview(null);
  };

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
    setSyncPlaying(action === 'play');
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

  const handleToggleThemeWithCurtain = () => {
    const nextKind: 'sunrise' | 'nightfall' = theme === 'dark' ? 'sunrise' : 'nightfall';
    setThemeCurtain((prev) => ({ kind: nextKind, seq: (prev?.seq ?? 0) + 1 }));
    if (themeCurtainTimerRef.current !== null) {
      window.clearTimeout(themeCurtainTimerRef.current);
    }
    themeCurtainTimerRef.current = window.setTimeout(() => {
      setThemeCurtain(null);
      themeCurtainTimerRef.current = null;
    }, 650);
    toggleTheme();
  };

  const handleGlobalLayeredSound = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const interactive = target.closest('button, input[type="checkbox"]');
    if (!interactive) return;

    // 液態玻璃按鍵＋整顆玻璃膠囊彈性果凍回彈觸發（純 DOM class 重置，零 React 重繪 O(1)）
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
  };

  // 全域液態玻璃光線追蹤：拖曳中直接略過；移動時直接更新 --lg-x / --lg-y CSS 變數，零 React 重繪、120fps O(1)
  const handleGlobalGlassLight = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.buttons !== 0) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const glass = target.closest('.liquid-glass');
    if (!(glass instanceof HTMLElement)) return;
    const rect = glass.getBoundingClientRect();
    glass.style.setProperty('--lg-x', `${(event.clientX - rect.left).toFixed(1)}px`);
    glass.style.setProperty('--lg-y', `${(event.clientY - rect.top).toFixed(1)}px`);
  };

  return (
    <div
      onClickCapture={handleGlobalLayeredSound}
      onPointerMove={handleGlobalGlassLight}
      className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-100 text-slate-900"
    >
      {/* 最上方統一單一控制 Bar：左側欄收合 + 圖一/圖二切換 + 工具切換 + 雙視窗/深色/中英（永不遮擋畫布） */}
      <header
        data-sound-layer="shell"
        className="z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-1.5 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
      >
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
                    <PlayPauseButton
                      compact
                      isPlaying={syncPlaying}
                      labelPlay={locale === 'en' ? 'Play All' : '全部播放'}
                      labelPause={locale === 'en' ? 'Pause All' : '全部暫停'}
                      onClick={() => broadcastSyncPlayback(syncPlaying ? 'pause' : 'play')}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSyncResetSpinSeq((s) => s + 1);
                        broadcastSyncPlayback('reset');
                      }}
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

          <span
            className="hidden h-3.5 w-px bg-slate-200 dark:bg-slate-700 sm:inline-block"
            aria-hidden="true"
          />

          {/* 工具快速切換按鈕（單視窗切換主畫面；多視窗切換目前選中的焦點視窗） */}
          <div className="inline-flex items-center gap-1">
            {tools.map((tool) => {
              const localized = locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
              const isSelected = activeTool?.id === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setToolForActivePane(tool.id)}
                  className={`btn-craft-linear rounded-lg border px-2.5 py-1 text-xs font-semibold ${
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
        </div>

        {/* 右側統一開關群組：Apple 液態玻璃膠囊（經典保留 Emoji / 現代主題採幾何細線 SVG + 專屬 Hover 微互動） */}
        <div className="liquid-glass flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5">
          {/* 純淨預覽：靠近冒出閃爍小星星 */}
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
              aria-label={cleanPreview ? t.cleanPreviewDisable : t.cleanPreviewEnable}
              title={t.cleanPreviewTitle}
              className={`group/spark liquid-glass-btn relative inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                cleanPreview
                  ? 'bg-amber-500 text-white shadow-sm hover:bg-amber-600'
                  : 'text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10'
              }`}
            >
              <span aria-hidden="true" className="micro-particle-1 absolute left-1 top-0 text-[9px] text-amber-400">
                ✦
              </span>
              <span aria-hidden="true" className="micro-particle-2 absolute right-0.5 top-0 text-[8px] text-amber-300">
                ✧
              </span>
              {uiSkin === 'default' ? (
                <span aria-hidden="true">✨</span>
              ) : (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 1.5 8.3 5.2 12 6.5 8.3 7.8 7 11.5 5.7 7.8 2 6.5 5.7 5.2 7 1.5Z" />
                </svg>
              )}
              {cleanPreview ? <span>{t.cleanPreviewDisable}</span> : null}
            </button>
          </BeginnerTip>
          <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />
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
                onClick={() => {
                  stopLayoutHoverCycle();
                  setLayoutMenuOpen((prev) => !prev);
                }}
                onMouseEnter={startLayoutHoverCycle}
                onMouseLeave={stopLayoutHoverCycle}
                aria-expanded={layoutMenuOpen}
                title={t.splitViewTitle}
                className={`liquid-glass-btn inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  layoutCount > 1
                    ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10'
                }`}
              >
                <span
                  key={layoutHoverPreview ?? layoutCount}
                  className="animate-layout-glyph-pop inline-flex items-center gap-1"
                >
                  <LayoutGlyph count={layoutHoverPreview ?? layoutCount} />
                  <span className="font-mono">{layoutHoverPreview ?? layoutCount}</span>
                </span>
              </button>
            </BeginnerTip>
            {layoutMenuOpen ? (
              <div className="animate-modal-spring absolute right-0 top-8 z-50 flex items-center gap-1 rounded-xl border border-zinc-200 bg-white/95 p-1.5 shadow-lg backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95">
                {LAYOUT_CHOICES.map((count) => {
                  const selected = layoutCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleSelectLayoutCount(count)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        selected
                          ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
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
            className="hidden h-3.5 w-px bg-zinc-300/70 dark:bg-white/15 lg:inline-block"
            aria-hidden="true"
          />
          {/* 太陽 ↔ 月亮：靠近預覽變換成下一個天體 */}
          <button
            type="button"
            onClick={handleToggleThemeWithCurtain}
            aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            title={theme === 'dark' ? t.themeToLightTitle : t.themeToDarkTitle}
            className="group/theme liquid-glass-btn relative flex h-5 w-5 items-center justify-center rounded-full text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
          >
            <span className="theme-glyph-curr absolute flex items-center justify-center">
              {uiSkin === 'default' ? (
                <span aria-hidden="true">{theme === 'dark' ? '🌙' : '☀️'}</span>
              ) : theme === 'dark' ? (
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11.6 8.6A4.8 4.8 0 0 1 5.4 2.4a4.9 4.9 0 1 0 6.2 6.2Z" />
                </svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <circle cx="7" cy="7" r="2.6" />
                  <path d="M7 1.5v1.3M7 11.2v1.3M1.5 7h1.3M11.2 7h1.3M3.1 3.1l.9.9M10 10l.9.9M10.9 3.1l-.9.9M4 10l-.9.9" />
                </svg>
              )}
            </span>
            <span className="theme-glyph-next absolute flex items-center justify-center">
              {uiSkin === 'default' ? (
                <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
              ) : theme === 'dark' ? (
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="text-amber-400">
                  <circle cx="7" cy="7" r="2.6" />
                  <path d="M7 1.5v1.3M7 11.2v1.3M1.5 7h1.3M11.2 7h1.3M3.1 3.1l.9.9M10 10l.9.9M10.9 3.1l-.9.9M4 10l-.9.9" />
                </svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-indigo-500">
                  <path d="M11.6 8.6A4.8 4.8 0 0 1 5.4 2.4a4.9 4.9 0 1 0 6.2 6.2Z" />
                </svg>
              )}
            </span>
          </button>
          <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />
          {/* 語言切換：靠近 EN 翻轉冒出中文（反之亦然） */}
          <button
            type="button"
            onClick={toggleLocale}
            aria-label="Switch language"
            title={t.langToggleTitle}
            className="group/lang liquid-glass-btn relative inline-flex h-5 min-w-[2.2rem] items-center justify-center overflow-hidden rounded-full px-1.5 font-mono text-[11px] font-bold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
          >
            <span className="lang-curr inline-flex items-center gap-0.5">
              {uiSkin === 'default' ? <span aria-hidden="true">🌐</span> : null}
              <span>{locale === 'en' ? 'EN' : '繁中'}</span>
            </span>
            <span aria-hidden="true" className="lang-next absolute inset-0 flex items-center justify-center">
              {locale === 'en' ? '中文' : 'EN'}
            </span>
          </button>
          <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />
          {/* 下載匯出：靠近箭頭向下點頭滑動 */}
          <button
            type="button"
            onClick={() => setExportStudioOpen(true)}
            aria-label={locale === 'en' ? 'Export images' : '匯出圖片'}
            title={locale === 'en' ? 'Export selected views (PNG / SVG)' : '統一匯出圖片（可勾選多個頁面）'}
            className="group/dl liquid-glass-btn flex h-5 items-center gap-1 rounded-full px-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
          >
            {uiSkin === 'default' ? (
              <span aria-hidden="true" className="dl-arrow-part inline-block">
                📥
              </span>
            ) : (
              <svg
                width="12"
                height="12"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path className="dl-arrow-part" d="M7 2v7.2M4.2 6.5 7 9.3l2.8-2.8" />
                <path d="M2.5 11.8h9" />
              </svg>
            )}
          </button>
          <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />
          {/* 說明書問號：靠近冒出小問號 */}
          <button
            type="button"
            onClick={() => setHelpManualOpen(true)}
            aria-label={locale === 'en' ? 'Open user manual' : '開啟操作說明書'}
            title={locale === 'en' ? 'User Manual & Beginner Hints' : '操作說明書與新手提示開關'}
            className="group/help liquid-glass-btn relative flex h-5 w-5 items-center justify-center rounded-full font-mono text-xs font-extrabold text-zinc-800 hover:bg-zinc-900/10 dark:text-zinc-100 dark:hover:bg-white/15"
          >
            <span aria-hidden="true" className="micro-particle-1 absolute left-0 top-0 font-mono text-[9px] font-bold text-zinc-500 dark:text-zinc-300">
              ?
            </span>
            <span aria-hidden="true" className="micro-particle-2 absolute right-0 top-0 font-mono text-[8px] font-bold text-zinc-400 dark:text-zinc-400">
              ?
            </span>
            {uiSkin === 'default' ? <span aria-hidden="true">❓</span> : '?'}
          </button>
          <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />
          {/* 設定齒輪：靠近旋轉 */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={locale === 'en' ? 'Settings' : '設定'}
            title={locale === 'en' ? 'Settings & Developer Options' : '系統設定（含開發人員選項）'}
            className="group/gear liquid-glass-btn flex h-5 w-5 items-center justify-center rounded-full text-zinc-800 hover:bg-zinc-900/10 dark:text-zinc-100 dark:hover:bg-white/15"
          >
            {uiSkin === 'default' ? (
              <span aria-hidden="true" className="gear-spin-icon inline-block">
                ⚙️
              </span>
            ) : (
              <svg
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="gear-spin-icon"
              >
                <circle cx="8" cy="8" r="2.3" />
                <path d="M13.2 9.5a1.2 1.2 0 0 0 .2 1.3l.04.04a1.4 1.4 0 1 1-2 2l-.04-.04a1.2 1.2 0 0 0-1.3-.2 1.2 1.2 0 0 0-.7 1.1v.12a1.4 1.4 0 1 1-2.8 0v-.06a1.2 1.2 0 0 0-.8-1.1 1.2 1.2 0 0 0-1.3.2l-.04.04a1.4 1.4 0 1 1-2-2l.04-.04a1.2 1.2 0 0 0 .2-1.3 1.2 1.2 0 0 0-1.1-.7H2.1a1.4 1.4 0 1 1 0-2.8h.06a1.2 1.2 0 0 0 1.1-.8 1.2 1.2 0 0 0-.2-1.3l-.04-.04a1.4 1.4 0 1 1 2-2l.04.04a1.2 1.2 0 0 0 1.3.2h.05a1.2 1.2 0 0 0 .7-1.1V2.1a1.4 1.4 0 1 1 2.8 0v.06a1.2 1.2 0 0 0 .7 1.1 1.2 1.2 0 0 0 1.3-.2l.04-.04a1.4 1.4 0 1 1 2 2l-.04.04a1.2 1.2 0 0 0-.2 1.3v.05a1.2 1.2 0 0 0 1.1.7h.12a1.4 1.4 0 1 1 0 2.8h-.06a1.2 1.2 0 0 0-1.1.7Z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* 下方主體：可收合左側抽屜 + 最大化畫布工作區 */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* 側欄遮罩（淡入淡出，點擊空白處自動收合） */}
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className={`fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px] transition-opacity duration-300 ${
            sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        />

        {/* Left Sidebar: 可縮進去的抽屜式工具大廳（絲滑彈簧過渡） */}
        <aside
          data-sound-layer="shell"
          style={{ transitionTimingFunction: 'var(--ease-snappy)' }}
          className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 dark:border-slate-700 dark:bg-slate-900 ${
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

          {/* 四種視覺主題選擇（同步相容淺色／深色黑白切換） */}
          <div
            data-sound-layer="tab"
            className="border-t border-slate-200 px-3 py-2.5 dark:border-slate-700"
          >
            <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {locale === 'en' ? 'Visual Theme (Light / Dark Ready)' : '介面視覺主題（相容深淺色切換）'}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'default', zh: '經典 Slate', en: 'Classic' },
                  { id: 'apple', zh: 'Apple 紙白', en: 'Apple Paper' },
                  { id: 'geist', zh: 'Linear 極致', en: 'Linear Geist' },
                  { id: 'swiss', zh: 'Swiss 工業', en: 'Swiss Orange' },
                ] as ReadonlyArray<{ readonly id: UiSkin; readonly zh: string; readonly en: string }>
              ).map((skin) => (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => setUiSkin(skin.id)}
                  className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition ${
                    uiSkin === skin.id
                      ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {locale === 'en' ? skin.en : skin.zh}
                </button>
              ))}
            </div>
          </div>

          {/* 下載與安裝中心入口（C. 慢速浮光掠影）+ 設計實驗室收納入口 */}
          <div className="space-y-1.5 border-t border-slate-200 p-3 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setInstallModalOpen(true);
              }}
              className="btn-craft-sheen flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 2v7.2M4.2 6.5 7 9.3l2.8-2.8M2.5 11.8h9" />
              </svg>
              <span>{t.installButton}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setSettingsOpen(true);
              }}
              className="group/gear flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-transparent px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="gear-spin-icon">
                <circle cx="8" cy="8" r="2.3" />
                <path d="M13.2 9.5a1.2 1.2 0 0 0 .2 1.3l.04.04a1.4 1.4 0 1 1-2 2l-.04-.04a1.2 1.2 0 0 0-1.3-.2 1.2 1.2 0 0 0-.7 1.1v.12a1.4 1.4 0 1 1-2.8 0v-.06a1.2 1.2 0 0 0-.8-1.1 1.2 1.2 0 0 0-1.3.2l-.04.04a1.4 1.4 0 1 1-2-2l.04-.04a1.2 1.2 0 0 0 .2-1.3 1.2 1.2 0 0 0-1.1-.7H2.1a1.4 1.4 0 1 1 0-2.8h.06a1.2 1.2 0 0 0 1.1-.8 1.2 1.2 0 0 0-.2-1.3l-.04-.04a1.4 1.4 0 1 1 2-2l.04.04a1.2 1.2 0 0 0 1.3.2h.05a1.2 1.2 0 0 0 .7-1.1V2.1a1.4 1.4 0 1 1 2.8 0v.06a1.2 1.2 0 0 0 .7 1.1 1.2 1.2 0 0 0 1.3-.2l.04-.04a1.4 1.4 0 1 1 2 2l-.04.04a1.2 1.2 0 0 0-.2 1.3v.05a1.2 1.2 0 0 0 1.1.7h.12a1.4 1.4 0 1 1 0 2.8h-.06a1.2 1.2 0 0 0-1.1.7Z" />
              </svg>
              <span>{locale === 'en' ? 'Settings' : '系統設定'}</span>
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
                data-export-pane="pane-1"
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
                data-export-pane="pane-2"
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
                        data-export-pane={paneId}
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
                        data-export-pane={paneId}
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
            <div data-export-pane="pane-1" className="flex min-h-0 flex-1 flex-col overflow-hidden">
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
            </div>
          )}
        </main>
      </div>

      {/* 三合一安裝下載中心彈窗 */}
      {installModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.modalAriaLabel}
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setInstallModalOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setInstallModalOpen(false);
            }
          }}
        >
          <div
            className="animate-modal-spring max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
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
                    className={`liquid-glass-soft flex flex-col justify-between rounded-2xl p-4 ${
                      isPrimary ? 'ring-1 ring-zinc-900/20 dark:ring-zinc-100/20' : ''
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          isPrimary
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                            : isAvailable
                              ? 'bg-emerald-600/90 text-white'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                      <h3 className="mt-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {item.description}
                      </p>
                    </div>
                    {item.id !== 'pwa' && item.downloadUrl && isAvailable ? (
                      <a
                        href={item.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          const targetName = item.filename ?? item.name;
                          setInstallTip(
                            item.note
                              ? `${t.downloadStartedPrefix} ${targetName}. ${item.note}`
                              : `${t.downloadStartedPrefix} ${targetName}.`,
                          );
                        }}
                        className="btn-craft-linear mt-4 block w-full rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                      >
                        {item.actionLabel}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handlePlatformAction(item)}
                        className={`mt-4 w-full rounded-lg px-3 py-2 text-xs font-semibold ${
                          isPrimary
                            ? 'btn-craft-sheen bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white'
                            : 'btn-craft-linear border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {item.actionLabel}
                      </button>
                    )}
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

      {/* 破曉日光降下 / 夜幕降臨 全畫面柔光過場（純 GPU，不擋點擊） */}
      {themeCurtain ? (
        <div
          key={themeCurtain.seq}
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[80] ${
            themeCurtain.kind === 'sunrise'
              ? 'theme-curtain-sunrise'
              : 'theme-curtain-nightfall'
          }`}
        />
      ) : null}

      <HelpManualModal open={helpManualOpen} onClose={() => setHelpManualOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenButtonLab={() => setButtonLabOpen(true)}
      />
      <ButtonLabModal open={buttonLabOpen} onClose={() => setButtonLabOpen(false)} />
      {exportStudioOpen ? (
        <ExportStudioModal
          open={exportStudioOpen}
          onClose={() => setExportStudioOpen(false)}
          panes={visiblePaneIds.map((paneId, idx): ExportPaneEntry => {
            const tool = getToolByPane(paneId);
            const localized = tool && locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
            return {
              paneId,
              index: idx + 1,
              toolId: tool?.id ?? null,
              toolName: tool ? (localized?.name ?? tool.name) : null,
              isActive: effectiveActivePane === paneId,
            };
          })}
        />
      ) : null}
    </div>
  );
}
