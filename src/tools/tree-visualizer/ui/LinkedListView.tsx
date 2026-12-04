import type { PointerEvent, WheelEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LinkedListAnimationFrame } from '../logic/linkedList';
import type {
  FlattenedListNode,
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
  readonly visitedNodeIds: ReadonlySet<string>;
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
  visitedNodeIds,
}: LinkedListViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOriginRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const childEdgeMap = useMemo(() => {
    const map = new Map<string, { left: boolean; right: boolean }>();
    for (const edge of pointerLayout.edges) {
      const entry = map.get(edge.fromId) ?? { left: false, right: false };
      if (edge.side === 'left') {
        entry.left = true;
      } else {
        entry.right = true;
      }
      map.set(edge.fromId, entry);
    }
    return map;
  }, [pointerLayout.edges]);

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

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || pointerLayout.nodeCount === 0) {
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
  }, [contentHeight, contentWidth, pointerLayout.nodeCount]);

  useEffect(() => {
    fitToView();
  }, [fitToView]);

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.1 : 0.9;
    setViewport((prev) => ({
      ...prev,
      scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor)),
    }));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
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
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative flex-1 overflow-hidden bg-slate-50 select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* 右上角：縮放控制 */}
      <div
        className="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => zoomBy(0.85)}
          aria-label="縮小"
          className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          −
        </button>
        <span className="min-w-[44px] text-center text-xs font-medium text-slate-600">
          {Math.round(viewport.scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => zoomBy(1.15)}
          aria-label="放大"
          className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          +
        </button>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={fitToView}
          className="rounded px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
        >
          置中適應
        </button>
      </div>

      {/* 左下角圖例 */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/90 px-3 py-1.5 text-xs text-slate-600 shadow-sm">
        <span className="font-mono font-semibold text-indigo-700">●──▶ 指標指向子節點</span>
        <span className="font-mono font-semibold text-slate-500">╱ 代表 NULL（空指標）</span>
        <span className="text-slate-400">拖曳平移・滾輪縮放</span>
      </div>

      {pointerLayout.nodeCount === 0 ? (
        <div className="flex h-full w-full items-center justify-center p-8 text-center">
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-8 py-6">
            <p className="text-sm font-semibold text-slate-700">目前為空樹（ROOT → NULL）</p>
            <p className="mt-1 text-xs text-slate-500">
              請在「建立樹」輸入節點資料或點擊「隨機產生」。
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
                const isActive = activeNodeId === node.id;
                const isVisited = visitedNodeIds.has(node.id);
                const children = childEdgeMap.get(node.id) ?? { left: false, right: false };
                const leftX = -BOX_W / 2;
                const topY = -BOX_H / 2;
                const label = truncateLabel(node.value);

                const borderColor = isActive
                  ? '#047857'
                  : isVisited
                    ? '#10b981'
                    : node.isRoot
                      ? '#d97706'
                      : '#4f46e5';
                const valBg = isActive
                  ? '#10b981'
                  : isVisited
                    ? '#d1fae5'
                    : node.isRoot
                      ? '#fef3c7'
                      : '#ffffff';
                const valText = isActive ? '#ffffff' : '#0f172a';

                return (
                  <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                    <title>{`val: ${node.value} | left: ${children.left ? '指向左子節點' : 'NULL'} | right: ${children.right ? '指向右子節點' : 'NULL'}`}</title>

                    {/* 外框底色 */}
                    <rect
                      x={leftX}
                      y={topY}
                      width={BOX_W}
                      height={BOX_H}
                      rx={6}
                      fill="#f8fafc"
                      stroke={borderColor}
                      strokeWidth={isActive ? 3 : 2}
                    />

                    {/* 中央資料格 */}
                    <rect
                      x={leftX + PTR_W}
                      y={topY}
                      width={VAL_W}
                      height={BOX_H}
                      fill={valBg}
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
                    {children.left ? (
                      <circle
                        cx={leftX + PTR_W / 2}
                        cy={0}
                        r={3.5}
                        fill="#4f46e5"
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
                    {children.right ? (
                      <circle
                        cx={leftX + PTR_W + VAL_W + PTR_W / 2}
                        cy={0}
                        r={3.5}
                        fill="#4f46e5"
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
                      fill={valText}
                    >
                      {label}
                    </text>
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

                return (
                  <path
                    key={edge.id}
                    d={`M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    markerEnd="url(#ptr-arrow)"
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
                const isActive =
                  activeListFrame !== null
                    ? activeListFrame.activeIndex === idx
                    : treeNodeId !== null && activeNodeId === treeNodeId;
                const isVisited =
                  activeListFrame === null &&
                  treeNodeId !== null &&
                  visitedNodeIds.has(treeNodeId);

                const borderColor = isMatched
                  ? '#be185d'
                  : isActive
                    ? '#047857'
                    : isVisited
                      ? '#10b981'
                      : '#4f46e5';
                const valBg = isMatched
                  ? '#ec4899'
                  : isActive
                    ? '#10b981'
                    : isVisited
                      ? '#d1fae5'
                      : '#ffffff';
                const valText = isMatched || isActive ? '#ffffff' : '#0f172a';
                const isLast = idx === displayedFlatValues.length - 1;
                const label = truncateLabel(val);
                const boxScale = isMatched ? 1.14 : isActive ? 1.06 : 1;

                return (
                  <g key={`${idx}-${val}`} transform={`translate(${x}, 0)`}>
                    <g
                      className="tree-node-anim"
                      style={{ transform: `scale(${boxScale})` }}
                    >
                      <rect
                        x={0}
                        y={-FLAT_H / 2}
                        width={FLAT_W}
                        height={FLAT_H}
                        rx={6}
                        fill="#f8fafc"
                        stroke={borderColor}
                        strokeWidth={isMatched || isActive ? 3 : 2}
                        className="tree-node-circle"
                      />
                      <rect
                        x={0}
                        y={-FLAT_H / 2}
                        width={FLAT_VAL_W}
                        height={FLAT_H}
                        rx={5}
                        fill={valBg}
                        className="tree-node-circle"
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
                        fill={valText}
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
                        <>
                          <circle
                            cx={FLAT_VAL_W + FLAT_PTR_W / 2}
                            cy={0}
                            r={3.5}
                            fill="#4f46e5"
                          />
                          <line
                            x1={FLAT_VAL_W + FLAT_PTR_W / 2 + 3}
                            y1={0}
                            x2={FLAT_W + FLAT_GAP - 5}
                            y2={0}
                            stroke="#4f46e5"
                            strokeWidth={2}
                            markerEnd="url(#ptr-arrow)"
                          />
                        </>
                      )}
                    </g>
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
    </div>
  );
}
