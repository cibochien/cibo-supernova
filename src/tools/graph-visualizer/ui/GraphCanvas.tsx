import { useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { exportSimpleSvg } from '../../../shell/exportSimpleSvg';
import { usePreferences } from '../../../shell/preferences';
import type { GraphModel, GraphNode, GraphStep } from '../logic/types';

export type GraphEditMode = 'drag' | 'add-node' | 'add-edge';

interface GraphCanvasProps {
  readonly graph: GraphModel;
  readonly step: GraphStep | null;
  readonly startNodeId: string;
  readonly editMode: GraphEditMode;
  readonly selectedNodeId: string | null;
  readonly edgeSourceNodeId: string | null;
  readonly onMoveNode: (nodeId: string, x: number, y: number) => void;
  readonly onSelectNode: (nodeId: string) => void;
  readonly onCanvasAddNode: (x: number, y: number) => void;
}

const VIEWBOX_WIDTH = 800;
const VIEWBOX_HEIGHT = 420;
const NODE_RADIUS = 24;
const DRAG_THRESHOLD_PX = 5;

export function GraphCanvas({
  graph,
  step,
  startNodeId,
  editMode,
  selectedNodeId,
  edgeSourceNodeId,
  onMoveNode,
  onSelectNode,
  onCanvasAddNode,
}: GraphCanvasProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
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

  const clientToSvgPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 400, y: 210 };
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 400, y: 210 };
    const x = ((clientX - rect.left) / rect.width) * VIEWBOX_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * VIEWBOX_HEIGHT;
    return {
      x: Math.max(NODE_RADIUS + 8, Math.min(VIEWBOX_WIDTH - NODE_RADIUS - 8, Math.round(x))),
      y: Math.max(NODE_RADIUS + 8, Math.min(VIEWBOX_HEIGHT - NODE_RADIUS - 8, Math.round(y))),
    };
  };

  const handleSvgPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (editMode !== 'add-node') return;
    if (event.target !== svgRef.current) return;
    const pt = clientToSvgPoint(event.clientX, event.clientY);
    onCanvasAddNode(pt.x, pt.y);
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
      const pt = clientToSvgPoint(event.clientX, event.clientY);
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
    <div className="relative flex-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 shadow-inner">
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            void exportSimpleSvg(svgRef.current, 'svg', 'graph-visualizer', VIEWBOX_WIDTH, VIEWBOX_HEIGHT)
          }
          className="rounded-lg border border-slate-300 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-slate-100"
        >
          {isEn ? 'Export SVG' : '匯出 SVG'}
        </button>
        <button
          type="button"
          onClick={() =>
            void exportSimpleSvg(svgRef.current, 'png', 'graph-visualizer', VIEWBOX_WIDTH, VIEWBOX_HEIGHT)
          }
          className="rounded-lg border border-slate-300 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-slate-100"
        >
          {isEn ? 'Export PNG' : '匯出 PNG'}
        </button>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        className={`h-full min-h-[400px] w-full select-none ${
          editMode === 'add-node' ? 'cursor-crosshair' : 'cursor-default'
        }`}
        onPointerDown={handleSvgPointerDown}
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

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              className={isDragging ? 'cursor-grabbing' : 'cursor-grab'}
              onPointerDown={(e) => handleNodePointerDown(e, node.id)}
              onPointerMove={handleNodePointerMove}
              onPointerUp={(e) => handleNodePointerUp(e, node.id)}
            >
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
          );
        })}
      </svg>
    </div>
  );
}
