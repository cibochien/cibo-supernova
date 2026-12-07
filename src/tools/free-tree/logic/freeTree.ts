export interface FreeTreeNode {
  readonly id: string;
  readonly label: string;
  readonly parentId: string | null;
  readonly x: number;
  readonly y: number;
}

export const INITIAL_FREE_TREE_NODES: readonly FreeTreeNode[] = [
  { id: 'ft-1', label: 'A', parentId: null, x: 360, y: 80 },
  { id: 'ft-2', label: 'B', parentId: 'ft-1', x: 200, y: 190 },
  { id: 'ft-3', label: 'C', parentId: 'ft-1', x: 360, y: 190 },
  { id: 'ft-4', label: 'D', parentId: 'ft-1', x: 520, y: 190 },
  { id: 'ft-5', label: 'E', parentId: 'ft-2', x: 140, y: 300 },
  { id: 'ft-6', label: 'F', parentId: 'ft-2', x: 260, y: 300 },
  { id: 'ft-7', label: 'G', parentId: 'ft-4', x: 520, y: 300 },
];

export function nextFreeTreeLabel(nodes: readonly FreeTreeNode[]): string {
  const existing = new Set(nodes.map((n) => n.label));
  for (let code = 65; code <= 90; code += 1) {
    const ch = String.fromCharCode(code);
    if (!existing.has(ch)) {
      return ch;
    }
  }
  let idx = 1;
  while (existing.has(`N${idx}`)) {
    idx += 1;
  }
  return `N${idx}`;
}

/**
 * 確定性新節點 ID（核心層不依賴系統時鐘）：取不與既有 ID 衝突的最小遞增序號。
 */
export function nextFreeTreeId(nodes: readonly FreeTreeNode[]): string {
  const used = new Set(nodes.map((n) => n.id));
  let seq = nodes.length + 1;
  while (used.has(`ft-${seq}`)) {
    seq += 1;
  }
  return `ft-${seq}`;
}

export function addFreeTreeChild(
  nodes: readonly FreeTreeNode[],
  parentId: string,
  explicitLabel?: string,
): readonly FreeTreeNode[] {
  const parent = nodes.find((n) => n.id === parentId);
  if (!parent) {
    return nodes;
  }
  const existingChildren = nodes.filter((n) => n.parentId === parentId);
  const label =
    explicitLabel && explicitLabel.trim().length > 0
      ? explicitLabel.trim()
      : nextFreeTreeLabel(nodes);

  const spreadIndex = existingChildren.length;
  const offsetX =
    spreadIndex === 0 ? 0 : (spreadIndex % 2 === 1 ? -1 : 1) * Math.ceil(spreadIndex / 2) * 95;
  const newNode: FreeTreeNode = {
    id: nextFreeTreeId(nodes),
    label,
    parentId,
    x: parent.x + offsetX,
    y: parent.y + 110,
  };
  return [...nodes, newNode];
}

export function deleteFreeTreeSubtree(
  nodes: readonly FreeTreeNode[],
  targetId: string,
): readonly FreeTreeNode[] {
  const childrenByParent = new Map<string, string[]>();
  for (const node of nodes) {
    if (node.parentId) {
      const list = childrenByParent.get(node.parentId) ?? [];
      list.push(node.id);
      childrenByParent.set(node.parentId, list);
    }
  }

  const toRemove = new Set<string>();
  const stack: string[] = [targetId];
  while (stack.length > 0) {
    const id = stack.pop();
    if (!id || toRemove.has(id)) {
      continue;
    }
    toRemove.add(id);
    const children = childrenByParent.get(id);
    if (children) {
      for (const childId of children) {
        stack.push(childId);
      }
    }
  }

  return nodes.filter((n) => !toRemove.has(n.id));
}

export function getFreeTreeRootPath(
  nodes: readonly FreeTreeNode[],
  targetId: string | null,
): ReadonlySet<string> {
  const path = new Set<string>();
  if (!targetId) {
    return path;
  }
  const byId = new Map<string, FreeTreeNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }
  let current: string | null = targetId;
  while (current) {
    if (path.has(current)) {
      break;
    }
    const node = byId.get(current);
    if (!node) {
      break;
    }
    path.add(current);
    current = node.parentId;
  }
  return path;
}

