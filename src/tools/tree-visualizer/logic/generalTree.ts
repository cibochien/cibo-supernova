import { layoutBinaryTree } from './layout';
import type { TreeNode } from './types';

export interface GeneralTreeNode {
  readonly id: string;
  readonly value: string;
  readonly children: GeneralTreeNode[];
}

export type LcrsEdgeKind = 'general-child' | 'first-child' | 'next-sibling';

export interface LcrsPositionedNode {
  readonly id: string;
  readonly value: string;
  readonly isRoot: boolean;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
}

export interface LcrsEdge {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly kind: LcrsEdgeKind;
}

export interface LcrsLayoutSnapshot {
  readonly nodes: readonly LcrsPositionedNode[];
  readonly width: number;
  readonly height: number;
}

export interface LcrsConversionResult {
  readonly root: GeneralTreeNode | null;
  readonly nodeCount: number;
  readonly binaryRoot: TreeNode | null;
  readonly binaryHeight: number;
  readonly generalLayout: LcrsLayoutSnapshot;
  readonly binaryLayout: LcrsLayoutSnapshot;
  readonly generalEdges: readonly LcrsEdge[];
  readonly siblingEdges: readonly LcrsEdge[];
  readonly binaryEdges: readonly LcrsEdge[];
  readonly levelOrderTokens: readonly (string | null)[];
}

export const LCRS_PRESETS: ReadonlyArray<{
  readonly id: string;
  readonly label: string;
  readonly labelEn: string;
  readonly text: string;
}> = [
  {
    id: 'standard',
    label: '標準多叉樹',
    labelEn: 'Standard N-ary',
    text: 'A: B, C, D\nB: E, F\nD: G, H, I',
  },
  {
    id: 'wide',
    label: '寬扁 5 叉樹',
    labelEn: 'Wide 5-ary',
    text: 'Root: N1, N2, N3, N4, N5\nN2: K1, K2\nN4: M1',
  },
  {
    id: 'paren',
    label: '括號表示法',
    labelEn: 'Nested Parens',
    text: 'A(B(E, F), C, D(G))',
  },
];

function binaryTreeToLevelOrderTokens(root: TreeNode | null): readonly (string | null)[] {
  if (!root) {
    return [];
  }

  // 與 builder.ts 的精簡層序格式（Compact Level-Order）完全一致：
  // 只對非空節點展開左右子節點，不產生多餘 null，且支援任意深度（O(N)）。
  const tokens: Array<string | null> = [];
  const queue: Array<TreeNode | null> = [root];
  let head = 0;

  while (head < queue.length) {
    const node = queue[head] ?? null;
    head += 1;
    if (!node) {
      tokens.push(null);
      continue;
    }
    tokens.push(node.value);
    queue.push(node.left);
    queue.push(node.right);
  }

  // 移除尾端多餘的 null
  while (tokens.length > 0 && tokens[tokens.length - 1] === null) {
    tokens.pop();
  }

  return tokens;
}

function parseParenthesizedTree(text: string): GeneralTreeNode | null {
  const tokens: string[] = [];
  let buffer = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (ch === '(' || ch === ')' || ch === ',') {
      const trimmed = buffer.trim();
      if (trimmed) {
        tokens.push(trimmed);
      }
      buffer = '';
      tokens.push(ch);
    } else {
      buffer += ch;
    }
  }
  const tail = buffer.trim();
  if (tail) {
    tokens.push(tail);
  }

  let seq = 0;
  let root: GeneralTreeNode | null = null;
  const parentStack: GeneralTreeNode[] = [];
  let lastNode: GeneralTreeNode | null = null;

  for (const token of tokens) {
    if (token === '(') {
      if (lastNode) {
        parentStack.push(lastNode);
      }
    } else if (token === ')') {
      parentStack.pop();
    } else if (token === ',') {
      // 同層下一個兄弟
    } else {
      const node: GeneralTreeNode = {
        id: `gt-${seq}`,
        value: token,
        children: [],
      };
      seq += 1;
      const parent = parentStack[parentStack.length - 1];
      if (parent) {
        parent.children.push(node);
      } else if (!root) {
        root = node;
      }
      lastNode = node;
    }
  }

  return root;
}

