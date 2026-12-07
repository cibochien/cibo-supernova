import { compareTreeValues } from './compare';
import type { LevelOrderToken, TreeNode } from './types';

export type TreeConstraintMode = 'free' | 'bst' | 'max-heap' | 'min-heap';

export interface ConstraintCheckResult {
  readonly ok: boolean;
  readonly errorZh: string | null;
  readonly errorEn: string | null;
}

function cloneTreeIterative(root: TreeNode | null): TreeNode | null {
  if (!root) {
    return null;
  }
  const clonedRoot: TreeNode = {
    id: root.id,
    value: root.value,
    left: null,
    right: null,
  };
  const stack: Array<{ src: TreeNode; dst: TreeNode }> = [{ src: root, dst: clonedRoot }];
  while (stack.length > 0) {
    const pair = stack.pop();
    if (!pair) {
      break;
    }
    if (pair.src.left) {
      pair.dst.left = {
        id: pair.src.left.id,
        value: pair.src.left.value,
        left: null,
        right: null,
      };
      stack.push({ src: pair.src.left, dst: pair.dst.left });
    }
    if (pair.src.right) {
      pair.dst.right = {
        id: pair.src.right.id,
        value: pair.src.right.value,
        left: null,
        right: null,
      };
      stack.push({ src: pair.src.right, dst: pair.dst.right });
    }
  }
  return clonedRoot;
}

export function serializeTreeToLevelOrder(root: TreeNode | null): readonly LevelOrderToken[] {
  if (!root) {
    return [];
  }
  const tokens: LevelOrderToken[] = [];
  const queue: Array<TreeNode | null> = [root];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head] ?? null;
    head += 1;
    if (!current) {
      tokens.push(null);
      continue;
    }
    tokens.push(current.value);
    queue.push(current.left);
    queue.push(current.right);
  }

  while (tokens.length > 0 && tokens[tokens.length - 1] === null) {
    tokens.pop();
  }
  return tokens;
}

export function validateTreeConstraint(
  root: TreeNode | null,
  mode: TreeConstraintMode,
): ConstraintCheckResult {
  if (!root || mode === 'free') {
    return { ok: true, errorZh: null, errorEn: null };
  }

  if (mode === 'bst') {
    const stack: Array<{
      node: TreeNode;
      min: string | null;
      max: string | null;
    }> = [{ node: root, min: null, max: null }];

    while (stack.length > 0) {
      const frame = stack.pop();
      if (!frame) {
        break;
      }
      const { node, min, max } = frame;
      if (min !== null && compareTreeValues(node.value, min) <= 0) {
        return {
          ok: false,
          errorZh: `違反 BST 順序：節點「${node.value}」必須嚴格大於「${min}」。`,
          errorEn: `BST violation: node "${node.value}" must be strictly greater than "${min}".`,
        };
      }
      if (max !== null && compareTreeValues(node.value, max) >= 0) {
        return {
          ok: false,
          errorZh: `違反 BST 順序：節點「${node.value}」必須嚴格小於「${max}」。`,
          errorEn: `BST violation: node "${node.value}" must be strictly less than "${max}".`,
        };
      }
      if (node.right) {
        stack.push({ node: node.right, min: node.value, max });
      }
      if (node.left) {
        stack.push({ node: node.left, min, max: node.value });
      }
    }
    return { ok: true, errorZh: null, errorEn: null };
  }

  // max-heap 或 min-heap：驗證完全二元樹形狀與父子堆積順序
  const isMax = mode === 'max-heap';
  const queue: Array<TreeNode | null> = [root];
  let head = 0;
  let seenNull = false;

  while (head < queue.length) {
    const node = queue[head] ?? null;
    head += 1;
    if (!node) {
      seenNull = true;
      continue;
    }
    if (seenNull) {
      return {
        ok: false,
        errorZh: `違反${isMax ? '最大' : '最小'}堆積形狀：堆積必須為完全二元樹（節點須由左至右連續填滿）。`,
        errorEn: `${isMax ? 'Max' : 'Min'}-Heap shape violation: heap must remain a complete binary tree.`,
      };
    }

    if (node.left) {
      const cmp = compareTreeValues(node.value, node.left.value);
      if (isMax && cmp < 0) {
        return {
          ok: false,
          errorZh: `違反最大堆積順序：父節點「${node.value}」不可小於左子節點「${node.left.value}」。`,
          errorEn: `Max-Heap violation: parent "${node.value}" cannot be less than left child "${node.left.value}".`,
        };
      }
      if (!isMax && cmp > 0) {
        return {
          ok: false,
          errorZh: `違反最小堆積順序：父節點「${node.value}」不可大於左子節點「${node.left.value}」。`,
          errorEn: `Min-Heap violation: parent "${node.value}" cannot be greater than left child "${node.left.value}".`,
        };
      }
    }

    if (node.right) {
      const cmp = compareTreeValues(node.value, node.right.value);
      if (isMax && cmp < 0) {
        return {
          ok: false,
          errorZh: `違反最大堆積順序：父節點「${node.value}」不可小於右子節點「${node.right.value}」。`,
          errorEn: `Max-Heap violation: parent "${node.value}" cannot be less than right child "${node.right.value}".`,
        };
      }
      if (!isMax && cmp > 0) {
        return {
          ok: false,
          errorZh: `違反最小堆積順序：父節點「${node.value}」不可大於右子節點「${node.right.value}」。`,
          errorEn: `Min-Heap violation: parent "${node.value}" cannot be greater than right child "${node.right.value}".`,
        };
      }
    }

    queue.push(node.left);
    queue.push(node.right);
  }

  return { ok: true, errorZh: null, errorEn: null };
}

