import type { GraphModel, GraphNode, GraphStep } from '../logic/types';

interface GraphEdgeLayerProps {
  readonly graph: GraphModel;
  readonly nodeMap: ReadonlyMap<string, GraphNode>;
  readonly step: GraphStep | null;
  readonly treeEdgeSet: ReadonlySet<string>;
  readonly nodeRadius: number;
}

export function GraphEdgeLayer({
  graph,
  nodeMap,
  step,
  treeEdgeSet,
  nodeRadius,
}: GraphEdgeLayerProps) {
  const rejectedEdgeSet = new Set(step?.rejectedEdgeIds ?? []);

  return (
    <>
      {graph.edges.map((edge) => {
        const fromNode = nodeMap.get(edge.from);
        const toNode = nodeMap.get(edge.to);
        if (!fromNode || !toNode) return null;

        const isActive = step?.activeEdgeId === edge.id;
        const isTreeEdge = treeEdgeSet.has(edge.id);
        const isRejected = rejectedEdgeSet.has(edge.id);

        const strokeColor = isActive
          ? '#f59e0b'
          : isTreeEdge
            ? '#10b981'
            : isRejected
              ? '#e11d48'
              : '#94a3b8';
        const strokeWidth = isActive ? 3.5 : isTreeEdge ? 3 : isRejected ? 2.25 : 2;
        const strokeDasharray = isRejected && !isActive && !isTreeEdge ? '6 4' : undefined;
        const markerEnd = graph.directed
          ? isActive
            ? 'url(#graph-arrow-active)'
            : isTreeEdge
              ? 'url(#graph-arrow-tree)'
              : 'url(#graph-arrow-default)'
          : undefined;

        if (edge.from === edge.to) {
          const cx = fromNode.x;
          const cy = fromNode.y;
          const d = `M ${cx - 10} ${cy - nodeRadius} C ${cx - 34} ${cy - 68}, ${cx + 34} ${cy - 68}, ${cx + 10} ${cy - nodeRadius}`;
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
              {isActive && (
                <path
                  d={d}
                  fill="none"
                  stroke="#fffbeb"
                  strokeWidth={2}
                  className="edge-pulse"
                />
              )}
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

        const startX = fromNode.x + ux * nodeRadius;
        const startY = fromNode.y + uy * nodeRadius;
        const endOffset = graph.directed ? nodeRadius + 5 : nodeRadius;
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
              strokeDasharray={strokeDasharray}
              markerEnd={markerEnd}
              style={{
                transitionProperty: 'stroke, stroke-width',
                transitionDuration: 'var(--anim-duration, 240ms)',
              }}
            />
            {isActive && (
              <line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke="#fffbeb"
                strokeWidth={2}
                className="edge-pulse"
              />
            )}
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
    </>
  );
}
