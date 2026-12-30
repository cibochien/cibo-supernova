import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { ToolDefinition } from '../types';
import type {
  SyncPlaybackSignal,
  WorkspaceLayoutCount,
  WorkspacePaneId,
} from '../workspacePane';

export const ALL_PANE_IDS: readonly WorkspacePaneId[] = ['pane-1', 'pane-2', 'pane-3', 'pane-4'];
export const LAYOUT_CHOICES: readonly WorkspaceLayoutCount[] = [1, 2, 3, 4];

export function useWorkspaceLayout(tools: readonly ToolDefinition[]) {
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

  useEffect(() => {
    return () => {
      if (splitRafRef.current !== null) cancelAnimationFrame(splitRafRef.current);
      if (rowRafRef.current !== null) cancelAnimationFrame(rowRafRef.current);
      if (layoutCycleTimerRef.current !== null) window.clearInterval(layoutCycleTimerRef.current);
    };
  }, []);

  // 智慧懶啟動預熱：非 Lite 模式下於首屏閒置期背景預載其餘工具 Chunk，達成首屏秒開＋切頁零等待
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.documentElement.dataset.perfMode === 'lite') return;
    const runPreload = () => {
      for (const tool of tools) {
        tool.preload?.();
      }
    };
    const ric = (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }).requestIdleCallback;
    const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    if (typeof ric === 'function') {
      const idleId = ric(runPreload, { timeout: 2200 });
      return () => cic?.(idleId);
    }
    const timerId = window.setTimeout(runPreload, 1600);
    return () => window.clearTimeout(timerId);
  }, [tools]);

  const startLayoutHoverCycle = () => {
    if (layoutCycleTimerRef.current !== null) return;
    let next = ((layoutCount % 4) + 1) as WorkspaceLayoutCount;
    setLayoutHoverPreview(next);
    layoutCycleTimerRef.current = window.setInterval(() => {
      next = ((next % 4) + 1) as WorkspaceLayoutCount;
      setLayoutHoverPreview(next);
    }, 850);
  };

  const stopLayoutHoverCycle = () => {
    if (layoutCycleTimerRef.current !== null) {
      window.clearInterval(layoutCycleTimerRef.current);
      layoutCycleTimerRef.current = null;
    }
    setLayoutHoverPreview(null);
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
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizingSplit(true);
  };

  const handleSplitDividerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isResizingSplit) return;
    const container = splitContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const nextRatio = Math.min(0.75, Math.max(0.25, (event.clientX - rect.left) / rect.width));
    if (splitRafRef.current !== null) cancelAnimationFrame(splitRafRef.current);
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
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizingRow(true);
  };

  const handleRowDividerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isResizingRow) return;
    const container = gridContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.height <= 0) return;
    const nextRatio = Math.min(0.75, Math.max(0.25, (event.clientY - rect.top) / rect.height));
    if (rowRafRef.current !== null) cancelAnimationFrame(rowRafRef.current);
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

  return {
    panePresets,
    layoutCount,
    layoutMenuOpen,
    setLayoutMenuOpen,
    layoutHoverPreview,
    startLayoutHoverCycle,
    stopLayoutHoverCycle,
    cleanPreview,
    setCleanPreview,
    activePane,
    setActivePane,
    effectiveActivePane,
    visiblePaneIds,
    activeTool,
    getToolByPane,
    setToolForPane,
    setToolForActivePane,
    handleSelectLayoutCount,
    maximizedPane,
    setMaximizedPane,
    minimizedPanes,
    toggleMaximizePane,
    toggleMinimizePane,
    syncPlaybackEnabled,
    setSyncPlaybackEnabled,
    syncPlaying,
    syncResetSpinSeq,
    setSyncResetSpinSeq,
    syncPlaybackSignal,
    broadcastSyncPlayback,
    sharedToolbarHost,
    setSharedToolbarHost,
    splitRatio,
    setSplitRatio,
    rowRatio,
    setRowRatio,
    isResizingSplit,
    isResizingRow,
    splitContainerRef,
    gridContainerRef,
    handleSplitDividerPointerDown,
    handleSplitDividerPointerMove,
    handleSplitDividerPointerUp,
    handleRowDividerPointerDown,
    handleRowDividerPointerMove,
    handleRowDividerPointerUp,
  };
}
