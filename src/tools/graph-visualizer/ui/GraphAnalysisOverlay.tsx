import type { GraphModel, GraphNode, GraphStep } from '../logic/types';

interface GraphAnalysisOverlayProps {
  readonly graph: GraphModel;
  readonly nodeMap: ReadonlyMap<string, GraphNode>;
  readonly step: GraphStep;
  readonly nodeRadius: number;
}

const GROUP_PALETTE = [
  '#6366f1', // indigo
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#8b5cf6', // violet
  '#f97316', // orange
  '#14b8a6', // teal
] as const;

export function GraphAnalysisOverlay({
  graph,
  nodeMap,
  step,
  nodeRadius,
}: GraphAnalysisOverlayProps) {
  const { aoeMetrics, componentGroups, nodeBadges, dagMeta } = step;
  const criticalEdgeSet = aoeMetrics ? new Set(aoeMetrics.criticalEdgeIds) : null;
  const criticalNodeSet = aoeMetrics ? new Set(aoeMetrics.criticalNodeIds) : null;
  const cycleNodeSet = dagMeta?.cycleDetected ? new Set(dagMeta.cycleNodeIds) : null;

  return (
    <g pointerEvents="none" data-analysis-overlay="true">
      {/* AOE 關鍵路徑邊強調層（僅在 AOE 完成且存在關鍵邊時渲染） */}
      {criticalEdgeSet && criticalEdgeSet.size > 0
        ? graph.edges.map((edge) => {
            if (!criticalEdgeSet.has(edge.id)) return null;
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode || edge.from === edge.to) return null;

            const dx = toNode.x - fromNode.x;
            const dy = toNode.y - fromNode.y;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;
            const sx = fromNode.x + ux * nodeRadius;
            const sy = fromNode.y + uy * nodeRadius;
            const ex = toNode.x - ux * (nodeRadius + 5);
            const ey = toNode.y - uy * (nodeRadius + 5);

            return (
              <line
                key={`crit-${edge.id}`}
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke="#e11d48"
                strokeWidth={5}
                strokeOpacity={0.35}
                strokeLinecap="round"
              />
            );
          })
        : null}

      {/* 節點層疊加：元件分組環、AOV 迴路警示環、AOE ee/le 標籤與分支度／入度微標籤 */}
      {graph.nodes.map((node) => {
        const groupIdx = componentGroups?.[node.id];
        const groupColor =
          groupIdx !== undefined ? GROUP_PALETTE[groupIdx % GROUP_PALETTE.length] : null;
        const isCycleNode = cycleNodeSet?.has(node.id) ?? false;
        const isCriticalNode = criticalNodeSet?.has(node.id) ?? false;
        const badgeText = nodeBadges?.[node.id];

        const ee = aoeMetrics?.eventEe[node.id];
        const le = aoeMetrics?.eventLe[node.id];
        const aoeText =
          aoeMetrics && ee !== undefined
            ? `${ee}/${le !== undefined && Number.isFinite(le) ? le : '∞'}`
            : null;

        return (
          <g key={`ov-${node.id}`}>
            {groupColor ? (
              <circle
                cx={node.x}
                cy={node.y}
                r={nodeRadius + 6}
                fill="none"
                stroke={groupColor}
                strokeWidth={2.5}
                strokeDasharray="5 3"
                opacity={0.9}
              />
            ) : null}

            {isCycleNode ? (
              <circle
                cx={node.x}
                cy={node.y}
                r={nodeRadius + 6}
                fill="none"
                stroke="#e11d48"
                strokeWidth={3}
              />
            ) : null}

            {aoeText ? (
              <g transform={`translate(${node.x}, ${node.y - nodeRadius - 14})`}>
                <rect
                  x="-24"
                  y="-9"
                  width="48"
                  height="18"
                  rx="9"
                  fill={isCriticalNode ? '#ffe4e6' : '#f1f5f9'}
                  stroke={isCriticalNode ? '#e11d48' : '#94a3b8'}
                  strokeWidth={1.2}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={10}
                  fontWeight={700}
                  fill={isCriticalNode ? '#be123c' : '#334155'}
                >
                  {aoeText}
                </text>
              </g>
            ) : badgeText ? (
              <g transform={`translate(${node.x}, ${node.y - nodeRadius - 13})`}>
                <rect
                  x="-21"
                  y="-8"
                  width="42"
                  height="16"
                  rx="8"
                  fill="#eef2ff"
                  stroke="#818cf8"
                  strokeWidth={1}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={10}
                  fontWeight={700}
                  fill="#3730a3"
                >
                  {badgeText}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
