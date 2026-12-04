import type {
  HeapAnalysisResult,
  HeapArrayItem,
  HeapKind,
  LevelOrderToken,
  TreeMutationFrame,
  TreeMutationResult,
  TreeNode,
} from './types';

function isNumericString(value: string): boolean {
  const trimmed = value.trim();
  return trimmed !== '' && !Number.isNaN(Number(trimmed));
}

export function hasMixedNumericAndText(tokens: readonly LevelOrderToken[]): boolean {
  let hasNum = false;
  let hasText = false;
  for (const token of tokens) {
    if (token === null) {
      continue;
    }
    if (isNumericString(token)) {
      hasNum = true;
    } else {
      hasText = true;
    }
    if (hasNum && hasText) {
      return true;
    }
  }
  return false;
}

function compareValues(a: string, b: string): number {
  const numA = Number(a);
  const numB = Number(b);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && a.trim() !== '' && b.trim() !== '') {
    if (numA < numB) {
      return -1;
    }
    if (numA > numB) {
      return 1;
    }
    return 0;
  }
  return a.localeCompare(b);
}

/**
 * 自動判定目前二元樹是否符合最大堆積 (Max-Heap) 與最小堆積 (Min-Heap)，
 * 並產生對應的 0-based 層序陣列項目。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function analyzeHeap(root: TreeNode | null): HeapAnalysisResult {
  if (!root) {
    return {
      isComplete: true,
      isMaxHeap: true,
      isMinHeap: true,
      maxHeapReason: '空樹依定義符合最大堆積。',
      minHeapReason: '空樹依定義符合最小堆積。',
      arrayItems: [],
    };
  }

  const queue: TreeNode[] = [root];
  let head = 0;
  let seenNullChild = false;
  let isComplete = true;

  let maxHeapOrderOk = true;
  let maxHeapViolation = '';
  let minHeapOrderOk = true;
  let minHeapViolation = '';

  const orderedNodes: TreeNode[] = [];

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (!current) {
      continue;
    }
    orderedNodes.push(current);

    if (current.left) {
      if (seenNullChild) {
        isComplete = false;
      }
      if (maxHeapOrderOk && compareValues(current.value, current.left.value) < 0) {
        maxHeapOrderOk = false;
        maxHeapViolation = `父節點「${current.value}」小於左子節點「${current.left.value}」。`;
      }
      if (minHeapOrderOk && compareValues(current.value, current.left.value) > 0) {
        minHeapOrderOk = false;
        minHeapViolation = `父節點「${current.value}」大於左子節點「${current.left.value}」。`;
      }
      queue.push(current.left);
    } else {
      seenNullChild = true;
    }

    if (current.right) {
      if (seenNullChild) {
        isComplete = false;
      }
      if (maxHeapOrderOk && compareValues(current.value, current.right.value) < 0) {
        maxHeapOrderOk = false;
        maxHeapViolation = `父節點「${current.value}」小於右子節點「${current.right.value}」。`;
      }
      if (minHeapOrderOk && compareValues(current.value, current.right.value) > 0) {
        minHeapOrderOk = false;
        minHeapViolation = `父節點「${current.value}」大於右子節點「${current.right.value}」。`;
      }
      queue.push(current.right);
    } else {
      seenNullChild = true;
    }
  }

  const total = orderedNodes.length;
  const arrayItems: HeapArrayItem[] = orderedNodes.map((node, index) => {
    const leftIdx = 2 * index + 1;
    const rightIdx = 2 * index + 2;
    return {
      index,
      nodeId: node.id,
      value: node.value,
      parentIndex: index === 0 ? null : Math.floor((index - 1) / 2),
      leftChildIndex: leftIdx < total ? leftIdx : null,
      rightChildIndex: rightIdx < total ? rightIdx : null,
    };
  });

  const isMaxHeap = isComplete && maxHeapOrderOk;
  const isMinHeap = isComplete && minHeapOrderOk;

  const maxHeapReason = isMaxHeap
    ? '結構為完整二元樹，且每個父節點皆 ≥ 左右子節點。'
    : !isComplete
      ? '不是完整二元樹（堆積必須由左至右緊密填滿，不能有缺口）。'
      : maxHeapViolation;

  const minHeapReason = isMinHeap
    ? '結構為完整二元樹，且每個父節點皆 ≤ 左右子節點。'
    : !isComplete
      ? '不是完整二元樹（堆積必須由左至右緊密填滿，不能有缺口）。'
      : minHeapViolation;

  return {
    isComplete,
    isMaxHeap,
    isMinHeap,
    maxHeapReason,
    minHeapReason,
    arrayItems,
  };
}

/**
 * 收集目前二元樹所有節點值，並以 Floyd 由下往上建堆演算法轉成 Max-Heap 或 Min-Heap 層序陣列。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function buildHeapTokens(
  root: TreeNode | null,
  kind: HeapKind,
): readonly LevelOrderToken[] {
  if (!root) {
    return [];
  }

  // BFS 收集所有節點值（O(N)）
  const values: string[] = [];
  const queue: TreeNode[] = [root];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (!current) {
      continue;
    }
    values.push(current.value);
    if (current.left) {
      queue.push(current.left);
    }
    if (current.right) {
      queue.push(current.right);
    }
  }

  const n = values.length;
  const shouldSwap = (parentVal: string, childVal: string): boolean => {
    const cmp = compareValues(parentVal, childVal);
    return kind === 'max' ? cmp < 0 : cmp > 0;
  };

  // Floyd Build-Heap: 從最後一個非葉節點由下往上 Sift-Down（總複雜度 O(N)）
  for (let start = Math.floor(n / 2) - 1; start >= 0; start -= 1) {
    let idx = start;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let best = idx;

      const bestVal = values[best];
      const leftVal = values[left];
      if (left < n && bestVal !== undefined && leftVal !== undefined && shouldSwap(bestVal, leftVal)) {
        best = left;
      }

      const nextBestVal = values[best];
      const rightVal = values[right];
      if (right < n && nextBestVal !== undefined && rightVal !== undefined && shouldSwap(nextBestVal, rightVal)) {
        best = right;
      }

      if (best === idx) {
        break;
      }

      const tmp = values[idx];
      const swapVal = values[best];
      if (tmp !== undefined && swapVal !== undefined) {
        values[idx] = swapVal;
        values[best] = tmp;
      }
      idx = best;
    }
  }

  return values;
}

function collectLevelOrderValues(root: TreeNode | null): string[] {
  if (!root) {
    return [];
  }
  const values: string[] = [];
  const queue: TreeNode[] = [root];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (!current) {
      continue;
    }
    values.push(current.value);
    if (current.left) {
      queue.push(current.left);
    }
    if (current.right) {
      queue.push(current.right);
    }
  }
  return values;
}

/**
 * 產生「將目前二元樹逐步轉換為最大／最小堆積 (Floyd Build-Heap)」的逐幀動畫快照。
 */
