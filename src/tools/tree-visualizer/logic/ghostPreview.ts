import type { PositionedNode } from './types';

export interface GhostChildPosition {
  readonly x: number;
  readonly y: number;
  readonly side: 'left' | 'right';
}

const DEFAULT_OFFSET_X = 56;
const DEFAULT_OFFSET_Y = 92;
const MIN_CLEARANCE_X = 48;
const SAME_ROW_TOLERANCE_Y = 36;

/**
 * 預測新增左／右子節點的虛化模擬落點座標（純函式，O(N)，不重排整棵樹）。
 * - 優先落在父節點左下方 / 右下方 (parent.x ± 56, parent.y + 92)。
 * - 若該層附近已有其他節點（距離 < 48px），自動往空隙微調避開重疊。
 */
export function predictGhostChildPosition(
  nodes: readonly PositionedNode[],
  parent: PositionedNode,
  side: 'left' | 'right',
): GhostChildPosition {
  const dir = side === 'left' ? -1 : 1;
  const targetY = parent.y + DEFAULT_OFFSET_Y;
  const baseX = parent.x + dir * DEFAULT_OFFSET_X;

  const sameRowXs = nodes
    .filter((n) => n.id !== parent.id && Math.abs(n.y - targetY) <= SAME_ROW_TOLERANCE_Y)
    .map((n) => n.x);

  const hasCollision = (candidateX: number): boolean =>
    sameRowXs.some((x) => Math.abs(x - candidateX) < MIN_CLEARANCE_X);

  if (!hasCollision(baseX)) {
    return { x: baseX, y: targetY, side };
  }

  // 先嘗試往外推展或稍微內縮，尋找第一個無碰撞的安全空位
  const candidateOffsets = [
    dir * 76,
    dir * 38,
    dir * 96,
    dir * 116,
    dir * 26,
  ];

  for (const offset of candidateOffsets) {
    const candidateX = parent.x + offset;
    if (!hasCollision(candidateX)) {
      return { x: candidateX, y: targetY, side };
    }
  }

  // 若整排非常擁擠，略微下移半層作為最後防線確保不遮蓋既有節點
  return { x: baseX, y: targetY + 26, side };
}