function collectExistingValues(root: TreeNode | null): ReadonlySet<string> {
  const values = new Set<string>();
  if (!root) {
    return values;
  }
  const stack: TreeNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) {
      break;
    }
    values.add(node.value);
    if (node.left) {
      stack.push(node.left);
    }
    if (node.right) {
      stack.push(node.right);
    }
  }
  return values;
}

export function suggestChildValue(
  parentValue: string,
  side: 'left' | 'right',
  existing: ReadonlySet<string>,
): string {
  const trimmed = parentValue.trim();
  const parsed = Number(trimmed);
  if (trimmed.length > 0 && Number.isFinite(parsed) && Number.isInteger(parsed)) {
    const step = side === 'left' ? -1 : 1;
    let candidate = parsed + step;
    while (existing.has(String(candidate))) {
      candidate += step;
    }
    return String(candidate);
  }
  let idx = existing.size + 1;
  while (existing.has(`N${idx}`)) {
    idx += 1;
  }
  return `N${idx}`;
}

export interface DirectAddChildResult {
  readonly changed: boolean;
  readonly tokens: readonly LevelOrderToken[];
  readonly addedValue: string | null;
  readonly errorZh: string | null;
  readonly errorEn: string | null;
}

export function addChildToNode(
  root: TreeNode | null,
  targetNodeId: string,
  side: 'left' | 'right',
  explicitValue?: string,
  constraint: TreeConstraintMode = 'free',
): DirectAddChildResult {
  const cloned = cloneTreeIterative(root);
  if (!cloned) {
    return { changed: false, tokens: [], addedValue: null, errorZh: null, errorEn: null };
  }

  const existing = collectExistingValues(cloned);
  const stack: TreeNode[] = [cloned];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) {
      break;
    }
    if (node.id === targetNodeId) {
      if (side === 'left' && node.left !== null) {
        return {
          changed: false,
          tokens: serializeTreeToLevelOrder(cloned),
          addedValue: null,
          errorZh: null,
          errorEn: null,
        };
      }
      if (side === 'right' && node.right !== null) {
        return {
          changed: false,
          tokens: serializeTreeToLevelOrder(cloned),
          addedValue: null,
          errorZh: null,
          errorEn: null,
        };
      }
      const nextValue =
        explicitValue && explicitValue.trim().length > 0
          ? explicitValue.trim()
          : suggestChildValue(node.value, side, existing);
      const newChild: TreeNode = {
        id: `${node.id}-${side}`,
        value: nextValue,
        left: null,
        right: null,
      };
      if (side === 'left') {
        node.left = newChild;
      } else {
        node.right = newChild;
      }

      const check = validateTreeConstraint(cloned, constraint);
      if (!check.ok) {
        return {
          changed: false,
          tokens: serializeTreeToLevelOrder(root),
          addedValue: null,
          errorZh: check.errorZh,
          errorEn: check.errorEn,
        };
      }

      return {
        changed: true,
        tokens: serializeTreeToLevelOrder(cloned),
        addedValue: nextValue,
        errorZh: null,
        errorEn: null,
      };
    }
    if (node.left) {
      stack.push(node.left);
    }
    if (node.right) {
      stack.push(node.right);
    }
  }

  return {
    changed: false,
    tokens: serializeTreeToLevelOrder(cloned),
    addedValue: null,
    errorZh: null,
    errorEn: null,
  };
}