function parseAdjacencyLines(text: string): GeneralTreeNode | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return null;
  }

  const adj = new Map<string, string[]>();
  const allNames: string[] = [];
  const seenNames = new Set<string>();
  const childNames = new Set<string>();

  const registerName = (name: string) => {
    if (!seenNames.has(name)) {
      seenNames.add(name);
      allNames.push(name);
    }
  };

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) {
      const single = line.replace(/[,，]+/g, ' ').trim();
      if (single) {
        registerName(single);
      }
      continue;
    }
    const parentName = line.slice(0, colonIdx).trim();
    if (!parentName) {
      continue;
    }
    registerName(parentName);

    const rawChildren = line
      .slice(colonIdx + 1)
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.toLowerCase() !== 'null' && s.toLowerCase() !== 'none');

    const list = adj.get(parentName) ?? [];
    for (const child of rawChildren) {
      registerName(child);
      if (child !== parentName && !list.includes(child)) {
        list.push(child);
        childNames.add(child);
      }
    }
    adj.set(parentName, list);
  }

  if (allNames.length === 0) {
    return null;
  }

  const rootName = allNames.find((name) => !childNames.has(name)) ?? allNames[0]!;
  const visited = new Set<string>([rootName]);
  let seq = 0;
  const root: GeneralTreeNode = {
    id: `gt-${seq}`,
    value: rootName,
    children: [],
  };
  seq += 1;

  // BFS 迭代建樹，防止循環參照造成無窮遞迴（O(N)）
  const queue: GeneralTreeNode[] = [root];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head]!;
    head += 1;
    const childList = adj.get(current.value) ?? [];
    for (const childName of childList) {
      if (visited.has(childName)) {
        continue;
      }
      visited.add(childName);
      const childNode: GeneralTreeNode = {
        id: `gt-${seq}`,
        value: childName,
        children: [],
      };
      seq += 1;
      current.children.push(childNode);
      queue.push(childNode);
    }
  }

  return root;
}

/**
 * 解析一般樹文字（支援「父: 子1, 子2」多行格式與「A(B(E, F), C)」括號格式）。
 * 時間複雜度：O(N)，空間複雜度：O(N)。
 */
export function parseGeneralTree(text: string): GeneralTreeNode | null {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }
  if (!trimmed.includes(':') && trimmed.includes('(') && trimmed.includes(')')) {
    return parseParenthesizedTree(trimmed);
  }
  return parseAdjacencyLines(trimmed);
}

/**
 * 一般樹線性迭代排版（依子樹葉節點數分配 X 座標，避免 O(2^h) 爆炸與遞迴爆棧）。
 * 時間複雜度：O(N)，空間複雜度：O(N)。
 */
export function layoutGeneralTree(root: GeneralTreeNode | null): LcrsLayoutSnapshot {
  if (!root) {
    return { nodes: [], width: 0, height: 0 };
  }

  const horizontalGap = 86;
  const verticalGap = 92;
  const paddingX = 64;
  const paddingY = 64;

  // 1. 迭代後序收集，計算每個節點的葉子寬度（leafSpan）
  const postOrder: GeneralTreeNode[] = [];
  const stack: GeneralTreeNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    postOrder.push(node);
    for (let i = 0; i < node.children.length; i += 1) {
      stack.push(node.children[i]!);
    }
  }
  postOrder.reverse();

  const spanMap = new Map<string, number>();
  for (const node of postOrder) {
    if (node.children.length === 0) {
      spanMap.set(node.id, 1);
    } else {
      let sum = 0;
      for (const child of node.children) {
        sum += spanMap.get(child.id) ?? 1;
      }
      spanMap.set(node.id, sum);
    }
  }

  // 2. 迭代前序分配座標
  const nodes: LcrsPositionedNode[] = [];
  let maxX = 0;
  let maxY = 0;

  const placeStack: Array<{ node: GeneralTreeNode; startSlot: number; depth: number }> = [
    { node: root, startSlot: 0, depth: 0 },
  ];

  while (placeStack.length > 0) {
    const { node, startSlot, depth } = placeStack.pop()!;
    const span = spanMap.get(node.id) ?? 1;
    const centerSlot = startSlot + (span - 1) / 2;
    const x = paddingX + centerSlot * horizontalGap;
    const y = paddingY + depth * verticalGap;

    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;

    nodes.push({
      id: node.id,
      value: node.value,
      isRoot: depth === 0,
      x,
      y,
      depth,
    });

    let cursor = startSlot;
    const childPlacements: Array<{ node: GeneralTreeNode; startSlot: number; depth: number }> = [];
    for (const child of node.children) {
      const childSpan = spanMap.get(child.id) ?? 1;
      childPlacements.push({ node: child, startSlot: cursor, depth: depth + 1 });
      cursor += childSpan;
    }
    for (let i = childPlacements.length - 1; i >= 0; i -= 1) {
      placeStack.push(childPlacements[i]!);
    }
  }

  return {
    nodes,
    width: maxX + paddingX,
    height: maxY + paddingY,
  };
}

