import type {
  GlossaryTerm,
  NodeInspectorInfo,
  NodePathResult,
  TreeNode,
} from './types';

export const TREE_GLOSSARY: readonly GlossaryTerm[] = [
  {
    key: 'root',
    title: '根節點 (Root)',
    summary: '整棵樹最頂端的起點，沒有父節點（深度為 0、第 1 層）。',
  },
  {
    key: 'parent',
    title: '父節點 (Parent)',
    summary: '直接連到某個節點「正上方」的節點。',
  },
  {
    key: 'child',
    title: '子節點 (Child)',
    summary: '直接連在某個節點「正下方」的左／右節點。',
  },
  {
    key: 'leaf',
    title: '葉節點 (Leaf)',
    summary: '沒有任何子節點的末端節點（階度為 0）。',
  },
  {
    key: 'sibling',
    title: '兄弟節點 (Sibling)',
    summary: '擁有「同一個父節點」的另一個子節點。',
  },
  {
    key: 'degree',
    title: '階度 (Degree)',
    summary: '一個節點擁有的「子節點數量」（二元樹中只會是 0、1 或 2）。',
  },
  {
    key: 'depth',
    title: '深度 / 層數 (Depth / Level)',
    summary: '從根節點往下走幾條邊到達該節點（根深度為 0、層數為第 1 層）。',
  },
  {
    key: 'path',
    title: '路徑 (Path)',
    summary: '從根節點一路沿著邊線走到目標節點所經過的節點序列。',
  },
];

export const TREE_GLOSSARY_EN: readonly GlossaryTerm[] = [
  {
    key: 'root',
    title: 'Root Node',
    summary: 'The topmost starting node of the tree with no parent (depth 0, level 1).',
  },
  {
    key: 'parent',
    title: 'Parent Node',
    summary: 'The node directly connected one edge above a given node.',
  },
  {
    key: 'child',
    title: 'Child Node',
    summary: 'A left or right node directly connected one edge below a parent node.',
  },
  {
    key: 'leaf',
    title: 'Leaf Node',
    summary: 'A terminal node with no children (degree 0).',
  },
  {
    key: 'sibling',
    title: 'Sibling Node',
    summary: 'Another child node that shares the exact same parent.',
  },
  {
    key: 'degree',
    title: 'Degree',
    summary: 'The number of children a node has (0, 1, or 2 in a binary tree).',
  },
  {
    key: 'depth',
    title: 'Depth / Level',
    summary: 'Edges from the root to the node (root has depth 0, level 1).',
  },
  {
    key: 'path',
    title: 'Path',
    summary: 'The sequence of nodes traversed from the root down to the target node.',
  },
];

/**
 * 迭代預計算所有節點的關係與屬性（父、子、兄弟、階度、深度）。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)（不預存完整路徑陣列，避免斜樹退化成 O(N^2)）
 */
export function buildNodeInspectorMap(
  root: TreeNode | null,
): ReadonlyMap<string, NodeInspectorInfo> {
  const map = new Map<string, NodeInspectorInfo>();
  if (!root) {
    return map;
  }

  const queue: Array<{
    node: TreeNode;
    depth: number;
    parent: TreeNode | null;
    sibling: TreeNode | null;
  }> = [{ node: root, depth: 0, parent: null, sibling: null }];

  let head = 0;
  while (head < queue.length) {
    const item = queue[head];
    head += 1;
    if (!item) {
      continue;
    }

    const { node, depth, parent, sibling } = item;
    const childCount = (node.left ? 1 : 0) + (node.right ? 1 : 0);
    const degree: 0 | 1 | 2 = childCount === 2 ? 2 : childCount === 1 ? 1 : 0;

    map.set(node.id, {
      nodeId: node.id,
      value: node.value,
      depth,
      level: depth + 1,
      degree,
      isRoot: parent === null,
      isLeaf: degree === 0,
      parentId: parent ? parent.id : null,
      parentValue: parent ? parent.value : null,
      leftChildValue: node.left ? node.left.value : null,
      rightChildValue: node.right ? node.right.value : null,
      siblingValue: sibling ? sibling.value : null,
    });

    if (node.left) {
      queue.push({
        node: node.left,
        depth: depth + 1,
        parent: node,
        sibling: node.right,
      });
    }
    if (node.right) {
      queue.push({
        node: node.right,
        depth: depth + 1,
        parent: node,
        sibling: node.left,
      });
    }
  }

  return map;
}

/**
 * 依 parentId 鏈結回溯取得從根節點到目標節點的完整路徑。
 * 時間複雜度：O(h)（h 為樹高）
 * 空間複雜度：O(h)
 */
export function getPathToNode(
  inspectorMap: ReadonlyMap<string, NodeInspectorInfo>,
  targetNodeId: string | null,
): NodePathResult {
  if (!targetNodeId) {
    return { nodeIds: [], values: [], nodeIdSet: new Set() };
  }

  const reversedIds: string[] = [];
  const reversedValues: string[] = [];
  let cursorId: string | null = targetNodeId;

  while (cursorId !== null) {
    const info = inspectorMap.get(cursorId);
    if (!info) {
      break;
    }
    reversedIds.push(info.nodeId);
    reversedValues.push(info.value);
    cursorId = info.parentId;
  }

  reversedIds.reverse();
  reversedValues.reverse();

  return {
    nodeIds: reversedIds,
    values: reversedValues,
    nodeIdSet: new Set(reversedIds),
  };
}