export interface DirectEditNodeResult {
  readonly changed: boolean;
  readonly tokens: readonly LevelOrderToken[];
  readonly updatedValue: string | null;
  readonly errorZh: string | null;
  readonly errorEn: string | null;
}

export function editNodeValue(
  root: TreeNode | null,
  targetNodeId: string,
  nextValue: string,
  constraint: TreeConstraintMode = 'free',
): DirectEditNodeResult {
  const trimmed = nextValue.trim();
  if (!trimmed) {
    return {
      changed: false,
      tokens: serializeTreeToLevelOrder(root),
      updatedValue: null,
      errorZh: '節點資料不可為空。',
      errorEn: 'Node value cannot be empty.',
    };
  }
  const cloned = cloneTreeIterative(root);
  if (!cloned) {
    return { changed: false, tokens: [], updatedValue: null, errorZh: null, errorEn: null };
  }

  const stack: TreeNode[] = [cloned];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) {
      break;
    }
    if (node.id === targetNodeId) {
      if (node.value === trimmed) {
        return {
          changed: false,
          tokens: serializeTreeToLevelOrder(root),
          updatedValue: trimmed,
          errorZh: null,
          errorEn: null,
        };
      }
      (node as { value: string }).value = trimmed;
      const check = validateTreeConstraint(cloned, constraint);
      if (!check.ok) {
        return {
          changed: false,
          tokens: serializeTreeToLevelOrder(root),
          updatedValue: null,
          errorZh: check.errorZh,
          errorEn: check.errorEn,
        };
      }
      return {
        changed: true,
        tokens: serializeTreeToLevelOrder(cloned),
        updatedValue: trimmed,
        errorZh: null,
        errorEn: null,
      };
    }
    if (node.left) {
      stack.push(node.left);
    }
    if (node.right) {
      stack.push(node.right);
    }
  }

  return {
    changed: false,
    tokens: serializeTreeToLevelOrder(root),
    updatedValue: null,
    errorZh: null,
    errorEn: null,
  };
}

export interface DirectDeleteNodeResult {
  readonly changed: boolean;
  readonly tokens: readonly LevelOrderToken[];
  readonly deletedValue: string | null;
}

export function deleteNodeSubtree(
  root: TreeNode | null,
  targetNodeId: string,
): DirectDeleteNodeResult {
  const cloned = cloneTreeIterative(root);
  if (!cloned) {
    return { changed: false, tokens: [], deletedValue: null };
  }
  if (cloned.id === targetNodeId) {
    return { changed: true, tokens: [], deletedValue: cloned.value };
  }

  const stack: TreeNode[] = [cloned];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) {
      break;
    }
    if (node.left && node.left.id === targetNodeId) {
      const deletedValue = node.left.value;
      node.left = null;
      return { changed: true, tokens: serializeTreeToLevelOrder(cloned), deletedValue };
    }
    if (node.right && node.right.id === targetNodeId) {
      const deletedValue = node.right.value;
      node.right = null;
      return { changed: true, tokens: serializeTreeToLevelOrder(cloned), deletedValue };
    }
    if (node.left) {
      stack.push(node.left);
    }
    if (node.right) {
      stack.push(node.right);
    }
  }

  return { changed: false, tokens: serializeTreeToLevelOrder(cloned), deletedValue: null };
}
