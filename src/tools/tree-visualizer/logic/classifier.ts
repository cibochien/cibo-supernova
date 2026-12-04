import type { TreeClassificationResult, TreeNode, TreePropertyReport } from './types';

/**
 * 自動辨別二元樹型態（完整、完滿、滿、平衡、左斜、右斜），並回傳白話判斷依據。
 * 全採迭代實作，避免極端斜樹遞迴爆棧。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function classifyBinaryTree(root: TreeNode | null): TreeClassificationResult {
  if (!root) {
    const properties: TreePropertyReport[] = [
      {
        key: 'complete',
        label: '完整二元樹 (Complete)',
        matched: true,
        reason: '空樹依定義為完整二元樹。',
      },
      {
        key: 'full',
        label: '完滿二元樹 (Full)',
        matched: true,
        reason: '空樹沒有違反「子節點數為 0 或 2」的節點。',
      },
      {
        key: 'perfect',
        label: '滿二元樹 (Perfect)',
        matched: true,
        reason: '空樹高度為 0，沒有任何缺口。',
      },
      {
        key: 'balanced',
        label: '平衡二元樹 (Balanced)',
        matched: true,
        reason: '空樹左右子樹高度差為 0。',
      },
      {
        key: 'leftSkewed',
        label: '左斜樹 (Left-Skewed)',
        matched: false,
        reason: '空樹不含節點，不歸類為左斜樹。',
      },
      {
        key: 'rightSkewed',
        label: '右斜樹 (Right-Skewed)',
        matched: false,
        reason: '空樹不含節點，不歸類為右斜樹。',
      },
    ];
    return { nodeCount: 0, height: 0, properties };
  }

  // Pass 1: 層序遍歷 (BFS) 同時計算節點數、高度、完整、完滿、葉節點深度、斜樹
  const queue: Array<{ node: TreeNode; depth: number }> = [{ node: root, depth: 1 }];
  let head = 0;

  let nodeCount = 0;
  let maxDepth = 0;
  let minLeafDepth = Number.POSITIVE_INFINITY;
  let maxLeafDepth = 0;

  let seenNullChild = false;
  let isComplete = true;
  let completeFailReason = '';

  let isFull = true;
  let fullFailReason = '';

  let hasAnyRightChild = false;
  let hasAnyLeftChild = false;

  while (head < queue.length) {
    const item = queue[head];
    head += 1;
    if (!item) {
      continue;
    }

    const { node, depth } = item;
    nodeCount += 1;
    if (depth > maxDepth) {
      maxDepth = depth;
    }

    const hasLeft = node.left !== null;
    const hasRight = node.right !== null;

    if (hasLeft) {
      hasAnyLeftChild = true;
    }
    if (hasRight) {
      hasAnyRightChild = true;
    }

    if (!hasLeft && !hasRight) {
      if (depth < minLeafDepth) {
        minLeafDepth = depth;
      }
      if (depth > maxLeafDepth) {
        maxLeafDepth = depth;
      }
    }

    if (hasLeft !== hasRight && isFull) {
      isFull = false;
      fullFailReason = `節點「${node.value}」只有 ${hasLeft ? '左' : '右'}子節點（完滿樹要求每個節點有 0 或 2 個子節點）。`;
    }

    if (node.left) {
      if (seenNullChild && isComplete) {
        isComplete = false;
        completeFailReason = `層序走訪在出現空位後，仍遇到節點「${node.left.value}」，未靠左緊密填滿。`;
      }
      queue.push({ node: node.left, depth: depth + 1 });
    } else {
      seenNullChild = true;
    }

    if (node.right) {
      if (seenNullChild && isComplete) {
        isComplete = false;
        completeFailReason = `層序走訪在出現空位後，仍遇到節點「${node.right.value}」，未靠左緊密填滿。`;
      }
      queue.push({ node: node.right, depth: depth + 1 });
    } else {
      seenNullChild = true;
    }
  }

  // Pass 2: 迭代後序遍歷計算每個子樹高度與平衡性（O(N)）
  const heightMap = new Map<string, number>();
  const postStack: Array<{ node: TreeNode; expanded: boolean }> = [
    { node: root, expanded: false },
  ];
  let isBalanced = true;
  let balancedFailReason = '';

  while (postStack.length > 0) {
    const entry = postStack.pop();
    if (!entry) {
      continue;
    }
    if (entry.expanded) {
      const leftH = entry.node.left ? (heightMap.get(entry.node.left.id) ?? 0) : 0;
      const rightH = entry.node.right ? (heightMap.get(entry.node.right.id) ?? 0) : 0;
      heightMap.set(entry.node.id, Math.max(leftH, rightH) + 1);
      if (Math.abs(leftH - rightH) > 1 && isBalanced) {
        isBalanced = false;
        balancedFailReason = `節點「${entry.node.value}」左右子樹高度分別為 ${leftH} 與 ${rightH}，差距超過 1。`;
      }
    } else {
      postStack.push({ node: entry.node, expanded: true });
      if (entry.node.right) {
        postStack.push({ node: entry.node.right, expanded: false });
      }
      if (entry.node.left) {
        postStack.push({ node: entry.node.left, expanded: false });
      }
    }
  }

  const allLeavesSameDepth = minLeafDepth === maxLeafDepth && maxLeafDepth === maxDepth;
  const isPerfect = isFull && allLeavesSameDepth;
  const perfectReason = isPerfect
    ? `所有內部節點皆有 2 個子節點，且所有葉節點皆位於第 ${maxDepth} 層。`
    : !isFull
      ? '存在只有單一子節點的內部節點，無法填滿每一層。'
      : `葉節點分布在第 ${minLeafDepth} 層至第 ${maxLeafDepth} 層，未全部位於最底層。`;

  const isLeftSkewed = nodeCount >= 2 && !hasAnyRightChild;
  const leftSkewedReason =
    nodeCount < 2
      ? '單一節點沒有延伸方向，不歸類為斜樹。'
      : isLeftSkewed
        ? `共 ${nodeCount} 個節點全部往左延伸，沒有任何右子節點。`
        : '存在右子節點，非純左斜樹。';

  const isRightSkewed = nodeCount >= 2 && !hasAnyLeftChild;
  const rightSkewedReason =
    nodeCount < 2
      ? '單一節點沒有延伸方向，不歸類為斜樹。'
      : isRightSkewed
        ? `共 ${nodeCount} 個節點全部往右延伸，沒有任何左子節點。`
        : '存在左子節點，非純右斜樹。';

  const properties: TreePropertyReport[] = [
    {
      key: 'complete',
      label: '完整二元樹 (Complete)',
      matched: isComplete,
      reason: isComplete
        ? '除最底層外皆已填滿，且最底層節點皆由左至右緊密排列。'
        : completeFailReason,
    },
    {
      key: 'full',
      label: '完滿二元樹 (Full)',
      matched: isFull,
      reason: isFull
        ? '每個節點都剛好擁有 0 個或 2 個子節點。'
        : fullFailReason,
    },
    {
      key: 'perfect',
      label: '滿二元樹 (Perfect)',
      matched: isPerfect,
      reason: perfectReason,
    },
    {
      key: 'balanced',
      label: '平衡二元樹 (Balanced)',
      matched: isBalanced,
      reason: isBalanced
        ? '任意節點的左右子樹高度差皆不超過 1。'
        : balancedFailReason,
    },
    {
      key: 'leftSkewed',
      label: '左斜樹 (Left-Skewed)',
      matched: isLeftSkewed,
      reason: leftSkewedReason,
    },
    {
      key: 'rightSkewed',
      label: '右斜樹 (Right-Skewed)',
      matched: isRightSkewed,
      reason: rightSkewedReason,
    },
  ];

  return {
    nodeCount,
    height: maxDepth,
    properties,
  };
}
