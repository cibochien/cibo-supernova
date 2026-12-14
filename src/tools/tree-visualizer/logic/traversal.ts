import type {
  NestedTraversalToken,
  TraversalOrder,
  TraversalRole,
  TraversalStep,
  TreeNode,
} from './types';

interface NodeRoleMeta {
  readonly role: TraversalRole;
  readonly depth: number;
}

/**
 * 以顯式堆疊迭代標記每個節點相對於根節點的角色（N 根 / L 左子樹 / R 右子樹）與深度。
 * 時間複雜度：O(N)，空間複雜度：O(N)。
 */
function buildNodeRoleAndDepthMap(root: TreeNode): ReadonlyMap<string, NodeRoleMeta> {
  const map = new Map<string, NodeRoleMeta>();
  const stack: Array<{ readonly node: TreeNode; readonly role: TraversalRole; readonly depth: number }> = [
    { node: root, role: 'N', depth: 0 },
  ];

  while (stack.length > 0) {
    const entry = stack.pop();
    if (!entry) continue;
    map.set(entry.node.id, { role: entry.role, depth: entry.depth });

    if (entry.node.right) {
      stack.push({
        node: entry.node.right,
        role: entry.depth === 0 ? 'R' : entry.role,
        depth: entry.depth + 1,
      });
    }
    if (entry.node.left) {
      stack.push({
        node: entry.node.left,
        role: entry.depth === 0 ? 'L' : entry.role,
        depth: entry.depth + 1,
      });
    }
  }

  return map;
}

/**
 * 計算二元樹的四種標準走訪序列（全採迭代實作，避免極端斜樹遞迴爆棧）。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function computeTraversalSteps(
  root: TreeNode | null,
  order: TraversalOrder,
): readonly TraversalStep[] {
  if (!root) {
    return [];
  }

  const visitedNodes: TreeNode[] = [];

  if (order === 'preorder') {
    const stack: TreeNode[] = [root];
    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) {
        continue;
      }
      visitedNodes.push(current);
      if (current.right) {
        stack.push(current.right);
      }
      if (current.left) {
        stack.push(current.left);
      }
    }
  } else if (order === 'inorder') {
    const stack: TreeNode[] = [];
    let current: TreeNode | null = root;
    while (current !== null || stack.length > 0) {
      while (current !== null) {
        stack.push(current);
        current = current.left;
      }
      const popped = stack.pop();
      if (!popped) {
        break;
      }
      visitedNodes.push(popped);
      current = popped.right;
    }
  } else if (order === 'postorder') {
    const stack: Array<{ node: TreeNode; expanded: boolean }> = [
      { node: root, expanded: false },
    ];
    while (stack.length > 0) {
      const entry = stack.pop();
      if (!entry) {
        continue;
      }
      if (entry.expanded) {
        visitedNodes.push(entry.node);
      } else {
        stack.push({ node: entry.node, expanded: true });
        if (entry.node.right) {
          stack.push({ node: entry.node.right, expanded: false });
        }
        if (entry.node.left) {
          stack.push({ node: entry.node.left, expanded: false });
        }
      }
    }
  } else {
    // levelorder: 使用 head 指標避免 Array.shift() 造成 O(N^2)
    const queue: TreeNode[] = [root];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      if (!current) {
        continue;
      }
      visitedNodes.push(current);
      if (current.left) {
        queue.push(current.left);
      }
      if (current.right) {
        queue.push(current.right);
      }
    }
  }

  const metaMap = buildNodeRoleAndDepthMap(root);

  return visitedNodes.map((node, index) => {
    const meta = metaMap.get(node.id);
    return {
      nodeId: node.id,
      value: node.value,
      stepIndex: index,
      role: meta?.role,
      depth: meta?.depth,
    };
  });
}

/**
 * 方案 B / C：以指定焦點節點為根，迭代標記其子樹內每個節點的 N / L / R 角色。
 * 不在焦點子樹內的節點不會出現在回傳 Map 中（供畫布淡化外部節點）。
 */
export function computeSubtreeRoleMap(
  root: TreeNode | null,
  focusNodeId: string | null,
): ReadonlyMap<string, TraversalRole> {
  if (!root) return new Map();

  let focusNode: TreeNode | null = root;
  if (focusNodeId && focusNodeId !== root.id) {
    focusNode = null;
    const findStack: TreeNode[] = [root];
    while (findStack.length > 0) {
      const cur = findStack.pop();
      if (!cur) continue;
      if (cur.id === focusNodeId) {
        focusNode = cur;
        break;
      }
      if (cur.right) findStack.push(cur.right);
      if (cur.left) findStack.push(cur.left);
    }
    if (!focusNode) focusNode = root;
  }

  const roleMap = new Map<string, TraversalRole>();
  const stack: Array<{ readonly node: TreeNode; readonly role: TraversalRole }> = [
    { node: focusNode, role: 'N' },
  ];
  while (stack.length > 0) {
    const entry = stack.pop();
    if (!entry) continue;
    roleMap.set(entry.node.id, entry.role);
    if (entry.node.right) {
      stack.push({
        node: entry.node.right,
        role: entry.node.id === focusNode.id ? 'R' : entry.role,
      });
    }
    if (entry.node.left) {
      stack.push({
        node: entry.node.left,
        role: entry.node.id === focusNode.id ? 'L' : entry.role,
      });
    }
  }
  return roleMap;
}

