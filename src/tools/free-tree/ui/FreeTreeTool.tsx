import type { PointerEvent as ReactPointerEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BeginnerTip } from '../../../shell/BeginnerTip';
import { CanvasLegendBox } from '../../../shell/CanvasLegendBox';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import { HoldToClearButton } from '../../../shell/HoldToClearButton';
import { RuleViolationBanner } from '../../../shell/RuleViolationBanner';
import {
  AppleGlassNodeOrb,
  AppleLiquidRipple,
  clipLineToCircleBoundary,
  NodeHoldHintPill,
  NodeLongPressRing,
  SwissHoverGearRing,
  GeistHoverDodecagonRing,
} from '../../../shell/AppleGlassNodeEffects';
import { usePreferences } from '../../../shell/preferences';
import { useSupernovaFitListener } from '../../../shell/supernovaEvents';
import { useCanvasTouchGestures } from '../../../shell/useCanvasTouchGestures';
import { playSoftSnap } from '../../../shell/sound';
import { useLongPressEdit } from '../../../shell/useLongPressEdit';
import {
  consumePendingTreeImport,
  setGeneralTreeClipboard,
  TREE_IMPORT_READY_EVENT,
} from '../../../shell/treeClipboard';
import { PaneToolbarSlot, useWorkspacePane } from '../../../shell/workspacePane';
import {
  addFreeTreeChild,
  autoLayoutFreeTree,
  connectFreeTreeParent,
  deleteFreeTreeSubtree,
  INITIAL_FREE_TREE_NODES,
  nextFreeTreeLabel,
  type FreeTreeNode,
} from '../logic/freeTree';

const NODE_RADIUS = 24;
const MIN_SCALE = 0.25;
const MAX_SCALE = 2.5;
const DRAG_THRESHOLD_PX = 4;
const EMPTY_STRING_SET: ReadonlySet<string> = new Set();

// 跨視窗共用的自由樹剪貼簿（支援在 2/3/4 視窗間直接複製貼上子圖或整片森林）
let inMemoryFreeTreeClipboard: readonly FreeTreeNode[] | null = null;

interface MarqueeBox {
  readonly startX: number;
  readonly startY: number;
  readonly currentX: number;
  readonly currentY: number;
}

