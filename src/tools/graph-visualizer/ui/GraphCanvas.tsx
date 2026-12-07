import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { CanvasExportPill } from '../../../shell/CanvasExportPill';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import { exportSimpleSvg } from '../../../shell/exportSimpleSvg';
import { usePreferences } from '../../../shell/preferences';
import { useLongPressEdit } from '../../../shell/useLongPressEdit';
import type { GraphDictionary } from '../logic/i18n';
import type { GraphModel, GraphNode, GraphStep } from '../logic/types';

export type GraphEditMode = 'drag' | 'add-node' | 'add-edge';

interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

interface GraphCanvasProps {
  readonly graph: GraphModel;
  readonly dict: GraphDictionary;
  readonly step: GraphStep | null;
  readonly startNodeId: string;
  readonly editMode: GraphEditMode;
  readonly selectedNodeId: string | null;
  readonly edgeSourceNodeId: string | null;
  readonly fitTrigger: number;
  readonly onMoveNode: (nodeId: string, x: number, y: number) => void;
  readonly onSelectNode: (nodeId: string) => void;
  readonly onCanvasAddNode: (x: number, y: number) => void;
  readonly onStatusMessage?: (message: string) => void;
  readonly showZoomBar?: boolean;
  readonly onQuickAddNeighbor?: (nodeId: string) => void;
  readonly onQuickRenameNode?: (nodeId: string, nextLabel: string) => void;
  readonly onQuickDeleteNode?: (nodeId: string) => void;
}

const NODE_RADIUS = 24;
const DRAG_THRESHOLD_PX = 5;
const MIN_SCALE = 0.2;
const MAX_SCALE = 2.5;

