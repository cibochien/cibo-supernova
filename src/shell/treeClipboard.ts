export interface SharedGeneralTreeNode {
  readonly id: string;
  readonly label: string;
  readonly parentId: string | null;
}

export type TreeImportTargetTool = 'tree-visualizer' | 'free-tree';

export interface PendingTreeImport {
  readonly targetTool: TreeImportTargetTool;
  readonly nodes: readonly SharedGeneralTreeNode[];
  readonly sourceLabelZh: string;
  readonly sourceLabelEn: string;
}

export const TREE_IMPORT_READY_EVENT = 'cbs:tree-import-ready';

let sharedGeneralTreeClipboard: readonly SharedGeneralTreeNode[] | null = null;
let pendingTreeImport: PendingTreeImport | null = null;

export function setGeneralTreeClipboard(nodes: readonly SharedGeneralTreeNode[]): void {
  sharedGeneralTreeClipboard = nodes.map((n) => ({
    id: n.id,
    label: n.label,
    parentId: n.parentId,
  }));
}

export function getGeneralTreeClipboard(): readonly SharedGeneralTreeNode[] | null {
  return sharedGeneralTreeClipboard;
}

export function queuePendingTreeImport(payload: PendingTreeImport): void {
  const clonedNodes = payload.nodes.map((n) => ({
    id: n.id,
    label: n.label,
    parentId: n.parentId,
  }));
  sharedGeneralTreeClipboard = clonedNodes;
  pendingTreeImport = {
    targetTool: payload.targetTool,
    nodes: clonedNodes,
    sourceLabelZh: payload.sourceLabelZh,
    sourceLabelEn: payload.sourceLabelEn,
  };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(TREE_IMPORT_READY_EVENT, {
        detail: { targetTool: payload.targetTool },
      }),
    );
  }
}

export function peekPendingTreeImport(targetTool: TreeImportTargetTool): PendingTreeImport | null {
  if (!pendingTreeImport || pendingTreeImport.targetTool !== targetTool) {
    return null;
  }
  return pendingTreeImport;
}

export function consumePendingTreeImport(
  targetTool: TreeImportTargetTool,
): PendingTreeImport | null {
  if (!pendingTreeImport || pendingTreeImport.targetTool !== targetTool) {
    return null;
  }
  const current = pendingTreeImport;
  pendingTreeImport = null;
  return current;
}

/**
 * 將一般樹節點清單（迭代式 BFS，零遞迴）轉為 LCRS 輸入文字格式（`Parent: Child1, Child2`）。
 * 若剪貼簿包含多棵樹（森林），預設取第 1 棵樹並回報 `rootCount` 供 UI 提示使用者。
 */
export function serializeGeneralTreeToLcrsText(nodes: readonly SharedGeneralTreeNode[]): {
  readonly text: string;
  readonly rootCount: number;
} {
  if (nodes.length === 0) {
    return { text: '', rootCount: 0 };
  }
  const byId = new Map<string, SharedGeneralTreeNode>();
  const childrenByParent = new Map<string, SharedGeneralTreeNode[]>();
  const roots: SharedGeneralTreeNode[] = [];

  for (const node of nodes) {
    byId.set(node.id, node);
  }
  for (const node of nodes) {
    if (!node.parentId || !byId.has(node.parentId)) {
      roots.push(node);
    } else {
      const list = childrenByParent.get(node.parentId) ?? [];
      list.push(node);
      childrenByParent.set(node.parentId, list);
    }
  }

  const primaryRoot = roots[0];
  if (!primaryRoot) {
    return { text: '', rootCount: 0 };
  }

  const lines: string[] = [];
  const queue: SharedGeneralTreeNode[] = [primaryRoot];
  const visited = new Set<string>([primaryRoot.id]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const kids = (childrenByParent.get(current.id) ?? []).filter((k) => !visited.has(k.id));
    if (kids.length > 0) {
      lines.push(`${current.label}: ${kids.map((k) => k.label).join(', ')}`);
      for (const kid of kids) {
        visited.add(kid.id);
        queue.push(kid);
      }
    } else if (lines.length === 0) {
      lines.push(`${current.label}:`);
    }
  }

  return { text: lines.join('\n'), rootCount: roots.length };
}