export function computeBuildHeapAnimation(
  root: TreeNode | null,
  kind: HeapKind,
): TreeMutationResult {
  const values = collectLevelOrderValues(root);
  if (values.length === 0) {
    return {
      operation: 'insert',
      targetValue: '',
      changed: false,
      finalTokens: [],
      frames: [],
    };
  }

  const label = kind === 'max' ? '最大堆積' : '最小堆積';
  const frames: TreeMutationFrame[] = [
    {
      stepIndex: 0,
      tokens: [...values],
      activeNodeId: 'node-0',
      activeValue: values[0] ?? '',
      note: `開始由下往上建堆，轉換為${label}...`,
      tone: 'step',
    },
  ];

  const n = values.length;
  const shouldSwap = (parentVal: string, childVal: string): boolean => {
    const cmp = compareValues(parentVal, childVal);
    return kind === 'max' ? cmp < 0 : cmp > 0;
  };

  for (let start = Math.floor(n / 2) - 1; start >= 0; start -= 1) {
    let idx = start;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let best = idx;

      const bestVal = values[best];
      const leftVal = values[left];
      if (left < n && bestVal !== undefined && leftVal !== undefined && shouldSwap(bestVal, leftVal)) {
        best = left;
      }

      const nextBestVal = values[best];
      const rightVal = values[right];
      if (right < n && nextBestVal !== undefined && rightVal !== undefined && shouldSwap(nextBestVal, rightVal)) {
        best = right;
      }

      if (best === idx) {
        break;
      }

      const currVal = values[idx];
      const swapVal = values[best];
      if (currVal === undefined || swapVal === undefined) {
        break;
      }
      values[idx] = swapVal;
      values[best] = currVal;

      frames.push({
        stepIndex: frames.length,
        tokens: [...values],
        activeNodeId: `node-${idx}`,
        activeValue: swapVal,
        note: `建堆調整：「${swapVal}」上浮與「${currVal}」交換（[${best}] ↔ [${idx}]）`,
        tone: 'swap',
      });
      idx = best;
    }
  }

  frames.push({
    stepIndex: frames.length,
    tokens: [...values],
    activeNodeId: 'node-0',
    activeValue: values[0] ?? '',
    note: `已完成轉換！目前為合法${label}。`,
    tone: 'found',
  });

  return {
    operation: 'insert',
    targetValue: label,
    changed: true,
    finalTokens: [...values],
    frames,
  };
}