/**
 * 一般樹轉二元樹（左子右兄弟法 LCRS：Left-Child Right-Sibling）。
 * 時間複雜度：O(N)，空間複雜度：O(N)。
 */
export function convertGeneralTreeToLcrs(root: GeneralTreeNode | null): LcrsConversionResult {
  if (!root) {
    return {
      root: null,
      nodeCount: 0,
      binaryRoot: null,
      binaryHeight: 0,
      generalLayout: { nodes: [], width: 0, height: 0 },
      binaryLayout: { nodes: [], width: 0, height: 0 },
      generalEdges: [],
      siblingEdges: [],
      binaryEdges: [],
      levelOrderTokens: [],
    };
  }

  const generalLayout = layoutGeneralTree(root);
  const generalEdges: LcrsEdge[] = [];
  const siblingEdges: LcrsEdge[] = [];
  const binaryEdges: LcrsEdge[] = [];

  // 迭代建立二元樹節點並對應相同 id
  const binaryNodeMap = new Map<string, TreeNode>();
  const bfsQueue: GeneralTreeNode[] = [root];
  let head = 0;

  while (head < bfsQueue.length) {
    const gNode = bfsQueue[head]!;
    head += 1;
    binaryNodeMap.set(gNode.id, {
      id: gNode.id,
      value: gNode.value,
      left: null,
      right: null,
    });
    for (const child of gNode.children) {
      bfsQueue.push(child);
    }
  }

  for (const gNode of bfsQueue) {
    const bParent = binaryNodeMap.get(gNode.id)!;
    for (let i = 0; i < gNode.children.length; i += 1) {
      const child = gNode.children[i]!;
      const kind: LcrsEdgeKind = i === 0 ? 'first-child' : 'general-child';
      generalEdges.push({
        id: `ge-${gNode.id}-${child.id}`,
        fromId: gNode.id,
        toId: child.id,
        kind,
      });

      if (i === 0) {
        const firstChildB = binaryNodeMap.get(child.id)!;
        bParent.left = firstChildB;
        binaryEdges.push({
          id: `be-l-${gNode.id}-${child.id}`,
          fromId: gNode.id,
          toId: child.id,
          kind: 'first-child',
        });
      }

      if (i < gNode.children.length - 1) {
        const nextSibling = gNode.children[i + 1]!;
        const currB = binaryNodeMap.get(child.id)!;
        const nextB = binaryNodeMap.get(nextSibling.id)!;
        currB.right = nextB;
        const sibEdge: LcrsEdge = {
          id: `se-${child.id}-${nextSibling.id}`,
          fromId: child.id,
          toId: nextSibling.id,
          kind: 'next-sibling',
        };
        siblingEdges.push(sibEdge);
        binaryEdges.push(sibEdge);
      }
    }
  }

  const binaryRoot = binaryNodeMap.get(root.id) ?? null;
  const rawBinaryLayout = layoutBinaryTree(binaryRoot);
  let binaryHeight = 0;
  const binaryNodes: LcrsPositionedNode[] = rawBinaryLayout.nodes.map((n) => {
    if (n.depth + 1 > binaryHeight) {
      binaryHeight = n.depth + 1;
    }
    return {
      id: n.id,
      value: n.value,
      isRoot: n.isRoot,
      x: n.x,
      y: n.y,
      depth: n.depth,
    };
  });

  return {
    root,
    nodeCount: bfsQueue.length,
    binaryRoot,
    binaryHeight,
    generalLayout,
    binaryLayout: {
      nodes: binaryNodes,
      width: rawBinaryLayout.width,
      height: rawBinaryLayout.height,
    },
    generalEdges,
    siblingEdges,
    binaryEdges,
    levelOrderTokens: binaryTreeToLevelOrderTokens(binaryRoot),
  };
}
