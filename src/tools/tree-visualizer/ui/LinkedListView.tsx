import type { PointerEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasLegendBox } from '../../../shell/CanvasLegendBox';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import {
  AppleGlassNodeOrb,
  AppleLiquidRipple,
  NodeHoldHintPill,
  NodeLongPressRing,
} from '../../../shell/AppleGlassNodeEffects';
import { usePreferences } from '../../../shell/preferences';
import { useSupernovaFitListener } from '../../../shell/supernovaEvents';
import { useCanvasTouchGestures } from '../../../shell/useCanvasTouchGestures';
import { useLongPressEdit } from '../../../shell/useLongPressEdit';
import type { LinkedListAnimationFrame } from '../logic/linkedList';
import type {
  FlattenedListNode,
  NodeClassifyColor,
  TreeLayoutResult,
} from '../logic/types';

export type LinkedSubMode = 'binary-pointers' | 'singly-flattened';

interface LinkedListViewProps {
  readonly subMode: LinkedSubMode;
  readonly pointerLayout: TreeLayoutResult;
  readonly flattenedList: readonly FlattenedListNode[];
  readonly displayedFlatValues: readonly string[];
  readonly activeListFrame: LinkedListAnimationFrame | null;
  readonly activeNodeId: string | null;
  readonly missedNodeId?: string | null;
  readonly visitedNodeIds: ReadonlySet<string>;
  readonly nodeClassifyColors?: ReadonlyMap<string, NodeClassifyColor>;
  readonly dimOutsideClassify?: boolean;
  readonly showZoomBar?: boolean;
  readonly onQuickAddChild?: (
    nodeId: string,
    side: 'left' | 'right',
    value: string,
  ) => string | null;
  readonly onQuickEditNode?: (nodeId: string, nextValue: string) => string | null;
  readonly onQuickDeleteNode?: (nodeId: string) => void;
  readonly onQuickInsertListNode?: (value: string, pos: number) => void;
  readonly onQuickEditListNode?: (index: number, nextValue: string) => void;
  readonly onQuickDeleteListNode?: (value: string) => void;
}

interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

const BOX_W = 108;
const BOX_H = 38;
const PTR_W = 26;
const VAL_W = BOX_W - PTR_W * 2; // 56

const FLAT_W = 92;
const FLAT_H = 40;
const FLAT_PTR_W = 28;
const FLAT_VAL_W = FLAT_W - FLAT_PTR_W; // 64
const FLAT_GAP = 42;

const MIN_SCALE = 0.2;
const MAX_SCALE = 2.5;

function truncateLabel(value: string, maxChars = 6): string {
  if (value.length <= maxChars) {
    return value;
  }
  return `${value.slice(0, maxChars - 1)}…`;
}

