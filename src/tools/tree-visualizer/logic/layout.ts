import type {
  LayoutEdge,
  LayoutOptions,
  PositionedNode,
  TreeLayoutResult,
  TreeNode,
} from './types';

const DEFAULT_HORIZONTAL_GAP = 72;
const DEFAULT_VERTICAL_GAP = 92;
const DEFAULT_PADDING_X = 64;
const DEFAULT_PADDING_Y = 72;

interface TraversalFrame {
  readonly node: TreeNode;
  readonly depth: number;
  readonly parentId: string | null;
  readonly side: 'left' | 'right' | null;
}

/**
 * 迭代式中序編號座標排版演算法（Iterative In-Order X + Depth Y）。
 * - 每個節點依中序走訪順序獲得唯一水平索引 x = paddingX + inOrderIndex * horizontalGap
 * - 垂直座標依深度決定 y = paddingY + depth * verticalGap
 * - 畫布寬度嚴格為 O(N)，徹底避免 O(2^h) 斜樹寬度爆炸；迭代實作避免深斜樹遞迴爆棧。
 *
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function layoutBinaryTree(
  root: TreeNode | null,
  options: LayoutOptions = {}
): TreeLayoutResult {
  const horizontalGap = options.horizontalGap ?? DEFAULT_HORIZONTAL_GAP;
  const verticalGap = options.verticalGap ?? DEFAULT_VERTICAL_GAP;
  const paddingX = options.paddingX ?? DEFAULT_PADDING_X;
  const paddingY = options.paddingY ?? DEFAULT_PADDING_Y;

  if (root === null) {
    return {
      nodes: [],
      edges: [],
      width: paddingX * 2,
      height: paddingY * 2,
      nodeCount: 0,
      treeHeight: 0,
    };
  }

  const stack: TraversalFrame[] = [];
  const positionedNodes: PositionedNode[] = [];
  const nodeById = new Map<string, PositionedNode>();
  const pendingEdges: Array<{
    readonly fromId: string;
    readonly toId: string;
    readonly side: 'left' | 'right';
  }> = [];

  let current: TraversalFrame | null = {
    node: root,
    depth: 0,
    parentId: null,
    side: null,
  };
  let inOrderIndex = 0;
  let maxDepth = 0;

  while (current !== null || stack.length > 0) {
    while (current !== null) {
      stack.push(current);
      if (current.node.left !== null) {
        current = {
          node: current.node.left,
          depth: current.depth + 1,
          parentId: current.node.id,
          side: 'left',
        };
      } else {
        current = null;
      }
    }

    const frame = stack.pop();
    if (!frame) {
      break;
    }

    const x = paddingX + inOrderIndex * horizontalGap;
    const y = paddingY + frame.depth * verticalGap;
    inOrderIndex += 1;

    if (frame.depth > maxDepth) {
      maxDepth = frame.depth;
    }

    const positioned: PositionedNode = {
      id: frame.node.id,
      value: frame.node.value,
      x,
      y,
      depth: frame.depth,
      isRoot: frame.parentId === null,
    };

    positionedNodes.push(positioned);
    nodeById.set(positioned.id, positioned);

    if (frame.parentId !== null && frame.side !== null) {
      pendingEdges.push({
        fromId: frame.parentId,
        toId: frame.node.id,
        side: frame.side,
      });
    }

    if (frame.node.right !== null) {
      current = {
        node: frame.node.right,
        depth: frame.depth + 1,
        parentId: frame.node.id,
        side: 'right',
      };
    } else {
      current = null;
    }
  }

  const edges: LayoutEdge[] = [];
  for (const edge of pendingEdges) {
    const parent = nodeById.get(edge.fromId);
    const child = nodeById.get(edge.toId);
    if (parent && child) {
      edges.push({
        id: `${parent.id}->${child.id}`,
        fromId: parent.id,
        toId: child.id,
        x1: parent.x,
        y1: parent.y,
        x2: child.x,
        y2: child.y,
        side: edge.side,
      });
    }
  }

  const width = Math.max(
    paddingX * 2,
    paddingX * 2 + Math.max(0, inOrderIndex - 1) * horizontalGap
  );
  const height = Math.max(
    paddingY * 2,
    paddingY * 2 + maxDepth * verticalGap
  );

  return {
    nodes: positionedNodes,
    edges,
    width,
    height,
    nodeCount: positionedNodes.length,
    treeHeight: maxDepth + 1,
  };
}
