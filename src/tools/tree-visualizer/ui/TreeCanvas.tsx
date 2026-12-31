import type { CSSProperties, PointerEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppleGlassNodeOrb,
  AppleLiquidRipple,
  clipLineToCircleBoundary,
  NodeHoldHintPill,
  NodeLongPressRing,
  SwissHoverGearRing,
  GeistHoverDodecagonRing,
} from '../../../shell/AppleGlassNodeEffects';
import { CanvasLegendBox } from '../../../shell/CanvasLegendBox';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import { usePreferences } from '../../../shell/preferences';
import { useSupernovaFitListener } from '../../../shell/supernovaEvents';
import { useCanvasTouchGestures } from '../../../shell/useCanvasTouchGestures';
import { useLongPressEdit } from '../../../shell/useLongPressEdit';
import { predictGhostChildPosition } from '../logic/ghostPreview';
import { getPathToNode } from '../logic/inspector';
import { resolveInspectedNodeId } from '../logic/shortcuts';
import type {
  CanvasDisplayOptions,
  NodeClassifyColor,
  NodeInspectorInfo,
  PositionedNode,
  TreeLayoutResult,
} from '../logic/types';
import { DynamicIslandAddOverlay } from './DynamicIslandAddOverlay';

interface TreeCanvasProps {
  readonly layout: TreeLayoutResult;
  readonly activeNodeId?: string | null;
  readonly matchedNodeId?: string | null;
  readonly missedNodeId?: string | null;
  readonly visitedNodeIds?: ReadonlySet<string>;
  readonly nodeClassifyColors?: ReadonlyMap<string, NodeClassifyColor>;
  readonly dimOutsideClassify?: boolean;
  readonly bloomSeq?: number;
  readonly completionWaveNodeId?: string | null;
  readonly incomingNode?: { readonly value: string; readonly nearNodeId: string | null } | null;
  readonly inspectorMap?: ReadonlyMap<string, NodeInspectorInfo>;
  readonly displayOptions?: CanvasDisplayOptions;
  readonly pinnedNodeId?: string | null;
  readonly onPinnedNodeChange?: (nodeId: string | null) => void;
  readonly showZoomBar?: boolean;
  readonly onQuickAddChild?: (
    nodeId: string,
    side: 'left' | 'right',
    value: string,
  ) => string | null;
  readonly onQuickEditNode?: (nodeId: string, nextValue: string) => string | null;
  readonly onQuickDeleteNode?: (nodeId: string) => void;
  readonly isWipingTree?: boolean;
}

const DEFAULT_DISPLAY_OPTIONS: CanvasDisplayOptions = {
  showRootBadge: true,
  showDegree: true,
  showDepth: false,
  showPathHighlight: true,
  showHoverDefinitions: true,
};

interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

const NODE_RADIUS = 24;
const MIN_SCALE = 0.2;
const MAX_SCALE = 2.5;

function truncateLabel(value: string, maxChars = 6): string {
  if (value.length <= maxChars) {
    return value;
  }
  return `${value.slice(0, maxChars - 1)}…`;
}

