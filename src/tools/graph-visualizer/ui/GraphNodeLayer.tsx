import type { PointerEvent } from 'react';
import {
  AppleGlassNodeOrb,
  AppleLiquidRipple,
  NodeHoldHintPill,
  NodeLongPressRing,
  SwissHoverGearRing,
  GeistHoverDodecagonRing,
} from '../../../shell/AppleGlassNodeEffects';
import { usePreferences } from '../../../shell/preferences';
import type { GraphNode, GraphStep } from '../logic/types';

interface LongPressBridge {
  readonly pressingId: string | null;
  readonly poppedId: string | null;
  readonly startPress: (id: string, x: number, y: number, onReady: () => void) => void;
  readonly movePress: (x: number, y: number) => void;
  readonly cancelPress: () => void;
}

interface GraphNodeLayerProps {
  readonly nodes: readonly GraphNode[];
  readonly step: GraphStep | null;
  readonly visitedSet: ReadonlySet<string>;
  readonly startNodeId: string | null;
  readonly selectedNodeId: string | null;
  readonly edgeSourceNodeId: string | null;
  readonly draggingNodeId: string | null;
  readonly hoveredNodeId: string | null;
  readonly editMode: 'drag' | 'add-node' | 'add-edge';
  readonly nodeRadius: number;
  readonly isEn: boolean;
  readonly longPress: LongPressBridge;
  readonly onHoverNode: (nodeId: string | null) => void;
  readonly onLeaveNode: (nodeId: string) => void;
  readonly onNodePointerDown: (e: PointerEvent<SVGGElement>, nodeId: string) => void;
  readonly onNodePointerMove: (e: PointerEvent<SVGGElement>) => void;
  readonly onNodePointerUp: (e: PointerEvent<SVGGElement>, nodeId: string) => void;
  readonly onStartRename?: (node: GraphNode) => void;
  readonly onQuickDeleteNode?: (nodeId: string) => void;
  readonly onQuickAddNeighbor?: (nodeId: string) => void;
  readonly onStartConnect?: (nodeId: string, e: PointerEvent<SVGGElement>) => void;
}

export function GraphNodeLayer({
  nodes,
  step,
  visitedSet,
  startNodeId,
  selectedNodeId,
  edgeSourceNodeId,
  draggingNodeId,
  hoveredNodeId,
  editMode,
  nodeRadius,
  isEn,
  longPress,
  onHoverNode,
  onLeaveNode,
  onNodePointerDown,
  onNodePointerMove,
  onNodePointerUp,
  onStartRename,
  onQuickDeleteNode,
  onQuickAddNeighbor,
  onStartConnect,
}: GraphNodeLayerProps) {
  const { uiSkin, theme } = usePreferences();
  const isAppleSkin = uiSkin === 'apple';
  const isDark = theme === 'dark';

  return (
    <>
      {nodes.map((node) => {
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
            onMouseEnter={() => onHoverNode(node.id)}
            onMouseLeave={() => {
              onLeaveNode(node.id);
              longPress.cancelPress();
            }}
            onPointerDown={(e) => {
              onNodePointerDown(e, node.id);
              if (e.button === 0 && onStartRename) {
                longPress.startPress(node.id, e.clientX, e.clientY, () => onStartRename(node));
              }
            }}
            onPointerMove={(e) => {
              onNodePointerMove(e);
              longPress.movePress(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              longPress.cancelPress();
              onNodePointerUp(e, node.id);
            }}
            onPointerCancel={() => longPress.cancelPress()}
            onDoubleClick={(e) => {
              if (!onStartRename) return;
              e.stopPropagation();
              onStartRename(node);
            }}
          >
            {isHoveredNode && !isDragging ? (
              <circle r={nodeRadius + 26} fill="transparent" />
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
                <NodeLongPressRing
                  radius={nodeRadius}
                  isAppleSkin={isAppleSkin}
                  isDark={isDark}
                />
              ) : null}
              {isHoveredNode ? (
                isAppleSkin ? (
                  <AppleLiquidRipple />
                ) : uiSkin === 'swiss' ? (
                  <SwissHoverGearRing radius={nodeRadius} />
                ) : uiSkin === 'geist' ? (
                  <GeistHoverDodecagonRing radius={nodeRadius} />
                ) : (
                  <>
                    <circle
                      r={nodeRadius + 3}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={3}
                      className="node-hover-halo"
                    />
                    <circle
                      r={nodeRadius + 3}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={2}
                      className="node-hover-halo"
                      style={{ animationDelay: '0.55s' }}
                    />
                  </>
                )
              ) : null}
              {isCurrent && (
                <circle
                  r={nodeRadius + 6}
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
                  r={nodeRadius + 5}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              )}
              <circle
                r={nodeRadius}
                fill={isAppleSkin ? 'transparent' : fillColor}
                stroke={isAppleSkin ? 'none' : strokeColor}
                strokeWidth={isStart ? 3 : 2.2}
                style={{
                  transform: isCurrent ? 'scale(1.08)' : 'scale(1)',
                  transitionProperty: 'fill, stroke, transform',
                  transitionDuration: 'var(--anim-duration, 240ms)',
                }}
              />
              {isAppleSkin ? (
                <AppleGlassNodeOrb
                  radius={nodeRadius}
                  accentColor={
                    isHoveredNode
                      ? '#f59e0b'
                      : isCurrent || isVisited || isStart
                        ? strokeColor
                        : undefined
                  }
                  tintColor={isCurrent ? '#fbbf24' : isVisited ? '#10b981' : undefined}
                />
              ) : null}
              {isHoveredNode && !isDragging && longPress.pressingId !== node.id && onStartRename ? (
                <NodeHoldHintPill y={nodeRadius + 22} isEn={isEn} />
              ) : null}
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={14}
                fontWeight={700}
                fill={isAppleSkin ? (isDark ? '#f8fafc' : '#0f172a') : textColor}
                pointerEvents="none"
              >
                {node.label}
              </text>

              {isHoveredNode && !isDragging && onQuickDeleteNode ? (
                <g
                  transform={`translate(${nodeRadius + 6}, ${-nodeRadius - 4})`}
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

              {isHoveredNode && !isDragging && onStartConnect ? (
                <g
                  transform={`translate(${-nodeRadius - 6}, ${nodeRadius + 6})`}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    onStartConnect(node.id, event);
                  }}
                  className="cursor-crosshair"
                >
                  <g className="node-quick-btn">
                    <title>{isEn ? 'Drag to connect to another node' : '拖曳拉線連接至其他節點'}</title>
                    <circle r={9.5} fill="#eef2ff" stroke="#6366f1" strokeWidth={1.6} />
                    <text
                      x={0}
                      y={0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={11}
                      fontWeight={700}
                      fill="#4f46e5"
                    >
                      ↗
                    </text>
                  </g>
                </g>
              ) : null}

              {isHoveredNode && !isDragging && onQuickAddNeighbor ? (
                <g
                  transform={`translate(${nodeRadius + 6}, ${nodeRadius + 6})`}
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
                <g transform={`translate(0, ${nodeRadius + 13})`}>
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
                    fontWeight={700}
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
    </>
  );
}