/**
 * 產生最大／最小堆積「插入並上浮 (Push + Sift-Up)」的逐幀動畫快照。
 * 若原本的樹尚未符合最大／最小堆積，會先逐步建堆再插入新節點上浮，確保最終 100% 合法。
 */
export function computeHeapPushAnimation(
  root: TreeNode | null,
  rawValue: string,
  kind: HeapKind,
): TreeMutationResult {
  const targetValue = rawValue.trim();
  const baseValues = collectLevelOrderValues(root);

  if (!targetValue) {
    return {
      operation: 'insert',
      targetValue,
      changed: false,
      finalTokens: baseValues,
      frames: [],
    };
  }

  const label = kind === 'max' ? '最大堆積' : '最小堆積';
  const values = [...baseValues];
  const frames: TreeMutationFrame[] = [];

  const shouldSwap = (parentVal: string, childVal: string): boolean => {
    const cmp = compareValues(parentVal, childVal);
    return kind === 'max' ? cmp < 0 : cmp > 0;
  };

  // 1. 若原樹尚未符合堆積性質，先逐幀調整成合法堆積
  const n0 = values.length;
  for (let start = Math.floor(n0 / 2) - 1; start >= 0; start -= 1) {
    let idx = start;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let best = idx;

      const bestVal = values[best];
      const leftVal = values[left];
      if (left < n0 && bestVal !== undefined && leftVal !== undefined && shouldSwap(bestVal, leftVal)) {
        best = left;
      }
      const nextBestVal = values[best];
      const rightVal = values[right];
      if (right < n0 && nextBestVal !== undefined && rightVal !== undefined && shouldSwap(nextBestVal, rightVal)) {
        best = right;
      }
      if (best === idx) {
        break;
      }
      const currVal = values[idx];
      const swapVal = values[best];
      if (currVal === undefined || swapVal === undefined) {
        break;
      }
      values[idx] = swapVal;
      values[best] = currVal;
      frames.push({
        stepIndex: frames.length,
        tokens: [...values],
        activeNodeId: `node-${idx}`,
        activeValue: swapVal,
        note: `先調整為${label}：「${swapVal}」與「${currVal}」交換`,
        tone: 'swap',
      });
      idx = best;
    }
  }

  // 2. 將新節點放到尾端並執行上浮 (Sift-Up)
  values.push(targetValue);
  let idx = values.length - 1;

  frames.push({
    stepIndex: frames.length,
    tokens: [...values],
    activeNodeId: `node-${idx}`,
    activeValue: targetValue,
    note: `將「${targetValue}」放入堆積尾端索引 [${idx}]，準備執行上浮 (Sift-Up)。`,
    tone: 'step',
  });

  while (idx > 0) {
    const parentIdx = Math.floor((idx - 1) / 2);
    const parentVal = values[parentIdx];
    const currVal = values[idx];
    if (parentVal === undefined || currVal === undefined) {
      break;
    }
    if (!shouldSwap(parentVal, currVal)) {
      frames.push({
        stepIndex: frames.length,
        tokens: [...values],
        activeNodeId: `node-${idx}`,
        activeValue: currVal,
        note: `「${currVal}」與父節點「${parentVal}」已符合${label}，上浮完成！`,
        tone: 'found',
      });
      break;
    }

    values[parentIdx] = currVal;
    values[idx] = parentVal;
    idx = parentIdx;
    frames.push({
      stepIndex: frames.length,
      tokens: [...values],
      activeNodeId: `node-${idx}`,
      activeValue: currVal,
      note: `上浮交換：「${currVal}」與父節點「${parentVal}」互換位置，移至 [${idx}]。`,
      tone: 'swap',
    });
  }

  if (idx === 0 && frames.length > 1) {
    frames.push({
      stepIndex: frames.length,
      tokens: [...values],
      activeNodeId: 'node-0',
      activeValue: targetValue,
      note: `「${targetValue}」已上浮至根節點 [0]，成為完整${label}！`,
      tone: 'found',
    });
  }

  return {
    operation: 'insert',
    targetValue,
    changed: true,
    finalTokens: [...values],
    frames,
  };
}

