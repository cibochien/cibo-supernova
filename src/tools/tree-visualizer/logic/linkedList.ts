import { computeTraversalSteps } from './traversal';
import type {
  BinaryPointerNode,
  FlattenedListNode,
  MutationTone,
  TraversalOrder,
  TreeNode,
} from './types';

export interface LinkedListAnimationFrame {
  readonly stepIndex: number;
  readonly values: readonly string[];
  readonly activeIndex: number | null;
  readonly matchedIndex: number | null;
  readonly incomingValue: string | null;
  readonly note: string;
  readonly tone: MutationTone;
}

export interface LinkedListMutationResult {
  readonly operation: 'insert' | 'delete';
  readonly targetValue: string;
  readonly changed: boolean;
  readonly finalValues: readonly string[];
  readonly frames: readonly LinkedListAnimationFrame[];
}

function formatHexAddress(index: number): string {
  return `0x${(index + 1).toString(16).toUpperCase().padStart(2, '0')}`;
}

function assignAddresses(root: TreeNode | null): {
  readonly orderedNodes: readonly TreeNode[];
  readonly addressMap: ReadonlyMap<string, string>;
} {
  if (!root) {
    return { orderedNodes: [], addressMap: new Map() };
  }

  const orderedNodes: TreeNode[] = [];
  const addressMap = new Map<string, string>();
  const queue: TreeNode[] = [root];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (!current) {
      continue;
    }
    addressMap.set(current.id, formatHexAddress(orderedNodes.length));
    orderedNodes.push(current);
    if (current.left) {
      queue.push(current.left);
    }
    if (current.right) {
      queue.push(current.right);
    }
  }

  return { orderedNodes, addressMap };
}

/**
 * 將二元樹轉為記憶體指標節點清單（[left | value | right] 結構）。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function buildBinaryTreePointerNodes(
  root: TreeNode | null,
): readonly BinaryPointerNode[] {
  const { orderedNodes, addressMap } = assignAddresses(root);

  return orderedNodes.map((node, index) => ({
    nodeId: node.id,
    address: addressMap.get(node.id) ?? formatHexAddress(index),
    value: node.value,
    isRoot: index === 0,
    leftAddress: node.left ? (addressMap.get(node.left.id) ?? null) : null,
    leftValue: node.left ? node.left.value : null,
    rightAddress: node.right ? (addressMap.get(node.right.id) ?? null) : null,
    rightValue: node.right ? node.right.value : null,
  }));
}

/**
 * 依指定走訪順序將二元樹拉平為單向鏈結串列（val -> next -> null）。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function flattenTreeToLinkedList(
  root: TreeNode | null,
  order: TraversalOrder,
): readonly FlattenedListNode[] {
  if (!root) {
    return [];
  }

  const { addressMap } = assignAddresses(root);
  const steps = computeTraversalSteps(root, order);

  return steps.map((step, index) => {
    const nextStep = steps[index + 1];
    return {
      nodeId: step.nodeId,
      address: addressMap.get(step.nodeId) ?? formatHexAddress(index),
      value: step.value,
      index,
      nextAddress: nextStep ? (addressMap.get(nextStep.nodeId) ?? null) : null,
      nextValue: nextStep ? nextStep.value : null,
    };
  });
}

/**
 * 產生單向鏈結串列「插入節點並重連 next 指標」的逐幀動畫。
 * 時間複雜度：O(N)
 */
export function computeLinkedListInsertAnimation(
  currentValues: readonly string[],
  rawValue: string,
  rawPosition?: number,
): LinkedListMutationResult {
  const targetValue = rawValue.trim();
  if (!targetValue) {
    return {
      operation: 'insert',
      targetValue,
      changed: false,
      finalValues: [...currentValues],
      frames: [],
    };
  }

  const pos =
    rawPosition === undefined || Number.isNaN(rawPosition)
      ? currentValues.length
      : Math.max(0, Math.min(currentValues.length, Math.floor(rawPosition)));

  const frames: LinkedListAnimationFrame[] = [];

  for (let i = 0; i < pos; i += 1) {
    frames.push({
      stepIndex: frames.length,
      values: [...currentValues],
      activeIndex: i,
      matchedIndex: null,
      incomingValue: targetValue,
      note: `從 HEAD 往後走訪：目前在索引 [${i}]（值 ${currentValues[i] ?? ''}），尋找插入點 [${pos}]`,
      tone: 'step',
    });
  }

  const nextValues = [
    ...currentValues.slice(0, pos),
    targetValue,
    ...currentValues.slice(pos),
  ];

  frames.push({
    stepIndex: frames.length,
    values: nextValues,
    activeIndex: pos,
    matchedIndex: pos,
    incomingValue: null,
    note:
      pos === 0
        ? `將新節點「${targetValue}」插入最前端，更新 HEAD 指標！`
        : `在索引 [${pos}] 插入「${targetValue}」，重連前驅與 next 指標！`,
    tone: 'found',
  });

  return {
    operation: 'insert',
    targetValue,
    changed: true,
    finalValues: nextValues,
    frames,
  };
}

/**
 * 產生單向鏈結串列「尋找並刪除節點、重連 next 指標」的逐幀動畫。
 * 時間複雜度：O(N)
 */
export function computeLinkedListDeleteAnimation(
  currentValues: readonly string[],
  rawValue: string,
): LinkedListMutationResult {
  const targetValue = rawValue.trim();
  if (!targetValue || currentValues.length === 0) {
    return {
      operation: 'delete',
      targetValue,
      changed: false,
      finalValues: [...currentValues],
      frames: [],
    };
  }

  const frames: LinkedListAnimationFrame[] = [];
  let foundIdx = -1;

  for (let i = 0; i < currentValues.length; i += 1) {
    const val = currentValues[i] ?? '';
    const isMatch = val === targetValue;
    frames.push({
      stepIndex: frames.length,
      values: [...currentValues],
      activeIndex: i,
      matchedIndex: isMatch ? i : null,
      incomingValue: null,
      note: isMatch
        ? `在索引 [${i}] 找到目標「${val}」，準備斷開並重連 next 指標！`
        : `檢查索引 [${i}]（值 ${val}）≠ ${targetValue}，沿 next 往後找`,
      tone: isMatch ? 'found' : 'step',
    });
    if (isMatch) {
      foundIdx = i;
      break;
    }
  }

  if (foundIdx === -1) {
    frames.push({
      stepIndex: frames.length,
      values: [...currentValues],
      activeIndex: null,
      matchedIndex: null,
      incomingValue: null,
      note: `走訪至 NULL，找不到節點「${targetValue}」。`,
      tone: 'not-found',
    });
    return {
      operation: 'delete',
      targetValue,
      changed: false,
      finalValues: [...currentValues],
      frames,
    };
  }

  const nextValues = [
    ...currentValues.slice(0, foundIdx),
    ...currentValues.slice(foundIdx + 1),
  ];

  frames.push({
    stepIndex: frames.length,
    values: nextValues,
    activeIndex: foundIdx < nextValues.length ? foundIdx : null,
    matchedIndex: null,
    incomingValue: null,
    note:
      foundIdx === 0
        ? `已移除原 HEAD「${targetValue}」，HEAD 指標移至下一個節點！`
        : `已移除「${targetValue}」，前一個節點的 next 直接接上下一個節點！`,
    tone: 'delete',
  });

  return {
    operation: 'delete',
    targetValue,
    changed: true,
    finalValues: nextValues,
    frames,
  };
}