export function FreeTreeTool() {
  const { locale, uiSkin, theme } = usePreferences();
  const isAppleSkin = uiSkin === 'apple';
  const isDark = theme === 'dark';
  const { isActive: isActivePane, cleanPreview, showCornerLegend } = useWorkspacePane();
  const isEn = locale === 'en';
  const longPress = useLongPressEdit();

  const [nodes, setNodes] = useState<readonly FreeTreeNode[]>(INITIAL_FREE_TREE_NODES);
  const [pendingFitAfterImport, setPendingFitAfterImport] = useState<number>(0);
  const [viewport, setViewport] = useState({ x: 80, y: 40, scale: 1 });
  const [interactionMode, setInteractionMode] = useState<'select' | 'pan'>('select');
  const [mobileToolsOpen, setMobileToolsOpen] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const [connectDraft, setConnectDraft] = useState<{
    readonly sourceId: string;
    readonly x: number;
    readonly y: number;
  } | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [layoutSpinSeq, setLayoutSpinSeq] = useState<number>(0);
  const [copiedFeedback, setCopiedFeedback] = useState<boolean>(false);
  const [newTreeMag, setNewTreeMag] = useState<{ readonly x: number; readonly y: number }>({
    x: 0,
    y: 0,
  });
  const copyFeedbackTimerRef = useRef<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [inlinePrompt, setInlinePrompt] = useState<{
    readonly mode: 'add-child' | 'edit';
    readonly nodeId: string;
    readonly label: string;
  } | null>(null);
  const [inlineInput, setInlineInput] = useState<string>('');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const panOriginRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const nodeDragRef = useRef<{
    primaryId: string;
    startClientX: number;
    startClientY: number;
    origPositions: ReadonlyMap<string, { readonly x: number; readonly y: number }>;
    moved: boolean;
  } | null>(null);

  const nodeMap = useMemo(() => {
    const map = new Map<string, FreeTreeNode>();
    for (const node of nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [nodes]);

  // O(H) 迭代回溯（複用既有 nodeMap，懸停節點時不重建 Map、嚴格零 O(N) 掃描）
  const hoverPathSet = useMemo(() => {
    if (!hoveredNodeId) return EMPTY_STRING_SET;
    const path = new Set<string>();
    let curr: string | null = hoveredNodeId;
    while (curr && !path.has(curr)) {
      path.add(curr);
      curr = nodeMap.get(curr)?.parentId ?? null;
    }
    return path;
  }, [nodeMap, hoveredNodeId]);

  const treeCount = useMemo(
    () => nodes.filter((n) => n.parentId === null || !nodeMap.has(n.parentId)).length,
    [nodes, nodeMap],
  );

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || nodes.length === 0) {
      setViewport({ x: 80, y: 40, scale: 1 });
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const contentW = Math.max(120, maxX - minX + NODE_RADIUS * 4);
    const contentH = Math.max(120, maxY - minY + NODE_RADIUS * 4);
    const scale = Math.min(
      1.15,
      Math.max(MIN_SCALE, Math.min((rect.width - 80) / contentW, (rect.height - 96) / contentH)),
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setViewport({
      x: rect.width / 2 - cx * scale,
      y: rect.height / 2 - cy * scale,
      scale,
    });
  }, [nodes]);

  const handleSupernovaAlign = useCallback(() => {
    setNodes((prev) => autoLayoutFreeTree(prev));
    window.requestAnimationFrame(() => fitToView());
  }, [fitToView]);

  useSupernovaFitListener(handleSupernovaAlign);

  useCanvasTouchGestures({
    containerRef,
    viewport,
    setViewport,
    minScale: MIN_SCALE,
    maxScale: MAX_SCALE,
  });

  useEffect(() => {
    const applyPendingImport = () => {
      const pending = consumePendingTreeImport('free-tree');
      if (!pending || pending.nodes.length === 0) return;
      const seedNodes: FreeTreeNode[] = pending.nodes.map((node, idx) => ({
        id: node.id,
        label: node.label,
        parentId: node.parentId,
        x: (idx % 6) * 110,
        y: Math.floor(idx / 6) * 90,
      }));
      setNodes(autoLayoutFreeTree(seedNodes));
      setSelectedIds(new Set());
      setStatusMessage(
        isEn
          ? `✨ Auto-rendered from ${pending.sourceLabelEn}!`
          : `✨ 已從「${pending.sourceLabelZh}」一鍵匯入並自動排版！`,
      );
      setPendingFitAfterImport((n) => n + 1);
    };
    applyPendingImport();
    window.addEventListener(TREE_IMPORT_READY_EVENT, applyPendingImport);
    return () => window.removeEventListener(TREE_IMPORT_READY_EVENT, applyPendingImport);
  }, [isEn]);

  useEffect(() => {
    if (pendingFitAfterImport === 0) return;
    const rafId = window.requestAnimationFrame(() => fitToView());
    return () => window.cancelAnimationFrame(rafId);
  }, [pendingFitAfterImport, fitToView]);

  const hasInitialFitRef = useRef(false);
  useEffect(() => {
    if (hasInitialFitRef.current) return;
    const rafId = window.requestAnimationFrame(() => {
      if (hasInitialFitRef.current) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        hasInitialFitRef.current = true;
        fitToView();
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [fitToView]);

  const handleCopyNodes = useCallback(() => {
    const targetNodes =
      selectedIds.size > 0 ? nodes.filter((n) => selectedIds.has(n.id)) : nodes;
    if (targetNodes.length === 0) {
      return;
    }
    const included = new Set(targetNodes.map((n) => n.id));
    const snapshot = targetNodes.map((n) => ({
      ...n,
      parentId: n.parentId && included.has(n.parentId) ? n.parentId : null,
    }));
    inMemoryFreeTreeClipboard = snapshot;
    setGeneralTreeClipboard(snapshot);
    setCopiedFeedback(true);
    if (copyFeedbackTimerRef.current !== null) window.clearTimeout(copyFeedbackTimerRef.current);
    copyFeedbackTimerRef.current = window.setTimeout(() => setCopiedFeedback(false), 1400);
    setStatusMessage(
      isEn
        ? `Copied ${snapshot.length} node${snapshot.length > 1 ? 's' : ''}.`
        : `已複製 ${snapshot.length} 個節點（可在同畫布或其他視窗貼上）。`,
    );
  }, [isEn, nodes, selectedIds]);

  const handlePasteNodes = useCallback(() => {
    const clip = inMemoryFreeTreeClipboard;
    if (!clip || clip.length === 0) {
      setStatusMessage(isEn ? 'Clipboard is empty.' : '剪貼簿目前為空，請先複製節點。');
      return;
    }
    const stamp = Date.now();
    const idMap = new Map<string, string>();
    clip.forEach((n, idx) => {
      idMap.set(n.id, `ft-paste-${stamp}-${idx}`);
    });
    const cloned: FreeTreeNode[] = clip.map((n) => ({
      id: idMap.get(n.id) ?? `ft-paste-${stamp}`,
      label: n.label,
      parentId: n.parentId ? (idMap.get(n.parentId) ?? null) : null,
      x: n.x + 64,
      y: n.y + 64,
    }));
    setNodes((prev) => [...prev, ...cloned]);
    setSelectedIds(new Set(cloned.map((n) => n.id)));
    setStatusMessage(
      isEn
        ? `Pasted ${cloned.length} node${cloned.length > 1 ? 's' : ''}.`
        : `已貼上 ${cloned.length} 個節點。`,
    );
  }, [isEn]);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current);
      }
    };
  }, []);

  // 鍵盤快捷鍵（僅在目前焦點視窗生效）：Cmd/Ctrl+C 複製、Cmd/Ctrl+V 貼上、Delete/Backspace 刪除框選
  useEffect(() => {
    if (!isActivePane) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      );
      if (isEditing) {
        return;
      }
      if ((event.metaKey || event.ctrlKey) && !event.altKey) {
        const key = event.key.toLowerCase();
        if (key === 'c') {
          const sel = window.getSelection()?.toString() ?? '';
          if (sel.length === 0) {
            event.preventDefault();
            handleCopyNodes();
          }
        } else if (key === 'v') {
          event.preventDefault();
          handlePasteNodes();
        }
      } else if ((event.key === 'Delete' || event.key === 'Backspace') && selectedIds.size > 0) {
        event.preventDefault();
        setNodes((prev) => {
          let next = prev;
          for (const id of selectedIds) {
            next = deleteFreeTreeSubtree(next, id);
          }
          return next;
        });
        setSelectedIds(new Set());
      } else if (event.key === 'Escape') {
        setSelectedIds(new Set());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopyNodes, handlePasteNodes, isActivePane, selectedIds]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      const mouseX = event.clientX - rect.left;
      const mouseY = event.clientY - rect.top;
      const factor = event.deltaY < 0 ? 1.1 : 0.9;
      setViewport((prev) => {
        const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor));
        const ratio = nextScale / prev.scale;
        return {
          x: mouseX - (mouseX - prev.x) * ratio,
          y: mouseY - (mouseY - prev.y) * ratio,
          scale: nextScale,
        };
      });
    };
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  const zoomBy = (factor: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setViewport((prev) => {
      const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor));
      const ratio = nextScale / prev.scale;
      return {
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
        scale: nextScale,
      };
    });
  };

  const toWorldPoint = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - viewport.x) / viewport.scale,
      y: (clientY - rect.top - viewport.y) / viewport.scale,
    };
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    // 支援右鍵（button === 2）或中鍵（button === 1）隨時拉圖平移，左鍵在框選模式時框選
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (event.button === 2 || event.button === 1 || interactionMode === 'pan') {
      panOriginRef.current = {
        x: event.clientX,
        y: event.clientY,
        vx: viewport.x,
        vy: viewport.y,
      };
      setIsPanning(true);
      return;
    }

    const pt = toWorldPoint(event.clientX, event.clientY);
    setMarquee({ startX: pt.x, startY: pt.y, currentX: pt.x, currentY: pt.y });
    if (!event.shiftKey) {
      setSelectedIds(new Set());
    }
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (connectDraft) {
      const pt = toWorldPoint(event.clientX, event.clientY);
      setConnectDraft((prev) => (prev ? { ...prev, x: pt.x, y: pt.y } : null));
      return;
    }

    if (marquee) {
      const pt = toWorldPoint(event.clientX, event.clientY);
      const nextBox: MarqueeBox = { ...marquee, currentX: pt.x, currentY: pt.y };
      setMarquee(nextBox);
      const minX = Math.min(nextBox.startX, nextBox.currentX);
      const maxX = Math.max(nextBox.startX, nextBox.currentX);
      const minY = Math.min(nextBox.startY, nextBox.currentY);
      const maxY = Math.max(nextBox.startY, nextBox.currentY);
      const hit = new Set<string>();
      for (const n of nodes) {
        if (n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY) {
          hit.add(n.id);
        }
      }
      setSelectedIds(hit);
      return;
    }

    if (!panOriginRef.current) return;
    const dx = event.clientX - panOriginRef.current.x;
    const dy = event.clientY - panOriginRef.current.y;
    setViewport((prev) => ({
      ...prev,
      x: (panOriginRef.current?.vx ?? prev.x) + dx,
      y: (panOriginRef.current?.vy ?? prev.y) + dy,
    }));
  };

  const handleCanvasPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (connectDraft) {
      const pt = toWorldPoint(event.clientX, event.clientY);
      const target = nodes.find(
        (n) =>
          n.id !== connectDraft.sourceId &&
          Math.hypot(n.x - pt.x, n.y - pt.y) <= NODE_RADIUS + 14,
      );
      if (target) {
        const res = connectFreeTreeParent(nodes, connectDraft.sourceId, target.id);
        if (res.changed) {
          setNodes(res.nodes);
          setStatusMessage(
            isEn
              ? `Connected "${nodeMap.get(connectDraft.sourceId)?.label ?? ''}" → "${target.label}".`
              : `已連線：「${nodeMap.get(connectDraft.sourceId)?.label ?? ''}」→「${target.label}」。`,
          );
        } else {
          setStatusMessage(
            isEn ? 'Cannot create a cycle in a tree.' : '無法連線：樹狀結構不可形成環。',
          );
        }
      }
      setConnectDraft(null);
    }
    setMarquee(null);
    panOriginRef.current = null;
    setIsPanning(false);
  };

  const handleNodePointerDown = (event: ReactPointerEvent<SVGGElement>, node: FreeTreeNode) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    // 若拖曳的節點已在框選集合內，整批一起拖動；否則單獨拖動該節點
    const idsToMove = selectedIds.has(node.id) ? Array.from(selectedIds) : [node.id];
    const origPositions = new Map<string, { readonly x: number; readonly y: number }>();
    for (const id of idsToMove) {
      const n = nodeMap.get(id);
      if (n) {
        origPositions.set(id, { x: n.x, y: n.y });
      }
    }
    nodeDragRef.current = {
      primaryId: node.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origPositions,
      moved: false,
    };
    setDraggingNodeId(node.id);
  };

  const handleNodePointerMove = (event: ReactPointerEvent<SVGGElement>) => {
    const drag = nodeDragRef.current;
    if (!drag) return;
    event.stopPropagation();
    const dx = event.clientX - drag.startClientX;
    const dy = event.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
      return;
    }
    drag.moved = true;
    const worldDx = dx / viewport.scale;
    const worldDy = dy / viewport.scale;
    setNodes((prev) =>
      prev.map((n) => {
        const orig = drag.origPositions.get(n.id);
        if (!orig) return n;
        return { ...n, x: orig.x + worldDx, y: orig.y + worldDy };
      }),
    );
  };

  const handleNodePointerUp = (event: ReactPointerEvent<SVGGElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    nodeDragRef.current = null;
    setDraggingNodeId(null);
  };

  const handleAddRootNode = (explicitX?: number, explicitY?: number) => {
    const label = nextFreeTreeLabel(nodes);
    const maxX = nodes.reduce((acc, n) => Math.max(acc, n.x), 80);
    const x = explicitX ?? (nodes.length === 0 ? 320 : maxX + 160);
    const y = explicitY ?? 80;
    setNodes((prev) => [
      ...prev,
      {
        id: `ft-root-${Date.now()}-${prev.length + 1}`,
        label,
        parentId: null,
        x,
        y,
      },
    ]);
  };

  const handleInlineSubmit = () => {
    if (!inlinePrompt) return;
    const trimmed = inlineInput.trim();
    if (!trimmed) return;
    if (inlinePrompt.mode === 'add-child') {
      setNodes((prev) => addFreeTreeChild(prev, inlinePrompt.nodeId, trimmed));
    } else {
      setNodes((prev) =>
        prev.map((n) => (n.id === inlinePrompt.nodeId ? { ...n, label: trimmed } : n)),
      );
    }
    setInlinePrompt(null);
    setInlineInput('');
  };

  const effectiveShowZoomBar = !cleanPreview && showCornerLegend;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <PaneToolbarSlot>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/90 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* 框選 / 平移模式切換（H. 滑動膠囊分段切換 + 0 Emoji 幾何 SVG） */}
            <BeginnerTip
              titleZh="框選 vs 平移模式"
              titleEn="Select vs Pan Mode"
              descZh="框選模式下左鍵拖曳可整批選取、搬移或刪除節點；右鍵／中鍵隨時都能直接拖曳平移畫布。"
              descEn="Left-drag to marquee-select nodes in Select mode; right-drag or middle-drag pans anytime."
              align="left"
            >
              <div
                data-sound-layer="tab"
                className="relative hidden grid-cols-2 rounded-lg bg-zinc-200/80 p-0.5 md:inline-grid dark:bg-zinc-800"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/2)] rounded-md bg-white shadow-xs dark:bg-zinc-700"
                  style={{
                    transform: `translateX(${interactionMode === 'select' ? 0 : 100}%)`,
                    transition: 'transform 300ms var(--ease-spring)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setInteractionMode('select')}
                  className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                    interactionMode === 'select'
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 1.5">
                    <rect x="1.5" y="1.5" width="9" height="9" rx="1.2" />
                  </svg>
                  {isEn ? 'Select' : '框選'}
                </button>
                <button
                  type="button"
                  onClick={() => setInteractionMode('pan')}
                  className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                    interactionMode === 'pan'
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                    <path d="M6 1.5v9M1.5 6h9" />
                  </svg>
                  {isEn ? 'Pan' : '平移'}
                </button>
              </div>
            </BeginnerTip>

            {/* E. 物理磁吸主鍵：新增一棵樹 */}
            <button
              type="button"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setNewTreeMag({
                  x: ((e.clientX - rect.left) / rect.width - 0.5) * 8,
                  y: ((e.clientY - rect.top) / rect.height - 0.5) * 6,
                });
              }}
              onPointerLeave={() => setNewTreeMag({ x: 0, y: 0 })}
              onClick={() => handleAddRootNode()}
              style={{
                transform: `translate3d(${newTreeMag.x.toFixed(1)}px, ${newTreeMag.y.toFixed(1)}px, 0)`,
              }}
              className="btn-craft-magnetic inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2v8M2 6h8" />
              </svg>
              {isEn ? 'New Tree' : '新樹'}
            </button>

            {/* F. 複製成功圖示形變確認 + 貼上 */}
            <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
              <button
                type="button"
                onClick={handleCopyNodes}
                disabled={nodes.length === 0}
                title={isEn ? 'Copy selected or all nodes (Cmd/Ctrl+C)' : '複製框選節點或整張畫布（Cmd/Ctrl+C）'}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                  copiedFeedback
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="play-glyph-layer absolute"
                    style={{
                      opacity: copiedFeedback ? 0 : 1,
                      transform: copiedFeedback ? 'scale(0.4) rotate(-25deg)' : 'scale(1)',
                    }}
                  >
                    <rect x="4.5" y="4.5" width="7" height="7" rx="1.4" />
                    <path d="M9.5 4.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5" />
                  </svg>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="play-glyph-layer absolute text-emerald-600 dark:text-emerald-400"
                    style={{
                      opacity: copiedFeedback ? 1 : 0,
                      transform: copiedFeedback ? 'scale(1)' : 'scale(0.4) rotate(25deg)',
                    }}
                  >
                    <path d="M2.5 7.5 5.5 10.5 11.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                {selectedIds.size > 0 ? <span className="font-mono text-[11px]">{selectedIds.size}</span> : null}
              </button>
              <button
                type="button"
                onClick={handlePasteNodes}
                title={isEn ? 'Paste copied nodes (Cmd/Ctrl+V)' : '貼上節點（Cmd/Ctrl+V）'}
                aria-label={isEn ? 'Paste' : '貼上'}
                className="rounded-md px-2 py-0.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 2.5h4a1 1 0 0 1 1 1V4H4v-.5a1 1 0 0 1 1-1Z" />
                  <path d="M4 3.5H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1" />
                </svg>
              </button>
            </div>
            {/* 手機專屬：緊貼複製／貼上最右邊的顯眼收合鍵（預設收合次要按鈕，不佔長按清空上方空間；桌機完全不顯示） */}
            <button
              type="button"
              onClick={() => setMobileToolsOpen((prev) => !prev)}
              aria-expanded={mobileToolsOpen}
              className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold shadow-xs transition md:hidden ${
                mobileToolsOpen
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-950/70 dark:text-indigo-200'
              }`}
            >
              <span>{mobileToolsOpen ? (isEn ? 'Hide' : '收合') : isEn ? 'Tools' : '展開'}</span>
              <span aria-hidden="true" className="text-base leading-none">{mobileToolsOpen ? '▴' : '▾'}</span>
            </button>
            <div
              className={`${
                mobileToolsOpen ? 'flex' : 'hidden'
              } w-full flex-wrap items-center gap-1.5 pt-1 md:flex md:w-auto md:pt-0`}
            >
            <BeginnerTip
              titleZh="一鍵自動整理排版"
              titleEn="Auto Layout"
              descZh="把手動拖散的多棵樹重新對齊為整齊的階層樹狀結構，不改變任何父子連線。"
              descEn="Re-aligns all scattered trees into clean hierarchical layouts without changing edges."
            >
              <button
                type="button"
                data-skip-ui-click="true"
                onClick={() => {
                  playSoftSnap(0.75);
                  setLayoutSpinSeq((s) => s + 1);
                  setNodes((prev) => autoLayoutFreeTree(prev));
                }}
                className="group/spin btn-craft-linear inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <svg
                  key={layoutSpinSeq}
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                  className={layoutSpinSeq > 0 ? 'icon-spin-ccw-triggered' : 'icon-spin-ccw'}
                >
                  <path d="M2 6a4 4 0 1 0 1.2-2.8M2 2.5v2.7h2.7" />
                </svg>
                <span>{isEn ? 'Auto Layout' : '自動整理'}</span>
              </button>
            </BeginnerTip>
            <button
              type="button"
              onClick={() => {
                setNodes(INITIAL_FREE_TREE_NODES);
                setSelectedIds(new Set());
              }}
              className="btn-craft-linear rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {isEn ? 'Demo' : '範例'}
            </button>
            </div>
          </div>
          <div className={`${mobileToolsOpen ? 'flex' : 'hidden'} items-center gap-2 md:flex`}>
            {statusMessage ? (
              <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                {statusMessage}
              </span>
            ) : null}
            <HoldToClearButton
              variant="pill"
              onConfirm={() => {
                setNodes([]);
                setSelectedIds(new Set());
                setStatusMessage(isEn ? 'Canvas cleared.' : '已安全清空畫布。');
              }}
              isEn={isEn}
              disabled={nodes.length === 0}
            />
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-sm ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600">
              {isEn
                ? `${treeCount} Tree${treeCount === 1 ? '' : 's'} · ${nodes.length} Nodes`
                : `${treeCount} 棵樹・${nodes.length} 節點`}
            </span>
          </div>
        </div>
      </PaneToolbarSlot>

      {statusMessage && /(成環|自環|無法|不可|cycle|self|cannot)/i.test(statusMessage) ? (
        <RuleViolationBanner message={statusMessage} onDismiss={() => setStatusMessage(null)} />
      ) : null}

      <div
        ref={containerRef}
        data-demo-id="free-tree-canvas"
        data-interactive-canvas="true"
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onDoubleClick={(event) => {
          const pt = toWorldPoint(event.clientX, event.clientY);
          handleAddRootNode(Math.round(pt.x), Math.round(pt.y));
        }}
        className={`relative flex-1 touch-none overflow-hidden select-none ${
          interactionMode === 'select'
            ? 'cursor-crosshair'
            : isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
        }`}
      >
        {effectiveShowZoomBar ? (
          <>
            <CanvasZoomBar
              scale={viewport.scale}
              onZoomOut={() => zoomBy(0.85)}
              onZoomIn={() => zoomBy(1.15)}
              onFitToView={fitToView}
            />
            <CanvasLegendBox visible={effectiveShowZoomBar}>
              <span>
                {isEn
                  ? 'Left-drag to select · Right-drag to pan · Drag 🔗 handle to connect nodes · Long-press 2s to rename'
                  : '左鍵長按框選・右鍵拖曳拉圖・拖曳左下 🔗 圓點拉線接節點・長按節點 2 秒回彈改名'}
              </span>
            </CanvasLegendBox>
          </>
        ) : null}

        {nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="rounded-xl border border-dashed border-slate-300 bg-white px-8 py-6"
            >
              <p className="text-sm font-semibold text-slate-700">
                {isEn ? 'Free Tree canvas is empty' : '自由樹畫布目前為空'}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddRootNode();
                }}
                className="mt-3 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {isEn ? '+ Add New Tree' : '＋ 新增第一棵樹'}
              </button>
            </div>
          </div>
        ) : (
          <svg
            data-export-canvas="true"
            className="h-full w-full"
            role="img"
            aria-label="Free General Tree Canvas"
          >
            <g
              data-export-content="true"
              transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.scale})`}
            >
              {/* 連線層（端點內縮至節點圓周外緣，避免半透明玻璃節點內部透線） */}
              {nodes.map((node) => {
                if (!node.parentId) return null;
                const parent = nodeMap.get(node.parentId);
                if (!parent) return null;
                const clipped = clipLineToCircleBoundary(
                  parent.x,
                  parent.y,
                  node.x,
                  node.y,
                  NODE_RADIUS,
                );
                if (!clipped) return null;
                const isPathEdge = hoverPathSet.has(node.id) && hoverPathSet.has(parent.id);
                return (
                  <line
                    key={`edge-${parent.id}-${node.id}`}
                    x1={clipped.x1}
                    y1={clipped.y1}
                    x2={clipped.x2}
                    y2={clipped.y2}
                    stroke={isPathEdge ? '#f59e0b' : '#94a3b8'}
                    strokeWidth={isPathEdge ? 3.5 : 2.25}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* 節點層 */}
              {nodes.map((node, nodeIdx) => {
                const isRoot = node.parentId === null;
                const isHovered = hoveredNodeId === node.id;
                const isDragging = draggingNodeId === node.id;
                const isSelected = selectedIds.has(node.id);
                const isOnPath = hoverPathSet.has(node.id);
                const strokeColor = isSelected
                  ? '#4f46e5'
                  : isOnPath
                    ? '#f59e0b'
                    : isRoot
                      ? '#d97706'
                      : '#4f46e5';

                return (
                  <g
                    key={node.id}
                    data-demo-free-node={nodeIdx === 0 ? 'first' : nodeIdx === nodes.length - 1 ? 'last' : undefined}
                    transform={`translate(${node.x}, ${node.y})`}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => {
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                      longPress.cancelPress();
                    }}
                    onPointerDown={(e) => {
                      handleNodePointerDown(e, node);
                      if (e.button === 0) {
                        longPress.startPress(node.id, e.clientX, e.clientY, () => {
                          setInlinePrompt({ mode: 'edit', nodeId: node.id, label: node.label });
                          setInlineInput(node.label);
                        });
                      }
                    }}
                    onPointerMove={(e) => {
                      handleNodePointerMove(e);
                      longPress.movePress(e.clientX, e.clientY);
                    }}
                    onPointerUp={(e) => {
                      longPress.cancelPress();
                      handleNodePointerUp(e);
                    }}
                    onPointerCancel={() => longPress.cancelPress()}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setInlinePrompt({ mode: 'edit', nodeId: node.id, label: node.label });
                      setInlineInput(node.label);
                    }}
                    className={isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                  >
                    {isHovered && !isDragging ? (
                      <circle r={NODE_RADIUS + 26} fill="transparent" />
                    ) : null}

                    <g
                      className={
                        longPress.poppedId === node.id
                          ? 'node-spring-pop'
                          : isHovered && !isDragging
                            ? 'node-hover-breathe'
                            : ''
                      }
                    >
                      {longPress.pressingId === node.id ? (
                        <NodeLongPressRing
                          radius={NODE_RADIUS}
                          isAppleSkin={isAppleSkin}
                          isDark={isDark}
                        />
                      ) : null}
                      {isSelected ? (
                        <circle
                          r={NODE_RADIUS + 3}
                          fill="#6366f1"
                          fillOpacity={0.14}
                          stroke="#6366f1"
                          strokeWidth={2}
                          strokeDasharray="4 3"
                        />
                      ) : null}

                      {isHovered && !isDragging && longPress.pressingId !== node.id ? (
                        isAppleSkin ? (
                          <AppleLiquidRipple />
                        ) : uiSkin === 'swiss' ? (
                          <SwissHoverGearRing radius={NODE_RADIUS} />
                        ) : uiSkin === 'geist' ? (
                          <GeistHoverDodecagonRing radius={NODE_RADIUS} />
                        ) : (
                          <>
                            <circle
                              r={NODE_RADIUS + 3}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={3}
                              className="node-hover-halo"
                            />
                            <circle
                              r={NODE_RADIUS + 3}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={2}
                              className="node-hover-halo"
                              style={{ animationDelay: '0.55s' }}
                            />
                          </>
                        )
                      ) : null}

                      <circle
                        r={NODE_RADIUS}
                        fill={
                          isAppleSkin
                            ? 'transparent'
                            : isSelected
                              ? '#eef2ff'
                              : isRoot
                                ? '#fef3c7'
                                : '#ffffff'
                        }
                        stroke={isAppleSkin ? 'none' : strokeColor}
                        strokeWidth={isSelected || isOnPath || isRoot ? 3 : 2.25}
                      />
                      {isAppleSkin ? (
                        <AppleGlassNodeOrb
                          radius={NODE_RADIUS}
                          accentColor={isSelected || isOnPath || isRoot ? strokeColor : undefined}
                        />
                      ) : null}
                      {isHovered && !isDragging && longPress.pressingId !== node.id ? (
                        <NodeHoldHintPill y={NODE_RADIUS + 22} isEn={isEn} />
                      ) : null}
                      <text
                        x={0}
                        y={0}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={node.label.length > 4 ? 11 : 13}
                        fontWeight={700}
                        fill={isAppleSkin ? (isDark ? '#f8fafc' : '#0f172a') : '#0f172a'}
                        pointerEvents="none"
                      >
                        {node.label.length > 6 ? `${node.label.slice(0, 5)}…` : node.label}
                      </text>

                      {/* 低飽和 Canva 風格浮動快捷按鈕 */}
                      {isHovered && !isDragging ? (
                        <>
                          <g
                            transform={`translate(${NODE_RADIUS + 6}, ${-NODE_RADIUS - 4})`}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setNodes((prev) => deleteFreeTreeSubtree(prev, node.id));
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                next.delete(node.id);
                                return next;
                              });
                            }}
                            className="cursor-pointer"
                          >
                            <g className="node-quick-btn node-quick-btn-delete">
                              <title>{isEn ? 'Delete node' : '刪除此節點'}</title>
                              <circle r={9.5} fill="#f8fafc" stroke="#e2a8b0" strokeWidth={1.6} />
                              <text
                                x={0}
                                y={0.5}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={12}
                                fontWeight={700}
                                fill="#b45363"
                              >
                                ×
                              </text>
                            </g>
                          </g>

                          <g
                            data-demo-id="free-tree-connect-handle"
                            transform={`translate(${-NODE_RADIUS - 6}, ${NODE_RADIUS + 6})`}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              const pt = toWorldPoint(e.clientX, e.clientY);
                              setConnectDraft({ sourceId: node.id, x: pt.x, y: pt.y });
                              try { containerRef.current?.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
                            }}
                            className="cursor-crosshair"
                          >
                            <g className="node-quick-btn">
                              <title>
                                {isEn ? 'Drag to connect to another node' : '拖曳拉線接到其他節點'}
                              </title>
                              <circle r={9.5} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.6} />
                              <text
                                x={0}
                                y={0.5}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={10}
                                fontWeight={700}
                                fill="#475569"
                              >
                                ↗
                              </text>
                            </g>
                          </g>

                          <g
                            transform={`translate(${NODE_RADIUS + 6}, ${NODE_RADIUS + 6})`}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setInlinePrompt({
                                mode: 'add-child',
                                nodeId: node.id,
                                label: node.label,
                              });
                              setInlineInput(nextFreeTreeLabel(nodes));
                            }}
                            className="cursor-pointer"
                          >
                            <g className="node-quick-btn">
                              <title>{isEn ? 'Add child node' : '新增子節點'}</title>
                              <circle r={9.5} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.6} />
                              <text
                                x={0}
                                y={0.5}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={13}
                                fontWeight={700}
                                fill="#475569"
                              >
                                +
                              </text>
                            </g>
                          </g>
                        </>
                      ) : null}
                    </g>
                  </g>
                );
              })}

              {/* 拉線接節點預覽虛線 */}
              {connectDraft && nodeMap.get(connectDraft.sourceId) ? (
                <line
                  x1={nodeMap.get(connectDraft.sourceId)!.x}
                  y1={nodeMap.get(connectDraft.sourceId)!.y}
                  x2={connectDraft.x}
                  y2={connectDraft.y}
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              ) : null}

              {/* 滑鼠長按滑動框選矩形 */}
              {marquee ? (
                <rect
                  x={Math.min(marquee.startX, marquee.currentX)}
                  y={Math.min(marquee.startY, marquee.currentY)}
                  width={Math.abs(marquee.currentX - marquee.startX)}
                  height={Math.abs(marquee.currentY - marquee.startY)}
                  fill="#6366f1"
                  fillOpacity={0.12}
                  stroke="#6366f1"
                  strokeWidth={1.5 / viewport.scale}
                  strokeDasharray={`${5 / viewport.scale} ${4 / viewport.scale}`}
                  pointerEvents="none"
                />
              ) : null}
            </g>
          </svg>
        )}

        {inlinePrompt ? (
          <div
            key={`${inlinePrompt.mode}-${inlinePrompt.nodeId}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute left-1/2 top-3 z-30 w-[min(92%,21rem)] -translate-x-1/2"
          >
            <div className="animate-node-prompt-pop liquid-glass origin-top rounded-2xl border border-slate-200/80 p-3 shadow-xl dark:border-slate-700/80">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
              <span>
                {inlinePrompt.mode === 'edit'
                  ? isEn
                    ? `Rename "${inlinePrompt.label}"`
                    : `修改節點「${inlinePrompt.label}」`
                  : isEn
                    ? `Add child to "${inlinePrompt.label}"`
                    : `為「${inlinePrompt.label}」新增子節點`}
              </span>
              <button
                type="button"
                onClick={() => setInlinePrompt(null)}
                className="rounded-md px-1.5 py-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form
              className="mt-2 flex items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                handleInlineSubmit();
              }}
            >
              <input
                type="text"
                autoFocus
                value={inlineInput}
                onChange={(e) => setInlineInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setInlinePrompt(null);
                  }
                }}
                placeholder={isEn ? 'Enter label…' : '輸入節點名稱或數字…'}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {isEn ? 'Apply' : '確定'}
              </button>
            </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