/**
 * 迭代式自動整理一般樹排版：依 BFS 層級分配 Y、依子樹寬度分配 X，杜絕遞迴爆棧。
 */
export function autoLayoutFreeTree(nodes: readonly FreeTreeNode[]): readonly FreeTreeNode[] {
  if (nodes.length === 0) {
    return [];
  }
  const childrenMap = new Map<string, string[]>();
  const roots: string[] = [];
  const byId = new Map<string, FreeTreeNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }
  for (const node of nodes) {
    if (!node.parentId || !byId.has(node.parentId)) {
      roots.push(node.id);
    } else {
      const list = childrenMap.get(node.parentId) ?? [];
      list.push(node.id);
      childrenMap.set(node.parentId, list);
    }
  }

  const depthMap = new Map<string, number>();
  const order: string[] = [];
  const stack: Array<{ id: string; depth: number }> = [];
  for (let i = roots.length - 1; i >= 0; i -= 1) {
    const r = roots[i];
    if (r) {
      stack.push({ id: r, depth: 0 });
    }
  }
  while (stack.length > 0) {
    const frame = stack.pop();
    if (!frame || depthMap.has(frame.id)) {
      continue;
    }
    depthMap.set(frame.id, frame.depth);
    order.push(frame.id);
    const children = childrenMap.get(frame.id) ?? [];
    for (let i = children.length - 1; i >= 0; i -= 1) {
      const childId = children[i];
      if (childId) {
        stack.push({ id: childId, depth: frame.depth + 1 });
      }
    }
  }

  // 自底向上計算每個節點的水平中心（葉節點依序排開，不同棵樹之間自動拉開間距）
  const xMap = new Map<string, number>();
  let nextLeafX = 120;
  const GAP_X = 104;
  const TREE_GAP_X = 72;
  const GAP_Y = 110;

  // 記錄每個節點所屬的根節點，以便在跨樹時額外加寬間距
  const rootOf = new Map<string, string>();
  for (const r of roots) {
    const q: string[] = [r];
    while (q.length > 0) {
      const cur = q.pop();
      if (!cur || rootOf.has(cur)) continue;
      rootOf.set(cur, r);
      const kids = childrenMap.get(cur) ?? [];
      for (const k of kids) {
        q.push(k);
      }
    }
  }

  let prevLeafRoot: string | null = null;
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const id = order[i];
    if (!id) {
      continue;
    }
    const children = (childrenMap.get(id) ?? []).filter((cid) => xMap.has(cid));
    if (children.length === 0) {
      const curRoot = rootOf.get(id) ?? null;
      if (prevLeafRoot !== null && curRoot !== prevLeafRoot) {
        nextLeafX += TREE_GAP_X;
      }
      xMap.set(id, nextLeafX);
      nextLeafX += GAP_X;
      prevLeafRoot = curRoot;
    } else {
      const firstX = xMap.get(children[0]!) ?? nextLeafX;
      const lastX = xMap.get(children[children.length - 1]!) ?? nextLeafX;
      xMap.set(id, (firstX + lastX) / 2);
    }
  }

  return nodes.map((node) => ({
    ...node,
    x: xMap.get(node.id) ?? node.x,
    y: 80 + (depthMap.get(node.id) ?? 0) * GAP_Y,
  }));
}

/**
 * 將 childId 接到 parentId 底下（自動防止自己接自己或形成環）。
 */
export function connectFreeTreeParent(
  nodes: readonly FreeTreeNode[],
  parentId: string,
  childId: string,
): { readonly changed: boolean; readonly nodes: readonly FreeTreeNode[] } {
  if (parentId === childId) {
    return { changed: false, nodes };
  }
  const byId = new Map<string, FreeTreeNode>();
  for (const n of nodes) {
    byId.set(n.id, n);
  }
  if (!byId.has(parentId) || !byId.has(childId)) {
    return { changed: false, nodes };
  }
  // 檢查 childId 是否已是 parentId 的祖先（避免成環）
  let cursor: string | null = parentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === childId) {
      return { changed: false, nodes };
    }
    if (visited.has(cursor)) {
      break;
    }
    visited.add(cursor);
    cursor = byId.get(cursor)?.parentId ?? null;
  }
  return {
    changed: true,
    nodes: nodes.map((n) => (n.id === childId ? { ...n, parentId } : n)),
  };
}