/**
 * 產生最大／最小堆積「刪除頂端並下沉 (Pop + Sift-Down)」的逐幀動畫快照。
 * 時間複雜度：O(N log N)（最多 O(log N) 步快照）
 */
export function computeHeapPopAnimation(
  root: TreeNode | null,
  kind: HeapKind,
): TreeMutationResult {
  const baseValues = collectLevelOrderValues(root);
  if (baseValues.length === 0) {
    return {
      operation: 'delete',
      targetValue: '',
      changed: false,
      finalTokens: [],
      frames: [],
    };
  }

  const removedVal = baseValues[0] ?? '';
  if (baseValues.length === 1) {
    return {
      operation: 'delete',
      targetValue: removedVal,
      changed: true,
      finalTokens: [],
      frames: [
        {
          stepIndex: 0,
          tokens: [],
          activeNodeId: null,
          activeValue: removedVal,
          note: `移除唯一根節點「${removedVal}」，堆積變為空樹。`,
          tone: 'delete',
        },
      ],
    };
  }

  const values = [...baseValues];
  const lastVal = values.pop();
  if (lastVal === undefined) {
    return {
      operation: 'delete',
      targetValue: removedVal,
      changed: false,
      finalTokens: baseValues,
      frames: [],
    };
  }
  values[0] = lastVal;

  const frames: TreeMutationFrame[] = [
    {
      stepIndex: 0,
      tokens: [...values],
      activeNodeId: 'node-0',
      activeValue: lastVal,
      note: `移除頂端「${removedVal}」，將尾端「${lastVal}」補到根節點 [0]，準備下沉 (Sift-Down)。`,
      tone: 'delete',
    },
  ];

  const shouldSwap = (parentVal: string, childVal: string): boolean => {
    const cmp = compareValues(parentVal, childVal);
    return kind === 'max' ? cmp < 0 : cmp > 0;
  };

  let idx = 0;
  const n = values.length;
  while (true) {
    const left = 2 * idx + 1;
    const right = 2 * idx + 2;
    let best = idx;

    const bestVal = values[best];
    const leftVal = values[left];
    if (left < n && bestVal !== undefined && leftVal !== undefined && shouldSwap(bestVal, leftVal)) {
      best = left;
    }

    const nextBestVal = values[best];
    const rightVal = values[right];
    if (right < n && nextBestVal !== undefined && rightVal !== undefined && shouldSwap(nextBestVal, rightVal)) {
      best = right;
    }

    if (best === idx) {
      frames.push({
        stepIndex: frames.length,
        tokens: [...values],
        activeNodeId: `node-${idx}`,
        activeValue: values[idx] ?? lastVal,
        note: `「${values[idx] ?? lastVal}」已到達正確位置，下沉完成！`,
        tone: 'found',
      });
      break;
    }

    const currVal = values[idx];
    const swapVal = values[best];
    if (currVal === undefined || swapVal === undefined) {
      break;
    }
    values[idx] = swapVal;
    values[best] = currVal;
    idx = best;

    frames.push({
      stepIndex: frames.length,
      tokens: [...values],
      activeNodeId: `node-${idx}`,
      activeValue: currVal,
      note: `下沉交換：「${currVal}」與子節點「${swapVal}」互換，移至 [${idx}]。`,
      tone: 'swap',
    });
  }

  return {
    operation: 'delete',
    targetValue: removedVal,
    changed: true,
    finalTokens: [...values],
    frames,
  };
}
