import type { CSSProperties } from 'react';
import { clipLineToCircleBoundary } from '../../../shell/AppleGlassNodeEffects';

interface DynamicIslandAddOverlayProps {
  readonly parentX: number;
  readonly parentY: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly side: 'left' | 'right';
  readonly nodeRadius: number;
  readonly isDark: boolean;
  readonly isEditing: boolean;
  readonly previewLabel?: string;
}

/**
 * 獨立的「靈動島彈性分離＋虛化模擬新增節點」SVG 圖層。
 * - 全程 pointer-events-none，絕不干擾 `+` 按鈕熱區，杜絕 hover 死亡迴圈。
 * - 移除多餘濾鏡與光點，直接以純 GPU 果凍彈性分離＋與父節點同頻呼吸浮動（1.45s）呈現。
 */
export function DynamicIslandAddOverlay({
  parentX,
  parentY,
  targetX,
  targetY,
  side,
  nodeRadius,
  isDark,
  isEditing,
  previewLabel,
}: DynamicIslandAddOverlayProps) {
  const dir = side === 'left' ? -1 : 1;
  // `+` 泡泡原始座標（作為彈性分離起點）
  const originX = parentX + dir * (nodeRadius + 6);
  const originY = parentY + nodeRadius + 6;
  const dx = originX - targetX;
  const dy = originY - targetY;

  const edge = clipLineToCircleBoundary(parentX, parentY, targetX, targetY, nodeRadius + 1);
  const trimmed = previewLabel?.trim() ?? '';
  const displayText = trimmed
    ? trimmed.length > 6
      ? `${trimmed.slice(0, 5)}…`
      : trimmed
    : side === 'left'
      ? 'L+'
      : 'R+';

  const dropletStyle = {
    '--di-dx': `${dx}px`,
    '--di-dy': `${dy}px`,
  } as CSSProperties;

  const accentStroke = isEditing
    ? isDark
      ? '#34d399'
      : '#10b981'
    : isDark
      ? '#818cf8'
      : '#6366f1';
  const ghostFill = isEditing
    ? isDark
      ? 'rgba(16, 185, 129, 0.22)'
      : 'rgba(209, 250, 229, 0.78)'
    : isDark
      ? 'rgba(99, 102, 241, 0.16)'
      : 'rgba(238, 242, 255, 0.84)';
  const textFill = isEditing
    ? isDark
      ? '#a7f3d0'
      : '#065f46'
    : isDark
      ? '#c7d2fe'
      : '#4338ca';

  return (
    <g
      key={`${parentX}-${parentY}-${side}`}
      className="pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* 虛線預覽邊（隨虛影同步淡入） */}
      {edge ? (
        <line
          x1={edge.x1}
          y1={edge.y1}
          x2={edge.x2}
          y2={edge.y2}
          stroke={accentStroke}
          strokeWidth={2}
          strokeDasharray="5 4"
          strokeLinecap="round"
          className="cbs-di-edge-enter"
        />
      ) : null}

      {/* 半透明虛化模擬目標節點（中層果凍彈性分離彈出，內層與父節點同頻 1.45s 呼吸浮動） */}
      <g transform={`translate(${targetX}, ${targetY})`}>
        <g style={dropletStyle} className="cbs-di-ghost-enter">
          <g className="cbs-di-ghost-float">
            <circle
              r={nodeRadius + 5}
              fill={accentStroke}
              fillOpacity={isEditing ? 0.15 : 0.09}
            />
            <circle
              r={nodeRadius}
              fill={ghostFill}
              stroke={accentStroke}
              strokeWidth={isEditing ? 2.2 : 1.9}
              strokeDasharray={isEditing ? '6 3' : '4 3'}
            />
            <text
              x={0}
              y={1}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={trimmed ? 12 : 11}
              fontWeight={700}
              fill={textFill}
            >
              {displayText}
            </text>
          </g>
        </g>
      </g>
    </g>
  );
}
