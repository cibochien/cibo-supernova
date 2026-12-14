export interface HuffLayoutNodeInput {
  readonly id: number;
  readonly char: string | null;
  readonly freq: number;
  readonly left: HuffLayoutNodeInput | null;
  readonly right: HuffLayoutNodeInput | null;
}

export interface HuffmanVisualNode {
  readonly id: number;
  readonly char: string | null;
  readonly freq: number;
  readonly isLeaf: boolean;
  readonly x: number;
  readonly y: number;
}

export interface HuffmanVisualEdge {
  readonly id: string;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly bit: '0' | '1';
}

export type HuffmanTreeVisual =
  | { readonly mode: 'empty' }
  | {
      readonly mode: 'tree';
      readonly nodes: readonly HuffmanVisualNode[];
      readonly edges: readonly HuffmanVisualEdge[];
      readonly width: number;
      readonly height: number;
    }
  | {
      readonly mode: 'summary';
      readonly uniqueChars: number;
      readonly maxVisualK: number;
    };

export const MAX_VISUAL_HUFFMAN_K = 32;
const LEAF_SPACING_X = 52;
const LEVEL_SPACING_Y = 58;
const PADDING_X = 36;
const PADDING_Y = 30;

/**
 * 迭代式霍夫曼樹座標排版（零遞迴）：
 * 先以中序分配葉節點 X 座標，再由下而上將內部節點置於左右子節點中點。
 */
export function buildHuffmanTreeVisual(
  root: HuffLayoutNodeInput | null,
  uniqueChars: number,
): HuffmanTreeVisual {
  if (!root || uniqueChars === 0) return { mode: 'empty' };
  if (uniqueChars > MAX_VISUAL_HUFFMAN_K) {
    return { mode: 'summary', uniqueChars, maxVisualK: MAX_VISUAL_HUFFMAN_K };
  }

  const depthMap = new Map<number, number>();
  const postOrder: HuffLayoutNodeInput[] = [];
  const stack: Array<{ readonly node: HuffLayoutNodeInput; readonly depth: number }> = [
    { node: root, depth: 0 },
  ];
  let maxDepth = 0;

  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) continue;
    depthMap.set(cur.node.id, cur.depth);
    if (cur.depth > maxDepth) maxDepth = cur.depth;
    postOrder.push(cur.node);
    if (cur.node.left) stack.push({ node: cur.node.left, depth: cur.depth + 1 });
    if (cur.node.right) stack.push({ node: cur.node.right, depth: cur.depth + 1 });
  }

  postOrder.reverse();
  const xMap = new Map<number, number>();
  let nextLeafIndex = 0;

  for (const node of postOrder) {
    if (!node.left && !node.right) {
      xMap.set(node.id, PADDING_X + nextLeafIndex * LEAF_SPACING_X);
      nextLeafIndex += 1;
    } else {
      const lx = node.left ? (xMap.get(node.left.id) ?? PADDING_X) : PADDING_X;
      const rx = node.right ? (xMap.get(node.right.id) ?? lx) : lx;
      xMap.set(node.id, (lx + rx) / 2);
    }
  }

  const nodes: HuffmanVisualNode[] = [];
  const edges: HuffmanVisualEdge[] = [];
  for (const node of postOrder) {
    const x = xMap.get(node.id) ?? PADDING_X;
    const y = PADDING_Y + (depthMap.get(node.id) ?? 0) * LEVEL_SPACING_Y;
    nodes.push({ id: node.id, char: node.char, freq: node.freq, isLeaf: node.char !== null, x, y });
    if (node.left) {
      const toX = xMap.get(node.left.id) ?? x;
      const toY = PADDING_Y + (depthMap.get(node.left.id) ?? 0) * LEVEL_SPACING_Y;
      edges.push({ id: `${node.id}-0-${node.left.id}`, fromX: x, fromY: y, toX, toY, bit: '0' });
    }
    if (node.right) {
      const toX = xMap.get(node.right.id) ?? x;
      const toY = PADDING_Y + (depthMap.get(node.right.id) ?? 0) * LEVEL_SPACING_Y;
      edges.push({ id: `${node.id}-1-${node.right.id}`, fromX: x, fromY: y, toX, toY, bit: '1' });
    }
  }

  const width = Math.max(240, PADDING_X * 2 + Math.max(0, nextLeafIndex - 1) * LEAF_SPACING_X);
  const height = Math.max(120, PADDING_Y * 2 + maxDepth * LEVEL_SPACING_Y);
  return { mode: 'tree', nodes, edges, width, height };
}