export function LinkedListView({
  subMode,
  pointerLayout,
  flattenedList,
  displayedFlatValues,
  activeListFrame,
  activeNodeId,
  missedNodeId = null,
  visitedNodeIds,
  nodeClassifyColors,
  dimOutsideClassify = false,
  showZoomBar = true,
  onQuickAddChild,
  onQuickEditNode,
  onQuickDeleteNode,
  onQuickInsertListNode,
  onQuickEditListNode,
  onQuickDeleteListNode,
}: LinkedListViewProps) {
  const { locale, uiSkin, theme } = usePreferences();
  const isAppleSkin = uiSkin === 'apple';
  const isDark = theme === 'dark';
  const isEn = locale === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [inlinePrompt, setInlinePrompt] = useState<{
    readonly mode: 'add-left' | 'add-right' | 'edit' | 'list-insert' | 'list-edit';
    readonly targetId: string;
    readonly label: string;
    readonly insertIndex?: number;
  } | null>(null);
  const [inlineInput, setInlineInput] = useState<string>('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const longPress = useLongPressEdit();

  const openInlinePrompt = (
    mode: 'add-left' | 'add-right' | 'edit' | 'list-insert' | 'list-edit',
    targetId: string,
    label: string,
    insertIndex?: number,
  ) => {
    setInlinePrompt({ mode, targetId, label, insertIndex });
    setInlineInput(mode === 'edit' || mode === 'list-edit' ? label : '');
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
    if (inlinePrompt.mode === 'list-insert') {
      onQuickInsertListNode?.(trimmed, inlinePrompt.insertIndex ?? 0);
      setInlinePrompt(null);
      setInlineInput('');
      setInlineError(null);
      return;
    }
    if (inlinePrompt.mode === 'list-edit') {
      onQuickEditListNode?.(inlinePrompt.insertIndex ?? 0, trimmed);
      setInlinePrompt(null);
      setInlineInput('');
      setInlineError(null);
      return;
    }
    const error =
      inlinePrompt.mode === 'edit'
        ? (onQuickEditNode?.(inlinePrompt.targetId, trimmed) ?? null)
        : inlinePrompt.mode === 'add-left'
          ? (onQuickAddChild?.(inlinePrompt.targetId, 'left', trimmed) ?? null)
          : (onQuickAddChild?.(inlinePrompt.targetId, 'right', trimmed) ?? null);
    if (error) {
      setInlineError(error);
      return;
    }
    setInlinePrompt(null);
    setInlineInput('');
    setInlineError(null);
  };
  const dragOriginRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const childEdgeMap = useMemo(() => {
    const map = new Map<string, { leftEdgeId: string | null; rightEdgeId: string | null }>();
    for (const edge of pointerLayout.edges) {
      const entry = map.get(edge.fromId) ?? { leftEdgeId: null, rightEdgeId: null };
      if (edge.side === 'left') {
        entry.leftEdgeId = edge.id;
      } else {
        entry.rightEdgeId = edge.id;
      }
      map.set(edge.fromId, entry);
    }
    return map;
  }, [pointerLayout.edges]);

  // 預先建立子→父邊索引表（僅在拓撲變更時重建，讓懸停路徑查詢從 O(N) 降至 O(H)）
  const parentEdgeByChild = useMemo(() => {
    const map = new Map<string, { readonly fromId: string; readonly edgeId: string }>();
    for (const edge of pointerLayout.edges) {
      map.set(edge.toId, { fromId: edge.fromId, edgeId: edge.id });
    }
    return map;
  }, [pointerLayout.edges]);

  // 從根節點到目前 Hover 節點的路徑集合（O(H) 迭代回溯，零遞迴、懸停時零 O(N) 重建）
  const pointerHoverPath = useMemo(() => {
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    if (!hoveredKey || subMode !== 'binary-pointers') {
      return { nodeIds, edgeIds };
    }
    let current: string | null = hoveredKey;
    while (current) {
      if (nodeIds.has(current)) {
        break;
      }
      nodeIds.add(current);
      const parentInfo = parentEdgeByChild.get(current);
      if (!parentInfo) {
        break;
      }
      edgeIds.add(parentInfo.edgeId);
      current = parentInfo.fromId;
    }
    return { nodeIds, edgeIds };
  }, [hoveredKey, parentEdgeByChild, subMode]);

  const hoveredFlatIndex = useMemo(() => {
    if (!hoveredKey || !hoveredKey.startsWith('flat-')) {
      return -1;
    }
    const parts = hoveredKey.split('-');
    const parsed = Number(parts[1]);
    return Number.isInteger(parsed) ? parsed : -1;
  }, [hoveredKey]);

  const flatTotalWidth = useMemo(() => {
    if (displayedFlatValues.length === 0) {
      return 240;
    }
    // HEAD(90) + nodes + NULL(54) + margins
    return 120 + displayedFlatValues.length * (FLAT_W + FLAT_GAP) + 90;
  }, [displayedFlatValues.length]);

  const contentWidth =
    subMode === 'binary-pointers' ? pointerLayout.width + 40 : flatTotalWidth;
  const contentHeight =
    subMode === 'binary-pointers' ? pointerLayout.height + 60 : 200;

  const hasContent =
    subMode === 'binary-pointers' ? pointerLayout.nodeCount > 0 : displayedFlatValues.length > 0;

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || !hasContent) {
      setViewport({ x: 0, y: 0, scale: 1 });
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const scaleX = (rect.width - 48) / contentWidth;
    const scaleY = (rect.height - 64) / contentHeight;
    const nextScale = Math.min(1.15, Math.max(MIN_SCALE, Math.min(scaleX, scaleY)));
    const nextX = (rect.width - contentWidth * nextScale) / 2;
    const nextY = (rect.height - contentHeight * nextScale) / 2;
    setViewport({ x: nextX, y: nextY, scale: nextScale });
  }, [contentHeight, contentWidth, hasContent]);

  useEffect(() => {
    fitToView();
  }, [fitToView]);

  useSupernovaFitListener(fitToView);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const handleWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.1 : 0.9;
      setViewport((prev) => ({
        ...prev,
        scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor)),
      }));
    };
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  useCanvasTouchGestures({
    containerRef,
    viewport,
    setViewport,
    minScale: MIN_SCALE,
    maxScale: MAX_SCALE,
  });

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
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
    setViewport((prev) => ({
      ...prev,
      x: origin.vx + (event.clientX - origin.x),
      y: origin.vy + (event.clientY - origin.y),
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

  const rootNode = pointerLayout.nodes.find((n) => n.isRoot) ?? null;

  return (
    <div
      ref={containerRef}
      data-interactive-canvas="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative flex-1 touch-none overflow-hidden bg-slate-50 select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* 右上角：縮放控制與左下角圖例 */}
      {showZoomBar ? (
        <>
          <CanvasZoomBar
            scale={viewport.scale}
            onZoomOut={() => zoomBy(0.85)}
            onZoomIn={() => zoomBy(1.15)}
            onFitToView={fitToView}
          />

          <CanvasLegendBox visible={showZoomBar}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                {isEn ? '●──▶ Pointer to child/next' : '●──▶ 指標指向子節點'}
              </span>
              <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                {isEn ? '╱ = NULL pointer' : '╱ 代表 NULL（空指標）'}
              </span>
              <span className="text-slate-400">
                {isEn ? 'Drag to pan · Scroll to zoom' : '拖曳平移・滾輪縮放'}
              </span>
            </div>
          </CanvasLegendBox>
        </>
      ) : null}

      {!hasContent ? (
        <div className="flex h-full w-full items-center justify-center p-8 text-center">
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-8 py-6">
            <p className="text-sm font-semibold text-slate-700">
              {isEn ? 'Tree is empty (ROOT → NULL)' : '目前為空樹（ROOT → NULL）'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isEn
                ? 'Enter node values or click "Generate" in Build Tree.'
                : '請在「建立樹」輸入節點資料或點擊「隨機產生」。'}
            </p>
          </div>
        </div>
      ) : (
        <svg
          data-export-canvas="true"
          className="h-full w-full"
          role="img"
          aria-label="鏈結串列指標結構視覺化畫布"
        >
          <defs>
            <marker
              id="ptr-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#4f46e5" />
            </marker>
            <marker
              id="root-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#d97706" />
            </marker>
          </defs>

          {subMode === 'binary-pointers' ? (
            <g
              data-export-content="true"
              transform={`translate(${viewport.x + 20}, ${viewport.y + 42}) scale(${viewport.scale})`}
            >
              {/* ROOT 指標入口箭頭 */}
              {rootNode ? (
                <g>
                  <rect
                    x={rootNode.x - 28}
                    y={rootNode.y - BOX_H / 2 - 44}
                    width={56}
                    height={20}
                    rx={6}
                    fill="#f59e0b"
                  />
                  <text
                    x={rootNode.x}
                    y={rootNode.y - BOX_H / 2 - 34}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={10}
                    fontWeight={700}
                    fill="#ffffff"
                  >
                    ROOT
                  </text>
                  <line
                    x1={rootNode.x}
                    y1={rootNode.y - BOX_H / 2 - 24}
                    x2={rootNode.x}
                    y2={rootNode.y - BOX_H / 2 - 3}
                    stroke="#d97706"
                    strokeWidth={2}
                    markerEnd="url(#root-arrow)"
                  />
                </g>
              ) : null}

              {/* [ left | val | right ] 節點方塊 */}
              {pointerLayout.nodes.map((node) => {
                const isMissed = missedNodeId === node.id;
                const isActive = activeNodeId === node.id;
                const isVisited = visitedNodeIds.has(node.id);
                const children = childEdgeMap.get(node.id) ?? { leftEdgeId: null, rightEdgeId: null };
                const isLeftPtrHot =
                  children.leftEdgeId !== null && pointerHoverPath.edgeIds.has(children.leftEdgeId);
                const isRightPtrHot =
                  children.rightEdgeId !== null && pointerHoverPath.edgeIds.has(children.rightEdgeId);
                const leftX = -BOX_W / 2;
                const topY = -BOX_H / 2;
                const label = truncateLabel(node.value);

                const classifyColor = nodeClassifyColors?.get(node.id);
                const isOnHoverPath = pointerHoverPath.nodeIds.has(node.id);
                const borderColor = isMissed
                  ? '#b91c1c'
                  : isActive
                    ? classifyColor
                      ? classifyColor.stroke
                      : '#047857'
                    : isOnHoverPath
                      ? '#f59e0b'
                      : isVisited
                        ? classifyColor
                          ? classifyColor.stroke
                          : '#10b981'
                        : node.isRoot
                          ? '#d97706'
                          : '#4f46e5';
                const valBg = isMissed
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
                const valText = isMissed || isActive ? '#ffffff' : '#0f172a';

                const isHovered = hoveredKey === node.id;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    style={
                      dimOutsideClassify && !classifyColor
                        ? { opacity: 0.34, transition: 'opacity 220ms ease' }
                        : { transition: 'opacity 220ms ease' }
                    }
                    onMouseEnter={() => setHoveredKey(node.id)}
                    onMouseLeave={() => {
                      setHoveredKey((prev) => (prev === node.id ? null : prev));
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
                    onDoubleClick={(event) => {
                      if (!onQuickEditNode) {
                        return;
                      }
                      event.stopPropagation();
                      openInlinePrompt('edit', node.id, node.value);
                    }}
                    className="cursor-pointer"
                  >
                    {isHovered ? (
                      <rect
                        x={leftX - 20}
                        y={topY - 20}
                        width={BOX_W + 40}
                        height={BOX_H + 40}
                        fill="transparent"
                      />
                    ) : null}
                    <g
                      className={
                        longPress.poppedId === node.id
                          ? 'node-spring-pop'
                          : isHovered
                            ? 'node-hover-breathe'
                            : ''
                      }
                    >
                      {longPress.pressingId === node.id ? (
                        <NodeLongPressRing
                          shape="rect"
                          x={leftX - 5}
                          y={topY - 5}
                          width={BOX_W + 10}
                          height={BOX_H + 10}
                          rx={9}
                          isAppleSkin={isAppleSkin}
                          isDark={isDark}
                        />
                      ) : null}

                      {isHovered ? (
                        isAppleSkin ? (
                          <AppleLiquidRipple shape="rect" boxWidth={BOX_W} boxHeight={BOX_H} />
                        ) : (
                          <>
                            <rect
                              x={leftX - 3}
                              y={topY - 3}
                              width={BOX_W + 6}
                              height={BOX_H + 6}
                              rx={8}
                              fill="none"
                              stroke={borderColor}
                              strokeWidth={2.5}
                              className="node-hover-halo"
                            />
                            <rect
                              x={leftX - 3}
                              y={topY - 3}
                              width={BOX_W + 6}
                              height={BOX_H + 6}
                              rx={8}
                              fill="none"
                              stroke={borderColor}
                              strokeWidth={1.8}
                              className="node-hover-halo"
                              style={{ animationDelay: '0.55s' }}
                            />
                          </>
                        )
                      ) : null}

                      {/* 外框底色 */}
                    <rect
                      x={leftX}
                      y={topY}
                      width={BOX_W}
                      height={BOX_H}
                      rx={6}
                      fill={isAppleSkin ? 'transparent' : '#f8fafc'}
                      stroke={isAppleSkin ? 'none' : borderColor}
                      strokeWidth={isActive ? 3 : 2}
                    />
                    {isAppleSkin ? (
                      <AppleGlassNodeOrb
                        x={leftX}
                        y={topY}
                        width={BOX_W}
                        height={BOX_H}
                        roundedClass="rounded-lg"
                        accentColor={
                          isHovered || isOnHoverPath
                            ? '#f59e0b'
                            : isActive || isVisited || node.isRoot
                              ? borderColor
                              : undefined
                        }
                        tintColor={
                          isActive || isVisited
                            ? classifyColor
                              ? classifyColor.stroke
                              : '#10b981'
                            : undefined
                        }
                      />
                    ) : null}

                    {isHovered && longPress.pressingId !== node.id && onQuickEditNode ? (
                      <NodeHoldHintPill y={BOX_H / 2 + 20} isEn={isEn} />
                    ) : null}

                    {/* 中央資料格 */}
                    <rect
                      x={leftX + PTR_W}
                      y={topY}
                      width={VAL_W}
                      height={BOX_H}
                      fill={
                        isAppleSkin
                          ? isActive || isOnHoverPath || isVisited
                            ? valBg
                            : 'transparent'
                          : valBg
                      }
                      fillOpacity={isAppleSkin ? 0.35 : 1}
                      className="pointer-events-none"
                    />

                    {/* 隔線 */}
                    <line
                      x1={leftX + PTR_W}
                      y1={topY}
                      x2={leftX + PTR_W}
                      y2={topY + BOX_H}
                      stroke={borderColor}
                      strokeWidth={1.5}
                    />
                    <line
                      x1={leftX + PTR_W + VAL_W}
                      y1={topY}
                      x2={leftX + PTR_W + VAL_W}
                      y2={topY + BOX_H}
                      stroke={borderColor}
                      strokeWidth={1.5}
                    />

                    {/* 左指標格：有指標畫圓點，無指標畫斜線 NULL */}
                    {children.leftEdgeId ? (
                      <circle
                        cx={leftX + PTR_W / 2}
                        cy={0}
                        r={isLeftPtrHot ? 4.2 : 3.5}
                        fill={isLeftPtrHot ? '#f59e0b' : '#4f46e5'}
                      />
                    ) : (
                      <line
                        x1={leftX + 5}
                        y1={topY + BOX_H - 6}
                        x2={leftX + PTR_W - 5}
                        y2={topY + 6}
                        stroke="#94a3b8"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                      />
                    )}

                    {/* 右指標格：有指標畫圓點，無指標畫斜線 NULL */}
                    {children.rightEdgeId ? (
                      <circle
                        cx={leftX + PTR_W + VAL_W + PTR_W / 2}
                        cy={0}
                        r={isRightPtrHot ? 4.2 : 3.5}
                        fill={isRightPtrHot ? '#f59e0b' : '#4f46e5'}
                      />
                    ) : (
                      <line
                        x1={leftX + PTR_W + VAL_W + 5}
                        y1={topY + BOX_H - 6}
                        x2={leftX + BOX_W - 5}
                        y2={topY + 6}
                        stroke="#94a3b8"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                      />
                    )}

                    {/* 節點值 */}
                    <text
                      x={0}
                      y={0}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={label.length > 4 ? 11 : 13}
                      fontWeight={700}
                      fill={isAppleSkin ? (isDark ? '#f8fafc' : '#0f172a') : valText}
                      className="pointer-events-none select-none"
                    >
                      {label}
                    </text>

                    {/* 低飽和 Canva 風格浮動快捷按鈕 */}
                    {isHovered && onQuickDeleteNode ? (
                      <g
                        transform={`translate(${BOX_W / 2 + 4}, ${-BOX_H / 2 - 4})`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          onQuickDeleteNode(node.id);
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
                    ) : null}

                    {isHovered && !children.leftEdgeId && onQuickAddChild ? (
                      <g
                        transform={`translate(${-BOX_W / 2 + 6}, ${BOX_H / 2 + 12})`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          openInlinePrompt('add-left', node.id, node.value);
                        }}
                        className="cursor-pointer"
                      >
                        <g className="node-quick-btn">
                          <title>{isEn ? 'Add left child' : '新增左子節點'}</title>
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
                    ) : null}

                    {isHovered && !children.rightEdgeId && onQuickAddChild ? (
                      <g
                        transform={`translate(${BOX_W / 2 - 6}, ${BOX_H / 2 + 12})`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          openInlinePrompt('add-right', node.id, node.value);
                        }}
                        className="cursor-pointer"
                      >
                        <g className="node-quick-btn">
                          <title>{isEn ? 'Add right child' : '新增右子節點'}</title>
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
                    ) : null}
                    </g>
                  </g>
                );
              })}

              {/* 指標箭頭曲線（從 left / right 格子圓點連到子節點頂部） */}
              {pointerLayout.edges.map((edge) => {
                const startX =
                  edge.side === 'left'
                    ? edge.x1 - BOX_W / 2 + PTR_W / 2
                    : edge.x1 + BOX_W / 2 - PTR_W / 2;
                const startY = edge.y1 + 3;
                const endX = edge.x2;
                const endY = edge.y2 - BOX_H / 2 - 3;
                const midY = (startY + endY) / 2;

                const isPathEdge = pointerHoverPath.edgeIds.has(edge.id);

                return (
                  <path
                    key={edge.id}
                    d={`M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`}
                    fill="none"
                    stroke={isPathEdge ? '#f59e0b' : '#4f46e5'}
                    strokeWidth={isPathEdge ? 3.5 : 2}
                    markerEnd={isPathEdge ? 'url(#root-arrow)' : 'url(#ptr-arrow)'}
                  />
                );
              })}
            </g>
          ) : (
            /* 單向鏈結串列拉平視角：HEAD -> [val|next] -> [val|next] -> NULL */
            <g
              data-export-content="true"
              transform={`translate(${viewport.x}, ${viewport.y + 80}) scale(${viewport.scale})`}
            >
              {/* HEAD */}
              <rect x={24} y={-14} width={54} height={28} rx={6} fill="#f59e0b" />
              <text
                x={51}
                y={0}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                fontWeight={700}
                fill="#ffffff"
              >
                HEAD
              </text>
              <line
                x1={78}
                y1={0}
                x2={114}
                y2={0}
                stroke="#d97706"
                strokeWidth={2}
                markerEnd="url(#root-arrow)"
              />

              {displayedFlatValues.map((val, idx) => {
                const x = 120 + idx * (FLAT_W + FLAT_GAP);
                const treeNodeId = flattenedList[idx]?.nodeId ?? null;
                const isMatched = activeListFrame?.matchedIndex === idx;
                const isMissed =
                  activeListFrame === null && treeNodeId !== null && missedNodeId === treeNodeId;
                const isActive =
                  activeListFrame !== null
                    ? activeListFrame.activeIndex === idx
                    : treeNodeId !== null && activeNodeId === treeNodeId;
                const isVisited =
                  activeListFrame === null &&
                  treeNodeId !== null &&
                  visitedNodeIds.has(treeNodeId);

                const isOnFlatPath = hoveredFlatIndex >= 0 && idx <= hoveredFlatIndex;
                const borderColor = isMatched
                  ? '#be185d'
                  : isMissed
                    ? '#b91c1c'
                    : isActive
                      ? '#047857'
                      : isOnFlatPath
                        ? '#f59e0b'
                        : isVisited
                          ? '#10b981'
                          : '#4f46e5';
                const valBg = isMatched
                  ? '#ec4899'
                  : isMissed
                    ? '#ef4444'
                    : isActive
                      ? '#10b981'
                      : isVisited
                        ? '#d1fae5'
                        : '#ffffff';
                const valText = isMatched || isMissed || isActive ? '#ffffff' : '#0f172a';
                const isLast = idx === displayedFlatValues.length - 1;
                const label = truncateLabel(val);
                const boxScale = isMatched ? 1.14 : isMissed ? 1.1 : isActive ? 1.06 : 1;

                const flatKey = `flat-${idx}-${val}`;
                const isHovered = hoveredKey === flatKey;

                return (
                  <g
                    key={`${idx}-${val}`}
                    transform={`translate(${x}, 0)`}
                    onMouseEnter={() => setHoveredKey(flatKey)}
                    onMouseLeave={() => {
                      setHoveredKey((prev) => (prev === flatKey ? null : prev));
                      longPress.cancelPress();
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0 || !onQuickEditListNode) return;
                      event.stopPropagation();
                      longPress.startPress(flatKey, event.clientX, event.clientY, () =>
                        openInlinePrompt('list-edit', flatKey, val, idx),
                      );
                    }}
                    onPointerMove={(event) => longPress.movePress(event.clientX, event.clientY)}
                    onPointerUp={() => longPress.cancelPress()}
                    onPointerCancel={() => longPress.cancelPress()}
                    onDoubleClick={(event) => {
                      if (!onQuickEditListNode) {
                        return;
                      }
                      event.stopPropagation();
                      openInlinePrompt('list-edit', flatKey, val, idx);
                    }}
                    className="cursor-pointer"
                  >
                    {isHovered ? (
                      <rect
                        x={-16}
                        y={-FLAT_H / 2 - 20}
                        width={FLAT_W + 32}
                        height={FLAT_H + 40}
                        fill="transparent"
                      />
                    ) : null}
                    <g
                      className={`tree-node-anim ${
                        longPress.poppedId === flatKey
                          ? 'node-spring-pop'
                          : isHovered
                            ? 'node-hover-breathe'
                            : ''
                      }`}
                      style={{ transform: `scale(${boxScale})` }}
                    >
                      {longPress.pressingId === flatKey ? (
                        <NodeLongPressRing
                          shape="rect"
                          x={-5}
                          y={-FLAT_H / 2 - 5}
                          width={FLAT_W + 10}
                          height={FLAT_H + 10}
                          rx={9}
                          isAppleSkin={isAppleSkin}
                          isDark={isDark}
                        />
                      ) : null}
                      {isHovered ? (
                        isAppleSkin ? (
                          <AppleLiquidRipple
                            shape="rect"
                            cx={FLAT_W / 2}
                            boxWidth={FLAT_W}
                            boxHeight={FLAT_H}
                          />
                        ) : (
                          <>
                            <rect
                              x={-3}
                              y={-FLAT_H / 2 - 3}
                              width={FLAT_W + 6}
                              height={FLAT_H + 6}
                              rx={8}
                              fill="none"
                              stroke={borderColor}
                              strokeWidth={2.5}
                              className="node-hover-halo"
                            />
                            <rect
                              x={-3}
                              y={-FLAT_H / 2 - 3}
                              width={FLAT_W + 6}
                              height={FLAT_H + 6}
                              rx={8}
                              fill="none"
                              stroke={borderColor}
                              strokeWidth={1.8}
                              className="node-hover-halo"
                              style={{ animationDelay: '0.55s' }}
                            />
                          </>
                        )
                      ) : null}
                      <rect
                        x={0}
                        y={-FLAT_H / 2}
                        width={FLAT_W}
                        height={FLAT_H}
                        rx={6}
                        fill={isAppleSkin ? 'transparent' : '#f8fafc'}
                        stroke={isAppleSkin ? 'none' : borderColor}
                        strokeWidth={isMatched || isActive ? 3 : 2}
                        className="tree-node-circle"
                      />
                      {isAppleSkin ? (
                        <AppleGlassNodeOrb
                          x={0}
                          y={-FLAT_H / 2}
                          width={FLAT_W}
                          height={FLAT_H}
                          roundedClass="rounded-lg"
                          accentColor={
                            isHovered || (hoveredFlatIndex >= 0 && idx <= hoveredFlatIndex)
                              ? '#f59e0b'
                              : isMatched || isActive
                                ? borderColor
                                : undefined
                          }
                          tintColor={isActive ? '#10b981' : isMatched ? '#ec4899' : undefined}
                        />
                      ) : null}

                      {isHovered && longPress.pressingId !== flatKey && onQuickEditListNode ? (
                        <NodeHoldHintPill cx={FLAT_W / 2} y={FLAT_H / 2 + 26} isEn={isEn} />
                      ) : null}
                      <rect
                        x={0}
                        y={-FLAT_H / 2}
                        width={FLAT_VAL_W}
                        height={FLAT_H}
                        rx={5}
                        fill={isAppleSkin ? (isMatched || isActive ? valBg : 'transparent') : valBg}
                        fillOpacity={isAppleSkin ? 0.35 : 1}
                        className="tree-node-circle pointer-events-none"
                      />
                      <line
                        x1={FLAT_VAL_W}
                        y1={-FLAT_H / 2}
                        x2={FLAT_VAL_W}
                        y2={FLAT_H / 2}
                        stroke={borderColor}
                        strokeWidth={1.5}
                      />
                      <text
                        x={FLAT_VAL_W / 2}
                        y={0}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={label.length > 4 ? 11 : 13}
                        fontWeight={700}
                        fill={isAppleSkin ? (isDark ? '#f8fafc' : '#0f172a') : valText}
                        className="pointer-events-none select-none"
                      >
                        {label}
                      </text>
                      <text
                        x={FLAT_VAL_W / 2}
                        y={FLAT_H / 2 + 13}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="monospace"
                        fill="#64748b"
                      >
                        [{idx}]
                      </text>

                      {/* next 指標格 */}
                      {isLast ? (
                        <line
                          x1={FLAT_VAL_W + 6}
                          y1={FLAT_H / 2 - 7}
                          x2={FLAT_W - 6}
                          y2={-FLAT_H / 2 + 7}
                          stroke="#94a3b8"
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                      ) : (
                        (() => {
                          const isFlatEdgeHot = hoveredFlatIndex >= 0 && idx < hoveredFlatIndex;
                          return (
                            <>
                              <circle
                                cx={FLAT_VAL_W + FLAT_PTR_W / 2}
                                cy={0}
                                r={isFlatEdgeHot ? 4.2 : 3.5}
                                fill={isFlatEdgeHot ? '#f59e0b' : '#4f46e5'}
                              />
                              <line
                                x1={FLAT_VAL_W + FLAT_PTR_W / 2 + 3}
                                y1={0}
                                x2={FLAT_W + FLAT_GAP - 5}
                                y2={0}
                                stroke={isFlatEdgeHot ? '#f59e0b' : '#4f46e5'}
                                strokeWidth={isFlatEdgeHot ? 3 : 2}
                                markerEnd={isFlatEdgeHot ? 'url(#root-arrow)' : 'url(#ptr-arrow)'}
                              />
                            </>
                          );
                        })()
                      )}
                    </g>

                    {isHovered && onQuickDeleteListNode ? (
                      <g
                        transform={`translate(${FLAT_W + 4}, ${-FLAT_H / 2 - 4})`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          onQuickDeleteListNode(val);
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
                    ) : null}

                    {isHovered && onQuickInsertListNode ? (
                      <g
                        transform={`translate(${FLAT_W + 4}, ${FLAT_H / 2 + 4})`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          event.stopPropagation();
                          openInlinePrompt('list-insert', flatKey, val, idx + 1);
                        }}
                        className="cursor-pointer"
                      >
                        <g className="node-quick-btn">
                          <title>{isEn ? 'Insert node after' : '在此節點後方插入'}</title>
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
                    ) : null}
                  </g>
                );
              })}

              {/* 鏈結串列外部待插入桃紅方塊 */}
              {activeListFrame?.incomingValue && activeListFrame.activeIndex !== null ? (
                <g
                  style={{
                    transform: `translate(${120 + activeListFrame.activeIndex * (FLAT_W + FLAT_GAP)}px, -68px)`,
                    transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <rect
                    x={0}
                    y={-18}
                    width={72}
                    height={36}
                    rx={6}
                    fill="#ec4899"
                    stroke="#be185d"
                    strokeWidth={2.5}
                  />
                  <text
                    x={36}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={12}
                    fontWeight={700}
                    fill="#ffffff"
                  >
                    {truncateLabel(activeListFrame.incomingValue)}
                  </text>
                </g>
              ) : null}

              {/* 結尾 NULL 標籤 */}
              <g
                transform={`translate(${120 + displayedFlatValues.length * (FLAT_W + FLAT_GAP) - FLAT_GAP + 14}, 0)`}
              >
                <text
                  x={0}
                  y={0}
                  dominantBaseline="central"
                  fontSize={12}
                  fontWeight={700}
                  fill="#64748b"
                  fontFamily="monospace"
                >
                  NULL
                </text>
              </g>
            </g>
          )}
        </svg>
      )}

      {inlinePrompt ? (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          className="absolute left-1/2 top-3 z-30 w-[min(92%,22rem)] -translate-x-1/2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            <span>
              {inlinePrompt.mode === 'edit' || inlinePrompt.mode === 'list-edit'
                ? isEn
                  ? `Edit node "${inlinePrompt.label}"`
                  : `修改節點「${inlinePrompt.label}」資料`
                : inlinePrompt.mode === 'list-insert'
                  ? isEn
                    ? `Insert node after "${inlinePrompt.label}"`
                    : `在「${inlinePrompt.label}」後方插入節點`
                  : inlinePrompt.mode === 'add-left'
                    ? isEn
                      ? `Add left child to "${inlinePrompt.label}"`
                      : `新增「${inlinePrompt.label}」的左子節點`
                    : isEn
                      ? `Add right child to "${inlinePrompt.label}"`
                      : `新增「${inlinePrompt.label}」的右子節點`}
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
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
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
      ) : null}
    </div>
  );
}