/**
 * 方案 C：依據目前走訪到的節點，推導最適合的「當前子樹焦點」：
 * - 若當前節點本身有子節點，直接以它為 N 展開其 NLR；
 * - 若為葉節點，則聚焦於其父節點，清楚呈現它屬於父節點的 L 或 R。
 */
export function findNearestSubtreeFocusId(
  root: TreeNode | null,
  activeNodeId: string | null,
): string | null {
  if (!root) return null;
  if (!activeNodeId || activeNodeId === root.id) return root.id;

  const stack: Array<{ readonly node: TreeNode; readonly parentId: string | null }> = [
    { node: root, parentId: null },
  ];
  while (stack.length > 0) {
    const entry = stack.pop();
    if (!entry) continue;
    if (entry.node.id === activeNodeId) {
      const hasChild = entry.node.left !== null || entry.node.right !== null;
      return hasChild ? entry.node.id : (entry.parentId ?? root.id);
    }
    if (entry.node.right) stack.push({ node: entry.node.right, parentId: entry.node.id });
    if (entry.node.left) stack.push({ node: entry.node.left, parentId: entry.node.id });
  }
  return root.id;
}

/**
 * 方案 A：以顯式堆疊產生「巢狀括號」走訪 token 串列（供前序 NLR / 中序 LNR / 後序 LRN 顯示遞迴層次）。
 * 僅為「非總根且擁有子節點」的子樹加上 [ ... ] 括號，避免葉節點過度包覆。
 */
export function computeNestedTraversalTokens(
  root: TreeNode | null,
  order: Exclude<TraversalOrder, 'levelorder'>,
  visibleCount: number,
  focusRoleMap?: ReadonlyMap<string, TraversalRole>,
): readonly NestedTraversalToken[] {
  if (!root || visibleCount <= 0) return [];

  type Frame =
    | { readonly kind: 'visit'; readonly node: TreeNode; readonly depth: number; readonly branchRole: TraversalRole }
    | { readonly kind: 'emit-node'; readonly node: TreeNode; readonly branchRole: TraversalRole }
    | { readonly kind: 'emit-open'; readonly id: string; readonly depth: number; readonly branchRole: TraversalRole }
    | { readonly kind: 'emit-close'; readonly id: string; readonly depth: number; readonly branchRole: TraversalRole };

  const rawTokens: NestedTraversalToken[] = [];
  const stack: Frame[] = [{ kind: 'visit', node: root, depth: 0, branchRole: 'N' }];
  let stepIndex = 0;

  while (stack.length > 0) {
    const frame = stack.pop();
    if (!frame) continue;

    if (frame.kind === 'emit-open') {
      rawTokens.push({ kind: 'open', key: `o-${frame.id}`, depth: frame.depth, role: frame.branchRole });
      continue;
    }
    if (frame.kind === 'emit-close') {
      rawTokens.push({ kind: 'close', key: `c-${frame.id}`, depth: frame.depth, role: frame.branchRole });
      continue;
    }
    if (frame.kind === 'emit-node') {
      const resolvedRole = focusRoleMap?.get(frame.node.id) ?? frame.branchRole;
      rawTokens.push({
        kind: 'node',
        key: `n-${frame.node.id}-${stepIndex}`,
        nodeId: frame.node.id,
        value: frame.node.value,
        stepIndex,
        role: resolvedRole,
      });
      stepIndex += 1;
      continue;
    }

    const { node, depth, branchRole } = frame;
    const wrapBracket = depth >= 1 && (node.left !== null || node.right !== null);
    const leftRole: TraversalRole = depth === 0 ? 'L' : branchRole;
    const rightRole: TraversalRole = depth === 0 ? 'R' : branchRole;

    if (wrapBracket) {
      stack.push({ kind: 'emit-close', id: node.id, depth, branchRole });
    }

    if (order === 'preorder') {
      if (node.right) stack.push({ kind: 'visit', node: node.right, depth: depth + 1, branchRole: rightRole });
      if (node.left) stack.push({ kind: 'visit', node: node.left, depth: depth + 1, branchRole: leftRole });
      stack.push({ kind: 'emit-node', node, branchRole });
    } else if (order === 'inorder') {
      if (node.right) stack.push({ kind: 'visit', node: node.right, depth: depth + 1, branchRole: rightRole });
      stack.push({ kind: 'emit-node', node, branchRole });
      if (node.left) stack.push({ kind: 'visit', node: node.left, depth: depth + 1, branchRole: leftRole });
    } else {
      stack.push({ kind: 'emit-node', node, branchRole });
      if (node.right) stack.push({ kind: 'visit', node: node.right, depth: depth + 1, branchRole: rightRole });
      if (node.left) stack.push({ kind: 'visit', node: node.left, depth: depth + 1, branchRole: leftRole });
    }

    if (wrapBracket) {
      stack.push({ kind: 'emit-open', id: node.id, depth, branchRole });
    }
  }

  // 依 visibleCount 截斷，並去除尚未出現任何節點的空括號對
  const trimmed: NestedTraversalToken[] = [];
  let seenNodes = 0;
  for (const token of rawTokens) {
    if (token.kind === 'node') {
      if (seenNodes >= visibleCount) break;
      trimmed.push(token);
      seenNodes += 1;
    } else if (seenNodes < visibleCount || token.kind === 'close') {
      trimmed.push(token);
    }
  }

  // 清理尾端未包含節點的孤立 open 括號
  while (trimmed.length > 0 && trimmed[trimmed.length - 1]?.kind === 'open') {
    trimmed.pop();
  }
  return trimmed;
}