export function GraphCanvas({
  graph,
  dict,
  step,
  startNodeId,
  editMode,
  selectedNodeId,
  edgeSourceNodeId,
  fitTrigger,
  onMoveNode,
  onSelectNode,
  onCanvasAddNode,
  onStatusMessage,
  showZoomBar = true,
  onQuickAddNeighbor,
  onQuickRenameNode,
  onQuickDeleteNode,
}: GraphCanvasProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [editingNode, setEditingNode] = useState<{
    readonly id: string;
    readonly label: string;
  } | null>(null);
  const [editInput, setEditInput] = useState<string>('');
  const longPress = useLongPressEdit();
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'svg' | 'png' | null>(null);

  const panOriginRef = useRef<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    moved: boolean;
  } | null>(null);

  const dragOriginRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    moved: boolean;
  } | null>(null);

  const nodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    for (const node of graph.nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [graph.nodes]);

  const visitedSet = useMemo(() => new Set(step?.visitedNodeIds ?? []), [step]);
  const treeEdgeSet = useMemo(() => new Set(step?.treeEdgeIds ?? []), [step]);

  // 單趟 O(V) 計算圖形邊界並置中適應視埠（只隨 fitTrigger 或首次掛載觸發，避免拖曳節點時跳動）
  const nodesRef = useRef(graph.nodes);
  useEffect(() => {
    nodesRef.current = graph.nodes;
  }, [graph.nodes]);

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    const currentNodes = nodesRef.current;
    if (!container || currentNodes.length === 0) {
      setViewport({ x: 0, y: 0, scale: 1 });
      return;
    }

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (const node of currentNodes) {
      if (node.x < minX) minX = node.x;
      if (node.x > maxX) maxX = node.x;
      if (node.y < minY) minY = node.y;
      if (node.y > maxY) maxY = node.y;
    }

    const pad = NODE_RADIUS + 48;
    const boxX = minX - pad;
    const boxY = minY - pad;
    const boxW = Math.max(160, maxX - minX + pad * 2);
    const boxH = Math.max(140, maxY - minY + pad * 2);

    const scaleX = (rect.width - 48) / boxW;
    const scaleY = (rect.height - 64) / boxH;
    const nextScale = Math.min(1.15, Math.max(MIN_SCALE, Math.min(scaleX, scaleY)));
    const nextX = (rect.width - boxW * nextScale) / 2 - boxX * nextScale;
    const nextY = (rect.height - boxH * nextScale) / 2 - boxY * nextScale;

    setViewport({ x: nextX, y: nextY, scale: nextScale });
  }, []);

  useEffect(() => {
    fitToView();
  }, [fitToView, fitTrigger]);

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

  const zoomBy = (factor: number) => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor)),
    }));
  };

  // O(1) 反向視埠座標換算（將螢幕點擊位置精準映射回世界座標，不受縮放平移影響）
  const clientToWorldPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const container = containerRef.current;
    if (!container) return { x: 400, y: 210 };
    const rect = container.getBoundingClientRect();
    const worldX = (clientX - rect.left - viewport.x) / viewport.scale;
    const worldY = (clientY - rect.top - viewport.y) / viewport.scale;
    return {
      x: Math.round(worldX),
      y: Math.round(worldY),
    };
  };

  const handleContainerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    panOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      vx: viewport.x,
      vy: viewport.y,
      moved: false,
    };
  };

  const handleContainerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = panOriginRef.current;
    if (!isPanning || !origin) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!origin.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      origin.moved = true;
    }
    if (origin.moved) {
      setViewport((prev) => ({
        ...prev,
        x: origin.vx + dx,
        y: origin.vy + dy,
      }));
    }
  };

  const handleContainerPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = panOriginRef.current;
    panOriginRef.current = null;
    setIsPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (origin && !origin.moved && editMode === 'add-node') {
      const pt = clientToWorldPoint(event.clientX, event.clientY);
      onCanvasAddNode(pt.x, pt.y);
    }
  };

  const handleNodePointerDown = (event: ReactPointerEvent<SVGGElement>, nodeId: string) => {
    event.stopPropagation();
    if (editMode === 'add-edge') {
      onSelectNode(nodeId);
      return;
    }
    dragOriginRef.current = {
      nodeId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      moved: false,
    };
    setDraggingNodeId(nodeId);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleNodePointerMove = (event: ReactPointerEvent<SVGGElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = event.clientX - origin.startClientX;
    const dy = event.clientY - origin.startClientY;
    if (!origin.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      origin.moved = true;
    }
    if (origin.moved) {
      const pt = clientToWorldPoint(event.clientX, event.clientY);
      onMoveNode(origin.nodeId, pt.x, pt.y);
    }
  };

  const handleNodePointerUp = (event: ReactPointerEvent<SVGGElement>, nodeId: string) => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    setDraggingNodeId(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (origin && !origin.moved) {
      onSelectNode(nodeId);
    }
  };

  const handleExport = (format: 'svg' | 'png') => {
    setExportingFormat(format);
    void exportSimpleSvg(svgRef.current, format, 'graph-visualizer', 800, 480, locale)
      .then((res) => {
        onStatusMessage?.(res.message);
      })
      .finally(() => {
        setExportingFormat(null);
      });
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handleContainerPointerMove}
      onPointerUp={handleContainerPointerUp}
      onPointerCancel={handleContainerPointerUp}
      className={`relative flex-1 overflow-hidden bg-slate-50 select-none ${
        editMode === 'add-node'
          ? isPanning
            ? 'cursor-grabbing'
            : 'cursor-crosshair'
          : isPanning
            ? 'cursor-grabbing'
            : 'cursor-grab'
      }`}
    >
      {/* 右上角：與樹狀圖完全一致的縮放與置中控制膠囊；左下角：浮動圓角圖例膠囊 */}
      {showZoomBar ? (
        <>
          <CanvasZoomBar
            scale={viewport.scale}
            onZoomOut={() => zoomBy(0.85)}
            onZoomIn={() => zoomBy(1.15)}
            onFitToView={fitToView}
          />

          <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex max-w-[calc(100%-16rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-white/90 px-3 py-1.5 text-xs text-slate-600 shadow-sm">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-indigo-500 bg-indigo-50" />
              {dict.legendStart}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-amber-600 bg-amber-400" />
              {dict.legendCurrent}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-emerald-700 bg-emerald-500" />
              {dict.legendVisited}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-1 w-4 rounded bg-emerald-500" />
              {dict.legendTreeEdge}
            </span>
            <span className="text-slate-400">
              {isEn
                ? 'Drag to pan · Scroll to zoom · Drag node to move · Space Play/Pause · ←/→ Step · ↑/↓ Speed · R Reset'
                : '拖曳平移・滾輪縮放・拖曳節點排版・Space 播放/暫停・←/→ 單步・↑/↓ 調速・R 重設'}
            </span>
          </div>
        </>
      ) : null}

      {/* 右下角：與樹狀圖完全一致的匯出膠囊（左灰 SVG ｜ 右靛藍 PNG） */}
      <CanvasExportPill
        exportingFormat={exportingFormat}
        disabled={graph.nodes.length === 0}
        onExport={handleExport}
      />

      {graph.nodes.length === 0 ? (
        <div className="flex h-full w-full items-center justify-center p-8 text-center">
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-8 py-6">
            <p className="text-sm font-semibold text-slate-700">
              {isEn ? 'Graph is currently empty' : '目前為空圖'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isEn
                ? 'Select a preset in "1. Simulate", or switch to "2. Edit Graph → Add Node" and click the canvas.'
                : '請在上方選擇預設圖，或切換至「2. 編輯圖形 → 點擊新增節點」點擊畫布建立節點。'}
            </p>
          </div>
        </div>
      ) : (
        <svg
          ref={svgRef}
          data-export-canvas="true"
          className="h-full w-full"
          role="img"
          aria-label={
            isEn
              ? `Graph canvas with ${graph.nodes.length} nodes and ${graph.edges.length} edges`
              : `圖論視覺化畫布，共 ${graph.nodes.length} 個節點、${graph.edges.length} 條邊`
          }
        >
          <defs>
            <marker
              id="graph-arrow-default"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
            <marker
              id="graph-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
            <marker
              id="graph-arrow-tree"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
          </defs>

          <g
            data-export-content="true"
            transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.scale})`}
          >
            {/* 邊（Edges） */}
            {graph.edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const isActive = step?.activeEdgeId === edge.id;
              const isTreeEdge = treeEdgeSet.has(edge.id);

              const strokeColor = isActive
                ? '#f59e0b'
                : isTreeEdge
                  ? '#10b981'
                  : '#94a3b8';
              const strokeWidth = isActive ? 3.5 : isTreeEdge ? 3 : 2;
              const markerEnd = graph.directed
                ? isActive
                  ? 'url(#graph-arrow-active)'
                  : isTreeEdge
                    ? 'url(#graph-arrow-tree)'
                    : 'url(#graph-arrow-default)'
                : undefined;

              // 自環處理
              if (edge.from === edge.to) {
                const cx = fromNode.x;
                const cy = fromNode.y;
                const d = `M ${cx - 10} ${cy - NODE_RADIUS} C ${cx - 34} ${cy - 68}, ${cx + 34} ${cy - 68}, ${cx + 10} ${cy - NODE_RADIUS}`;
                return (
                  <g key={edge.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      markerEnd={markerEnd}
                      style={{
                        transitionProperty: 'stroke, stroke-width',
                        transitionDuration: 'var(--anim-duration, 240ms)',
                      }}
                    />
                    {graph.weighted && (
                      <g transform={`translate(${cx}, ${cy - 58})`}>
                        <rect
                          x="-14"
                          y="-10"
                          width="28"
                          height="20"
                          rx="6"
                          fill={edge.weight < 0 ? '#fff1f2' : isActive ? '#fffbeb' : '#ffffff'}
                          stroke={edge.weight < 0 ? '#fb7185' : isActive ? '#fbbf24' : '#cbd5e1'}
                          strokeWidth={1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={11}
                          fontWeight={700}
                          fill={edge.weight < 0 ? '#be123c' : '#1e293b'}
                        >
                          {edge.weight}
                        </text>
                      </g>
                    )}
                  </g>
                );
              }

              const dx = toNode.x - fromNode.x;
              const dy = toNode.y - fromNode.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;

              const startX = fromNode.x + ux * NODE_RADIUS;
              const startY = fromNode.y + uy * NODE_RADIUS;
              const endOffset = graph.directed ? NODE_RADIUS + 5 : NODE_RADIUS;
              const endX = toNode.x - ux * endOffset;
              const endY = toNode.y - uy * endOffset;

              const midX = (startX + endX) / 2;
              const midY = (startY + endY) / 2;

              return (
                <g key={edge.id}>
                  <line
                    x1={startX}
                    y1={startY}
                    x2={endX}
                    y2={endY}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    markerEnd={markerEnd}
                    style={{
                      transitionProperty: 'stroke, stroke-width',
                      transitionDuration: 'var(--anim-duration, 240ms)',
                    }}
                  />
                  {graph.weighted && (
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x="-15"
                        y="-10"
                        width="30"
                        height="20"
                        rx="6"
                        fill={edge.weight < 0 ? '#fff1f2' : isActive ? '#fffbeb' : '#ffffff'}
                        stroke={edge.weight < 0 ? '#fb7185' : isActive ? '#fbbf24' : '#cbd5e1'}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={11}
                        fontWeight={700}
                        fill={edge.weight < 0 ? '#be123c' : '#1e293b'}
                      >
                        {edge.weight}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 節點（Nodes） */}
            {graph.nodes.map((node) => {
              const isCurrent = step?.currentNodeId === node.id;
              const isVisited = visitedSet.has(node.id);
              const isStart = node.id === startNodeId;
              const isSelected = node.id === selectedNodeId || node.id === edgeSourceNodeId;
              const isDragging = draggingNodeId === node.id;
              const distance = step?.distances[node.id];

              let fillColor = '#ffffff';
              let strokeColor = '#94a3b8';
              let textColor = '#1e293b';
              if (isCurrent) {
                fillColor = '#fbbf24';
                strokeColor = '#d97706';
                textColor = '#020617';
              } else if (isVisited) {
                fillColor = '#10b981';
                strokeColor = '#047857';
                textColor = '#ffffff';
              } else if (isStart) {
                fillColor = '#eef2ff';
                strokeColor = '#6366f1';
                textColor = '#312e81';
              }

              const isHoveredNode = hoveredNodeId === node.id;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className={
                    editMode === 'add-edge'
                      ? 'cursor-pointer'
                      : isDragging
                        ? 'cursor-grabbing'
                        : 'cursor-grab'
                  }
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => {
                    setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                    longPress.cancelPress();
                  }}
                  onPointerDown={(e) => {
                    handleNodePointerDown(e, node.id);
                    if (e.button === 0 && onQuickRenameNode) {
                      longPress.startPress(node.id, e.clientX, e.clientY, () => {
                        setEditingNode({ id: node.id, label: node.label });
                        setEditInput(node.label);
                      });
                    }
                  }}
                  onPointerMove={(e) => {
                    handleNodePointerMove(e);
                    longPress.movePress(e.clientX, e.clientY);
                  }}
                  onPointerUp={(e) => {
                    longPress.cancelPress();
                    handleNodePointerUp(e, node.id);
                  }}
                  onPointerCancel={() => longPress.cancelPress()}
                  onDoubleClick={(e) => {
                    if (!onQuickRenameNode) return;
                    e.stopPropagation();
                    setEditingNode({ id: node.id, label: node.label });
                    setEditInput(node.label);
                  }}
                >
                  {isHoveredNode && !isDragging ? (
                    <circle r={NODE_RADIUS + 26} fill="transparent" />
                  ) : null}
                  <g
                    className={
                      longPress.poppedId === node.id
                        ? 'node-spring-pop'
                        : isHoveredNode && !isDragging
                          ? 'node-hover-breathe'
                          : ''
                    }
                  >
                    {longPress.pressingId === node.id ? (
                      <circle
                        r={NODE_RADIUS + 6}
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth={3}
                        strokeLinecap="round"
                        transform="rotate(-90)"
                        className="node-longpress-ring"
                      />
                    ) : null}
                    {isHoveredNode ? (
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
                    ) : null}
                  {isCurrent && (
                    <circle
                      r={NODE_RADIUS + 6}
                      fill="#fbbf24"
                      fillOpacity={0.25}
                      stroke="#fbbf24"
                      strokeOpacity={0.7}
                      strokeWidth={2}
                      style={{
                        transitionProperty: 'opacity, transform',
                        transitionDuration: 'var(--anim-duration, 240ms)',
                      }}
                    />
                  )}
                  {isSelected && (
                    <circle
                      r={NODE_RADIUS + 5}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    r={NODE_RADIUS}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isStart ? 3 : 2.2}
                    style={{
                      transform: isCurrent ? 'scale(1.08)' : 'scale(1)',
                      transitionProperty: 'fill, stroke, transform',
                      transitionDuration: 'var(--anim-duration, 240ms)',
                    }}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={14}
                    fontWeight={700}
                    fill={textColor}
                    pointerEvents="none"
                  >
                    {node.label}
                  </text>

                  {/* 低飽和 Canva 風格浮動快捷按鈕：刪除節點（右上）與新增相連節點（右下） */}
                  {isHoveredNode && !isDragging && onQuickDeleteNode ? (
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

                  {isHoveredNode && !isDragging && onQuickAddNeighbor ? (
                    <g
                      transform={`translate(${NODE_RADIUS + 6}, ${NODE_RADIUS + 6})`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        onQuickAddNeighbor(node.id);
                      }}
                      className="cursor-pointer"
                    >
                      <g className="node-quick-btn">
                        <title>{isEn ? 'Add connected node' : '新增相連節點'}</title>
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
                  {distance !== undefined && (
                    <g transform={`translate(0, ${NODE_RADIUS + 13})`}>
                      <rect
                        x="-18"
                        y="-8"
                        width="36"
                        height="16"
                        rx="5"
                        fill="#1e293b"
                        fillOpacity={0.9}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={10}
                        fontWeight={600}
                        fill="#ffffff"
                        pointerEvents="none"
                      >
                        {Number.isFinite(distance) ? distance : '∞'}
                      </text>
                    </g>
                  )}
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      )}

      {editingNode ? (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute left-1/2 top-3 z-30 w-[min(92%,20rem)] -translate-x-1/2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            <span>
              {isEn
                ? `Rename node "${editingNode.label}"`
                : `修改節點「${editingNode.label}」資料`}
            </span>
            <button
              type="button"
              onClick={() => setEditingNode(null)}
              className="rounded-md px-1.5 py-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              ✕
            </button>
          </div>
          <form
            className="mt-2 flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (editInput.trim()) {
                onQuickRenameNode?.(editingNode.id, editInput.trim());
              }
              setEditingNode(null);
            }}
          >
            <input
              type="text"
              autoFocus
              value={editInput}
              onChange={(e) => setEditInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setEditingNode(null);
                }
              }}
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
      ) : null}
    </div>
  );
}
