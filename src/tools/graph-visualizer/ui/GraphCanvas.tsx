import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { CanvasLegendBox } from '../../../shell/CanvasLegendBox';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import { usePreferences } from '../../../shell/preferences';
import { useSupernovaFitListener } from '../../../shell/supernovaEvents';
import { useCanvasViewport } from '../../../shell/useCanvasViewport';
import { useLongPressEdit } from '../../../shell/useLongPressEdit';
import type { GraphDictionary } from '../logic/i18n';
import type { GraphModel, GraphNode, GraphStep } from '../logic/types';
import { GraphAnalysisOverlay } from './GraphAnalysisOverlay';
import { GraphEdgeLayer } from './GraphEdgeLayer';
import { GraphNodeLayer } from './GraphNodeLayer';

export type GraphEditMode = 'drag' | 'add-node' | 'add-edge';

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
  readonly onConnectNodes?: (fromId: string, toId: string) => void;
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
  showZoomBar = true,
  onQuickAddNeighbor,
  onQuickRenameNode,
  onQuickDeleteNode,
  onConnectNodes,
}: GraphCanvasProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  const { containerRef, viewport, setViewport, zoomBy, clientToWorldPoint } = useCanvasViewport({
    minScale: MIN_SCALE,
    maxScale: MAX_SCALE,
  });
  const [isPanning, setIsPanning] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [editingNode, setEditingNode] = useState<{
    readonly id: string;
    readonly label: string;
  } | null>(null);
  const [editInput, setEditInput] = useState<string>('');
  const longPress = useLongPressEdit();
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<{
    readonly nodeId: string;
    readonly x: number;
    readonly y: number;
  } | null>(null);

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
    if (rect.width <= 0 || rect.height <= 0) return;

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
  }, [containerRef, setViewport]);

  useEffect(() => {
    fitToView();
  }, [fitToView, fitTrigger]);

  useSupernovaFitListener(fitToView);

  const handleContainerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' && editMode !== 'add-node') return;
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

  const handleStartConnect = (nodeId: string, event: ReactPointerEvent<SVGGElement>) => {
    const pt = clientToWorldPoint(event.clientX, event.clientY);
    setConnectingFrom({ nodeId, x: pt.x, y: pt.y });
    if (containerRef.current) {
      containerRef.current.setPointerCapture(event.pointerId);
    }
  };

  const handleContainerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (connectingFrom) {
      const pt = clientToWorldPoint(event.clientX, event.clientY);
      setConnectingFrom((prev) => (prev ? { ...prev, x: pt.x, y: pt.y } : null));
      return;
    }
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
    if (connectingFrom) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      const pt = clientToWorldPoint(event.clientX, event.clientY);
      const target = graph.nodes.find(
        (n) =>
          n.id !== connectingFrom.nodeId &&
          Math.hypot(n.x - pt.x, n.y - pt.y) <= NODE_RADIUS + 14,
      );
      if (target && onConnectNodes) {
        onConnectNodes(connectingFrom.nodeId, target.id);
      }
      setConnectingFrom(null);
      return;
    }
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

  return (
    <div
      ref={containerRef}
      data-interactive-canvas="true"
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handleContainerPointerMove}
      onPointerUp={handleContainerPointerUp}
      onPointerCancel={handleContainerPointerUp}
      className={`relative flex-1 touch-none overflow-hidden bg-slate-50 select-none ${
        editMode === 'add-node'
          ? isPanning
            ? 'cursor-grabbing'
            : 'cursor-crosshair'
          : isPanning
            ? 'cursor-grabbing'
            : 'cursor-grab'
      }`}
    >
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
          </CanvasLegendBox>
        </>
      ) : null}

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
            <marker id="graph-arrow-default" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
            <marker id="graph-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
            <marker id="graph-arrow-tree" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
          </defs>

          <g
            data-export-content="true"
            transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.scale})`}
          >
            <GraphEdgeLayer
              graph={graph}
              nodeMap={nodeMap}
              step={step}
              treeEdgeSet={treeEdgeSet}
              nodeRadius={NODE_RADIUS}
            />
            {connectingFrom
              ? (() => {
                  const src = nodeMap.get(connectingFrom.nodeId);
                  if (!src) return null;
                  return (
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={connectingFrom.x}
                      y2={connectingFrom.y}
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      pointerEvents="none"
                    />
                  );
                })()
              : null}
            <GraphNodeLayer
              nodes={graph.nodes}
              step={step}
              visitedSet={visitedSet}
              startNodeId={startNodeId}
              selectedNodeId={selectedNodeId}
              edgeSourceNodeId={edgeSourceNodeId}
              draggingNodeId={draggingNodeId}
              hoveredNodeId={hoveredNodeId}
              editMode={editMode}
              nodeRadius={NODE_RADIUS}
              isEn={isEn}
              longPress={longPress}
              onHoverNode={setHoveredNodeId}
              onLeaveNode={(id) => setHoveredNodeId((prev) => (prev === id ? null : prev))}
              onNodePointerDown={handleNodePointerDown}
              onNodePointerMove={handleNodePointerMove}
              onNodePointerUp={handleNodePointerUp}
              onStartConnect={onConnectNodes ? handleStartConnect : undefined}
              onStartRename={
                onQuickRenameNode
                  ? (node) => {
                      setEditingNode({ id: node.id, label: node.label });
                      setEditInput(node.label);
                    }
                  : undefined
              }
              onQuickDeleteNode={onQuickDeleteNode}
              onQuickAddNeighbor={onQuickAddNeighbor}
            />
            {step && (step.aoeMetrics || step.componentGroups || step.nodeBadges) ? (
              <GraphAnalysisOverlay
                graph={graph}
                nodeMap={nodeMap}
                step={step}
                nodeRadius={NODE_RADIUS}
              />
            ) : null}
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