export function TreeCanvas({
  layout,
  activeNodeId = null,
  matchedNodeId = null,
  missedNodeId = null,
  visitedNodeIds,
  nodeClassifyColors,
  dimOutsideClassify = false,
  bloomSeq = 0,
  isWipingTree = false,
  completionWaveNodeId = null,
  incomingNode = null,
  inspectorMap,
  displayOptions = DEFAULT_DISPLAY_OPTIONS,
  pinnedNodeId = null,
  onPinnedNodeChange,
  showZoomBar = true,
  onQuickAddChild,
  onQuickEditNode,
  onQuickDeleteNode,
}: TreeCanvasProps) {
  const { locale, uiSkin, theme } = usePreferences();
  const isAppleSkin = uiSkin === 'apple';
  const isDark = theme === 'dark';
  const isEn = locale === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredAddTarget, setHoveredAddTarget] = useState<{
    readonly nodeId: string;
    readonly side: 'left' | 'right';
  } | null>(null);
  const [inlinePrompt, setInlinePrompt] = useState<{
    readonly mode: 'add-left' | 'add-right' | 'edit';
    readonly nodeId: string;
    readonly nodeValue: string;
  } | null>(null);
  const [inlineInput, setInlineInput] = useState<string>('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const longPress = useLongPressEdit();
  const dragOriginRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const dragMovedRef = useRef<boolean>(false);

  // 單趟 O(N) 建立節點座標索引表，讓待插入錨點查詢降為 O(1)
  const nodeMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    for (const node of layout.nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [layout.nodes]);

  const inspectedNodeId = resolveInspectedNodeId(pinnedNodeId, hoveredNodeId, inspectorMap);
  const isPinned = Boolean(pinnedNodeId && inspectedNodeId === pinnedNodeId);
  const hoveredInfo =
    inspectedNodeId && inspectorMap ? (inspectorMap.get(inspectedNodeId) ?? null) : null;
  const hoveredPath = useMemo(() => {
    if (!inspectorMap || !inspectedNodeId) {
      return { nodeIds: [], values: [], nodeIdSet: new Set<string>() };
    }
    return getPathToNode(inspectorMap, inspectedNodeId);
  }, [inspectorMap, inspectedNodeId]);

  const ghostPreview = useMemo(() => {
    const activeTarget =
      inlinePrompt && (inlinePrompt.mode === 'add-left' || inlinePrompt.mode === 'add-right')
        ? {
            nodeId: inlinePrompt.nodeId,
            side: inlinePrompt.mode === 'add-left' ? ('left' as const) : ('right' as const),
            isEditing: true,
          }
        : hoveredAddTarget
          ? { ...hoveredAddTarget, isEditing: false }
          : null;

    if (!activeTarget || !onQuickAddChild) {
      return null;
    }
    const parent = nodeMap.get(activeTarget.nodeId);
    const info = inspectorMap?.get(activeTarget.nodeId);
    const slotOpen =
      activeTarget.side === 'left'
        ? info?.leftChildValue === null
        : info?.rightChildValue === null;
    if (!parent || !slotOpen) {
      return null;
    }
    const predicted = predictGhostChildPosition(layout.nodes, parent, activeTarget.side);
    return {
      parentX: parent.x,
      parentY: parent.y,
      targetX: predicted.x,
      targetY: predicted.y,
      side: activeTarget.side,
      isEditing: activeTarget.isEditing,
    };
  }, [inlinePrompt, hoveredAddTarget, onQuickAddChild, nodeMap, inspectorMap, layout.nodes]);

  const incomingAnchor = useMemo(() => {
    if (!incomingNode) {
      return null;
    }
    const target =
      (incomingNode.nearNodeId ? (nodeMap.get(incomingNode.nearNodeId) ?? null) : null) ??
      layout.nodes[0];
    if (!target) {
      return null;
    }
    return {
      x: target.x + NODE_RADIUS * 2.5,
      y: target.y - NODE_RADIUS * 1.4,
      targetX: target.x,
      targetY: target.y,
      value: incomingNode.value,
    };
  }, [incomingNode, layout.nodes, nodeMap]);

  const openInlinePrompt = (
    mode: 'add-left' | 'add-right' | 'edit',
    nodeId: string,
    nodeValue: string,
  ) => {
    setInlinePrompt({ mode, nodeId, nodeValue });
    setInlineInput(mode === 'edit' ? nodeValue : '');
    setInlineError(null);
  };

  const handleInlineSubmit = () => {
    if (!inlinePrompt) {
      return;
    }
    const trimmed = inlineInput.trim();
    if (!trimmed) {
      setInlineError(isEn ? 'Please enter a number or text.' : '請輸入數字或資料。');
      return;
    }
    const error =
      inlinePrompt.mode === 'edit'
        ? (onQuickEditNode?.(inlinePrompt.nodeId, trimmed) ?? null)
        : inlinePrompt.mode === 'add-left'
          ? (onQuickAddChild?.(inlinePrompt.nodeId, 'left', trimmed) ?? null)
          : (onQuickAddChild?.(inlinePrompt.nodeId, 'right', trimmed) ?? null);
    if (error) {
      setInlineError(error);
      return;
    }
    setInlinePrompt(null);
    setInlineInput('');
    setInlineError(null);
  };

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || layout.nodeCount === 0) {
      setViewport({ x: 0, y: 0, scale: 1 });
      return;
    }

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const scaleX = (rect.width - 48) / layout.width;
    const scaleY = (rect.height - 48) / layout.height;
    const nextScale = Math.min(1.15, Math.max(MIN_SCALE, Math.min(scaleX, scaleY)));
    const nextX = (rect.width - layout.width * nextScale) / 2;
    const nextY = (rect.height - layout.height * nextScale) / 2;

    setViewport({ x: nextX, y: nextY, scale: nextScale });
  }, [layout]);

  useEffect(() => {
    fitToView();
  }, [fitToView]);

  useSupernovaFitListener(fitToView);

  useCanvasTouchGestures({
    containerRef,
    viewport,
    setViewport,
    minScale: MIN_SCALE,
    maxScale: MAX_SCALE,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const handleWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.1 : 0.9;
      setViewport((prev) => {
        const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor));
        return { ...prev, scale: nextScale };
      });
    };
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragMovedRef.current = false;
    dragOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      vx: viewport.x,
      vy: viewport.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!isDragging || !origin) {
      return;
    }
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!dragMovedRef.current && Math.hypot(dx, dy) >= 5) {
      dragMovedRef.current = true;
    }
    setViewport((prev) => ({
      ...prev,
      x: origin.vx + dx,
      y: origin.vy + dy,
    }));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const zoomBy = (factor: number) => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor)),
    }));
  };

  return (
    <div
      ref={containerRef}
      data-interactive-canvas="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={() => {
        if (!dragMovedRef.current && pinnedNodeId) {
          onPinnedNodeChange?.(null);
        }
      }}
      className={`relative flex-1 touch-none overflow-hidden bg-slate-50 select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* 懸停／鎖定節點名詞定義與路徑卡片 */}
      {displayOptions.showHoverDefinitions && hoveredInfo ? (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className={`${
            isPinned ? 'pointer-events-auto border-indigo-400 ring-2 ring-indigo-200/70' : 'pointer-events-none border-indigo-200'
          } absolute left-4 top-4 z-10 hidden max-w-[min(19rem,calc(100%-15.5rem))] rounded-xl border bg-white/95 p-3 text-xs shadow-md backdrop-blur md:block`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900">
                {isEn ? `Node: ${hoveredInfo.value}` : `節點：${hoveredInfo.value}`}
              </span>
              {isPinned ? (
                <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {isEn ? 'Pinned' : '已鎖定'}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                {hoveredInfo.isRoot
                  ? isEn
                    ? 'Root'
                    : '根節點 (Root)'
                  : hoveredInfo.isLeaf
                    ? isEn
                      ? 'Leaf'
                      : '葉節點 (Leaf)'
                    : isEn
                      ? 'Internal'
                      : '內部節點'}
              </span>
              {isPinned ? (
                <button
                  type="button"
                  onClick={() => onPinnedNodeChange?.(null)}
                  aria-label={isEn ? 'Unpin node card' : '解除鎖定節點定義卡'}
                  title={isEn ? 'Unpin (or press Esc)' : '解除鎖定（或按 Esc）'}
                  className="ml-0.5 rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  ✕
                </button>
              ) : null}
            </div>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {hoveredInfo.isRoot
              ? isEn
                ? 'Root: Topmost starting node with no parent.'
                : '根節點：整棵樹最頂端的起點，沒有父節點。'
              : hoveredInfo.isLeaf
                ? isEn
                  ? 'Leaf: Terminal node with 0 children (degree 0).'
                  : '葉節點：末端節點，沒有任何子節點（階度為 0）。'
                : isEn
                  ? 'Internal: Has both a parent and at least one child.'
                  : '內部節點：同時有父節點，也至少有一個子節點。'}
          </p>
          <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-700">
            <div>
              <span className="font-semibold text-slate-500">
                {isEn ? 'Parent: ' : '父節點 (Parent)：'}
              </span>
              {hoveredInfo.parentValue ?? (isEn ? 'None (Root)' : '無（此為根節點）')}
            </div>
            <div>
              <span className="font-semibold text-slate-500">
                {isEn ? 'Children: ' : '子節點 (Child)：'}
              </span>
              {isEn
                ? `L ${hoveredInfo.leftChildValue ?? 'none'} / R ${hoveredInfo.rightChildValue ?? 'none'}`
                : `左 ${hoveredInfo.leftChildValue ?? '無'} ／ 右 ${hoveredInfo.rightChildValue ?? '無'}`}
            </div>
            <div>
              <span className="font-semibold text-slate-500">
                {isEn ? 'Sibling: ' : '兄弟節點 (Sibling)：'}
              </span>
              {hoveredInfo.siblingValue ?? (isEn ? 'None' : '無')}
            </div>
            <div>
              <span className="font-semibold text-slate-500">
                {isEn ? 'Degree: ' : '階度 (Degree)：'}
              </span>
              {isEn
                ? `${hoveredInfo.degree} (${hoveredInfo.degree} child${hoveredInfo.degree === 1 ? '' : 'ren'})`
                : `${hoveredInfo.degree}（共 ${hoveredInfo.degree} 個子節點）`}
            </div>
            <div>
              <span className="font-semibold text-slate-500">
                {isEn ? 'Depth / Level: ' : '深度 / 層數：'}
              </span>
              {isEn
                ? `Depth ${hoveredInfo.depth} / Level ${hoveredInfo.level}`
                : `深度 ${hoveredInfo.depth} ／ 第 ${hoveredInfo.level} 層`}
            </div>
            <div>
              <span className="font-semibold text-slate-500">
                {isEn ? 'Root Path: ' : '根到此路徑 (Path)：'}
              </span>
              <span className="font-mono font-semibold text-amber-700">
                {hoveredPath.values.join(' → ')}
              </span>
            </div>
          </div>
          <p className="mt-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-400">
            {isPinned
              ? isEn
                ? 'Click canvas, same node, or press Esc to unpin'
                : '點擊畫布空白處、同節點或按 Esc 解除鎖定'
              : isEn
                ? 'Click node to pin this card'
                : '點擊節點可鎖定此定義卡（適合觸控）'}
          </p>
        </div>
      ) : null}

      {/* 畫布縮放控制列與左下角圖例（可由頂部 Bar 一鍵隱藏，留更多空間給畫布） */}
      {showZoomBar ? (
        <CanvasZoomBar
          scale={viewport.scale}
          onZoomOut={() => zoomBy(0.85)}
          onZoomIn={() => zoomBy(1.15)}
          onFitToView={fitToView}
        />
      ) : null}

      {/* 圖例 */}
      <CanvasLegendBox visible={showZoomBar}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-amber-500 bg-amber-100" />
            {isEn ? 'Root' : '根節點 (ROOT)'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-indigo-600 bg-white" />
            {isEn ? 'Node' : '一般節點'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-emerald-600 bg-emerald-500" />
            {isEn ? 'Active' : '走訪中'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-emerald-500 bg-emerald-100" />
            {isEn ? 'Visited' : '已走訪'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-pink-700 bg-pink-500" />
            {isEn ? 'Matched' : '搜尋命中'}
          </span>
          <span className="text-slate-400">
            {isEn
              ? 'Drag to pan · Scroll to zoom · Click node to pin · Space Play/Pause · ←/→ Step · ↑/↓ Speed · R Reset'
              : '拖曳平移・滾輪縮放・點擊節點鎖定・Space 播放/暫停・←/→ 單步・↑/↓ 調速・R 重設'}
          </span>
        </div>
      </CanvasLegendBox>

      {layout.nodeCount === 0 ? (
        <div className="flex h-full w-full items-center justify-center p-8 text-center">
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-8 py-6">
            <p className="text-sm font-semibold text-slate-700">
              {isEn ? 'Tree is currently empty' : '目前為空樹'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isEn
                ? 'Enter level-order values above, click "Generate", or import a .txt/.csv/.json file.'
                : '請在上方輸入層序資料、點擊「隨機產生」，或匯入 .txt/.csv/.json 檔案。'}
            </p>
          </div>
        </div>
      ) : (
        <svg
          data-export-canvas="true"
          className="h-full w-full"
          role="img"
          aria-label={`二元樹視覺化畫布，共 ${layout.nodeCount} 個節點`}
        >
          <g
            data-export-content="true"
            transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.scale})`}
            className={isWipingTree ? 'cbs-tree-wipe-out' : undefined}
          >
            {/* 邊線層（端點內縮至節點圓周外緣，避免 Apple 液態玻璃節點內部透出底層線段） */}
            {layout.edges.map((edge) => {
              const clipped = clipLineToCircleBoundary(
                edge.x1,
                edge.y1,
                edge.x2,
                edge.y2,
                NODE_RADIUS,
              );
              if (!clipped) return null;
              const isOnPath =
                displayOptions.showPathHighlight &&
                hoveredPath.nodeIdSet.has(edge.fromId) &&
                hoveredPath.nodeIdSet.has(edge.toId);
              return (
                <line
                  key={edge.id}
                  x1={clipped.x1}
                  y1={clipped.y1}
                  x2={clipped.x2}
                  y2={clipped.y2}
                  stroke={isOnPath ? '#f59e0b' : '#94a3b8'}
                  strokeWidth={isOnPath ? 3.5 : 2}
                  strokeLinecap="round"
                />
              );
            })}

            {/* 節點層 */}
            {layout.nodes.map((node) => {
              const displayLabel = truncateLabel(node.value);
              const info = inspectorMap?.get(node.id);
              const isMatched = matchedNodeId === node.id;
              const isMissed = missedNodeId === node.id;
              const isActive = activeNodeId === node.id;
              const isPinnedNode = isPinned && pinnedNodeId === node.id;
              const isHoveredNode = hoveredNodeId === node.id;
              const showQuickActions =
                (isHoveredNode || isPinnedNode) &&
                Boolean(onQuickAddChild || onQuickDeleteNode);
              const canAddLeft = Boolean(onQuickAddChild) && info?.leftChildValue === null;
              const canAddRight = Boolean(onQuickAddChild) && info?.rightChildValue === null;
              const isVisited = visitedNodeIds?.has(node.id) ?? false;
              const isOnPath =
                displayOptions.showPathHighlight && hoveredPath.nodeIdSet.has(node.id);

              const classifyColor = nodeClassifyColors?.get(node.id);
              const fillColor = isMatched
                ? '#ec4899'
                : isMissed
                  ? '#ef4444'
                  : isActive
                    ? classifyColor
                      ? classifyColor.stroke
                      : '#10b981'
                    : isVisited
                      ? classifyColor
                        ? classifyColor.fill
                        : '#d1fae5'
                      : node.isRoot
                        ? '#fef3c7'
                        : '#ffffff';
              const strokeColor = isMatched
                ? '#be185d'
                : isMissed
                  ? '#b91c1c'
                  : isActive
                    ? classifyColor
                      ? classifyColor.stroke
                      : '#047857'
                    : isOnPath
                      ? '#f59e0b'
                      : isVisited
                        ? classifyColor
                          ? classifyColor.stroke
                          : '#10b981'
                        : node.isRoot
                          ? '#d97706'
                          : '#4f46e5';
              const textColor = isMatched || isMissed || isActive ? '#ffffff' : '#0f172a';
              const nodeScale = isMatched ? 1.24 : isMissed ? 1.16 : isActive ? 1.08 : 1;

              return (
                <g
                  key={node.id}
                  data-demo-id={node.id === layout.nodes[0]?.id ? 'tree-canvas-root-node' : undefined}
                  transform={`translate(${node.x}, ${node.y})`}
                  style={
                    dimOutsideClassify && !classifyColor
                      ? { opacity: 0.34, transition: 'opacity 220ms ease' }
                      : { transition: 'opacity 220ms ease' }
                  }
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => {
                    setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                    longPress.cancelPress();
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0 || !onQuickEditNode) return;
                    event.stopPropagation();
                    longPress.startPress(node.id, event.clientX, event.clientY, () =>
                      openInlinePrompt('edit', node.id, node.value),
                    );
                  }}
                  onPointerMove={(event) => longPress.movePress(event.clientX, event.clientY)}
                  onPointerUp={() => longPress.cancelPress()}
                  onPointerCancel={() => longPress.cancelPress()}
                  onClick={(event) => {
                    if (dragMovedRef.current) {
                      return;
                    }
                    event.stopPropagation();
                    onPinnedNodeChange?.(pinnedNodeId === node.id ? null : node.id);
                  }}
                  onDoubleClick={(event) => {
                    if (!onQuickEditNode) {
                      return;
                    }
                    event.stopPropagation();
                    openInlinePrompt('edit', node.id, node.value);
                  }}
                  className="cursor-pointer"
                >
                  {/* 擴大滑鼠感應熱區，讓滑鼠從節點移往 Canva 風格浮動按鈕時不閃爍消失 */}
                  {showQuickActions ? (
                    <circle r={NODE_RADIUS + 26} fill="transparent" />
                  ) : null}

                  <g
                    key={bloomSeq > 0 && layout.nodes.length <= 60 ? `bloom-${bloomSeq}` : 'steady'}
                    className={
                      bloomSeq > 0 && layout.nodes.length <= 60 ? 'cbs-node-bloom' : undefined
                    }
                    style={
                      bloomSeq > 0 && layout.nodes.length <= 60
                        ? ({ '--bloom-depth': node.depth } as CSSProperties)
                        : undefined
                    }
                  >
                    {completionWaveNodeId === node.id ? (
                      <>
                        <circle
                          r={NODE_RADIUS + 4}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth={3}
                          className="cbs-completion-wave pointer-events-none"
                        />
                        <circle
                          r={NODE_RADIUS + 4}
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          className="cbs-completion-wave cbs-completion-wave-delay pointer-events-none"
                        />
                      </>
                    ) : null}
                    <g
                      className={`tree-node-anim ${
                      longPress.poppedId === node.id
                        ? 'node-spring-pop'
                        : isHoveredNode
                          ? 'node-hover-breathe'
                          : ''
                    }`}
                    style={{ transform: `scale(${nodeScale})` }}
                  >
                    {longPress.pressingId === node.id ? (
                      <NodeLongPressRing
                        radius={NODE_RADIUS}
                        isAppleSkin={isAppleSkin}
                        isDark={isDark}
                      />
                    ) : isHoveredNode ? (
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
                    {isMatched ? (
                      <circle
                        r={NODE_RADIUS + 8}
                        fill="none"
                        stroke="#ec4899"
                        strokeWidth={3}
                        strokeOpacity={0.55}
                      />
                    ) : isMissed ? (
                      <circle
                        r={NODE_RADIUS + 8}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth={3}
                        strokeOpacity={0.7}
                      />
                    ) : isActive ? (
                      <circle
                        r={NODE_RADIUS + 6}
                        fill="none"
                        stroke={classifyColor ? classifyColor.stroke : '#10b981'}
                        strokeWidth={2.5}
                        strokeOpacity={0.55}
                      />
                    ) : isPinnedNode ? (
                      <circle
                        r={NODE_RADIUS + 3}
                        fill="none"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />
                    ) : isOnPath ? (
                      <circle
                        r={NODE_RADIUS + 5}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        strokeOpacity={0.55}
                      />
                    ) : null}

                    {displayOptions.showRootBadge && node.isRoot ? (
                      <g transform={`translate(0, ${-NODE_RADIUS - 14})`}>
                        <rect
                          x={-24}
                          y={-10}
                          width={48}
                          height={18}
                          rx={9}
                          fill="#f59e0b"
                        />
                        <text
                          x={0}
                          y={2}
                          textAnchor="middle"
                          fontSize={10}
                          fontWeight={700}
                          fill="#ffffff"
                        >
                          ROOT
                        </text>
                      </g>
                    ) : null}

                    <circle
                      r={NODE_RADIUS}
                      fill={isAppleSkin ? 'transparent' : fillColor}
                      stroke={isAppleSkin ? 'none' : strokeColor}
                      strokeWidth={isMatched || isActive || isOnPath ? 3.5 : node.isRoot ? 3 : 2.25}
                      className="tree-node-circle"
                    />

                    {isAppleSkin ? (
                      <AppleGlassNodeOrb
                        radius={NODE_RADIUS}
                        accentColor={
                          isMatched || isActive || isVisited || isOnPath || node.isRoot
                            ? strokeColor
                            : undefined
                        }
                        tintColor={
                          isMatched
                            ? '#ec4899'
                            : isActive || isVisited
                              ? classifyColor
                                ? classifyColor.stroke
                                : '#10b981'
                              : undefined
                        }
                      />
                    ) : null}

                    {isHoveredNode && longPress.pressingId !== node.id && onQuickEditNode ? (
                      <NodeHoldHintPill y={NODE_RADIUS + 20} isEn={isEn} />
                    ) : null}

                    <text
                      x={0}
                      y={0}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={displayLabel.length > 4 ? 11 : 13}
                      fontWeight={700}
                      fill={isAppleSkin ? (isDark ? '#f8fafc' : '#0f172a') : textColor}
                      className="pointer-events-none select-none"
                    >
                      {displayLabel}
                    </text>

                    {/* Canva 風格浮動快捷按鈕（含滑鼠呼吸浮動動畫）：刪除（右上）與新增左右子節點（左下／右下） */}
                    {showQuickActions && onQuickDeleteNode ? (
                      <g
                        transform={`translate(${NODE_RADIUS + 6}, ${-NODE_RADIUS - 4})`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          onQuickDeleteNode(node.id);
                        }}
                        className="cursor-pointer"
                      >
                        <g className="node-quick-btn node-quick-btn-delete">
                          <title>{isEn ? 'Delete node' : '刪除此節點'}</title>
                          <circle
                            r={10}
                            fill="#f8fafc"
                            stroke="#e2a8b0"
                            strokeWidth={1.6}
                          />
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
                    ) : null}

                    {showQuickActions && canAddLeft && onQuickAddChild ? (
                      <g
                        transform={`translate(${-NODE_RADIUS - 6}, ${NODE_RADIUS + 6})`}
                        onPointerEnter={() => setHoveredAddTarget({ nodeId: node.id, side: 'left' })}
                        onPointerLeave={() =>
                          setHoveredAddTarget((prev) =>
                            prev?.nodeId === node.id && prev.side === 'left' ? null : prev,
                          )
                        }
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          setHoveredAddTarget(null);
                          openInlinePrompt('add-left', node.id, node.value);
                        }}
                        className="cursor-pointer"
                      >
                        <circle r={12} fill="transparent" />
                        <g className="node-quick-btn">
                          <title>{isEn ? 'Add left child' : '新增左子節點'}</title>
                          <circle
                            r={10}
                            fill="#f1f5f9"
                            stroke="#94a3b8"
                            strokeWidth={1.6}
                          />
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
                    ) : null}

                    {showQuickActions && canAddRight && onQuickAddChild ? (
                      <g
                        transform={`translate(${NODE_RADIUS + 6}, ${NODE_RADIUS + 6})`}
                        onPointerEnter={() => setHoveredAddTarget({ nodeId: node.id, side: 'right' })}
                        onPointerLeave={() =>
                          setHoveredAddTarget((prev) =>
                            prev?.nodeId === node.id && prev.side === 'right' ? null : prev,
                          )
                        }
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          setHoveredAddTarget(null);
                          openInlinePrompt('add-right', node.id, node.value);
                        }}
                        className="cursor-pointer"
                      >
                        <circle r={12} fill="transparent" />
                        <g className="node-quick-btn">
                          <title>{isEn ? 'Add right child' : '新增右子節點'}</title>
                          <circle
                            r={10}
                            fill="#f1f5f9"
                            stroke="#94a3b8"
                            strokeWidth={1.6}
                          />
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
                    ) : null}

                    {displayOptions.showDegree && info ? (
                      <g transform={`translate(${NODE_RADIUS - 2}, ${NODE_RADIUS - 2})`}>
                        <rect
                          x={-11}
                          y={-8}
                          width={22}
                          height={15}
                          rx={7}
                          fill="#334155"
                        />
                        <text
                          x={0}
                          y={0}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={9}
                          fontWeight={700}
                          fill="#ffffff"
                        >
                          d{info.degree}
                        </text>
                      </g>
                    ) : null}

                    {displayOptions.showDepth && info ? (
                      <g transform={`translate(${-NODE_RADIUS + 2}, ${NODE_RADIUS - 2})`}>
                        <rect
                          x={-11}
                          y={-8}
                          width={22}
                          height={15}
                          rx={7}
                          fill="#4f46e5"
                        />
                        <text
                          x={0}
                          y={0}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={9}
                          fontWeight={700}
                          fill="#ffffff"
                        >
                          L{info.level}
                        </text>
                      </g>
                    ) : null}
                    </g>
                  </g>
                </g>
              );
            })}

            {/* 靈動島液態分離新增節點預覽圖層（獨立 pointer-events-none，零干擾熱區） */}
            {ghostPreview ? (
              <DynamicIslandAddOverlay
                parentX={ghostPreview.parentX}
                parentY={ghostPreview.parentY}
                targetX={ghostPreview.targetX}
                targetY={ghostPreview.targetY}
                side={ghostPreview.side}
                nodeRadius={NODE_RADIUS}
                isDark={isDark}
                isEditing={ghostPreview.isEditing}
                previewLabel={ghostPreview.isEditing ? inlineInput : undefined}
              />
            ) : null}

            {/* 外部待插入節點（沿著比對路徑平滑滑入樹中） */}
            {incomingAnchor ? (
              <g className="pointer-events-none">
                <line
                  x1={incomingAnchor.x}
                  y1={incomingAnchor.y}
                  x2={incomingAnchor.targetX}
                  y2={incomingAnchor.targetY}
                  stroke="#ec4899"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                />
                <g
                  style={{
                    transform: `translate(${incomingAnchor.x}px, ${incomingAnchor.y}px)`,
                    transition: 'transform var(--anim-duration, 360ms) cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <circle
                    r={NODE_RADIUS + 5}
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                  <circle
                    r={NODE_RADIUS}
                    fill="#ec4899"
                    stroke="#be185d"
                    strokeWidth={3}
                  />
                  <text
                    x={0}
                    y={-NODE_RADIUS - 10}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={700}
                    fill="#be185d"
                  >
                    {isEn ? 'Incoming' : '待插入'}
                  </text>
                  <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={13}
                    fontWeight={700}
                    fill="#ffffff"
                  >
                    {truncateLabel(incomingAnchor.value)}
                  </text>
                </g>
              </g>
            ) : null}
          </g>
        </svg>
      )}

      {/* 就地新增／編輯節點浮動輸入小膠囊（含結構約束報錯提示） */}
      {inlinePrompt ? (
        <div
          key={`${inlinePrompt.mode}-${inlinePrompt.nodeId}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className="absolute left-1/2 top-3 z-30 w-[min(92%,22rem)] -translate-x-1/2"
        >
          <div className="animate-node-prompt-pop liquid-glass origin-top rounded-2xl border border-indigo-200/80 p-3 shadow-xl dark:border-indigo-500/40">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            <span>
              {inlinePrompt.mode === 'edit'
                ? isEn
                  ? `Edit node "${inlinePrompt.nodeValue}"`
                  : `修改節點「${inlinePrompt.nodeValue}」資料`
                : inlinePrompt.mode === 'add-left'
                  ? isEn
                    ? `Add left child to "${inlinePrompt.nodeValue}"`
                    : `新增「${inlinePrompt.nodeValue}」的左子節點`
                  : isEn
                    ? `Add right child to "${inlinePrompt.nodeValue}"`
                    : `新增「${inlinePrompt.nodeValue}」的右子節點`}
            </span>
            <button
              type="button"
              onClick={() => {
                setInlinePrompt(null);
                setInlineError(null);
              }}
              aria-label={isEn ? 'Close' : '關閉'}
              className="rounded-md px-1.5 py-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            >
              ✕
            </button>
          </div>
          <form
            className="mt-2 flex items-center gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              handleInlineSubmit();
            }}
          >
            <input
              type="text"
              data-demo-id="tree-inline-edit-input"
              autoFocus
              value={inlineInput}
              onChange={(event) => {
                setInlineInput(event.target.value);
                if (inlineError) {
                  setInlineError(null);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  setInlinePrompt(null);
                  setInlineError(null);
                }
              }}
              placeholder={isEn ? 'Enter number or label…' : '輸入數字或資料…'}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              data-demo-id="tree-inline-edit-submit"
              className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              {isEn ? 'Apply' : '確定'}
            </button>
          </form>
          {inlineError ? (
            <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/60 dark:text-rose-200">
              ⚠ {inlineError}
            </p>
          ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
