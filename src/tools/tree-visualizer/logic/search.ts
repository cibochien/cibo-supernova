import type { SearchMode, SearchResult, SearchStep, TreeNode } from './types';

function compareTreeValues(target: string, nodeValue: string): number {
  const numTarget = Number(target);
  const numNode = Number(nodeValue);
  if (!Number.isNaN(numTarget) && !Number.isNaN(numNode) && target !== '' && nodeValue !== '') {
    if (numTarget < numNode) {
      return -1;
    }
    if (numTarget > numNode) {
      return 1;
    }
    return 0;
  }
  return target.localeCompare(nodeValue);
}

/**
 * 計算二元樹搜尋步驟（支援 BFS 層序、DFS 前序、BST 二元搜尋樹比對）。
 * 全採迭代實作，避免極端斜樹遞迴爆棧。
 * 時間複雜度：BFS/DFS 為 O(N)，BST 為 O(h)
 * 空間複雜度：BFS/DFS 為 O(N)，BST 為 O(h)
 */
export function computeSearchSteps(
  root: TreeNode | null,
  rawTarget: string,
  mode: SearchMode,
): SearchResult {
  const target = rawTarget.trim();
  if (!root || target.length === 0) {
    return {
      target,
      mode,
      found: false,
      foundNodeId: null,
      steps: [],
    };
  }

  const steps: SearchStep[] = [];
  let foundNodeId: string | null = null;

  if (mode === 'bst') {
    let current: TreeNode | null = root;
    while (current !== null) {
      const cmp = compareTreeValues(target, current.value);
      const matched = cmp === 0;
      const note = matched
        ? `命中目標「${target}」！`
        : cmp < 0
          ? `目標 ${target} < ${current.value}，往左子樹找`
          : `目標 ${target} > ${current.value}，往右子樹找`;

      steps.push({
        nodeId: current.id,
        value: current.value,
        stepIndex: steps.length,
        matched,
        note,
      });

      if (matched) {
        foundNodeId = current.id;
        break;
      }
      current = cmp < 0 ? current.left : current.right;
    }
  } else if (mode === 'dfs') {
    const stack: TreeNode[] = [root];
    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) {
        continue;
      }
      const matched = current.value === target;
      steps.push({
        nodeId: current.id,
        value: current.value,
        stepIndex: steps.length,
        matched,
        note: matched ? `命中目標「${target}」！` : `檢查「${current.value}」≠ ${target}`,
      });
      if (matched) {
        foundNodeId = current.id;
        break;
      }
      if (current.right) {
        stack.push(current.right);
      }
      if (current.left) {
        stack.push(current.left);
      }
    }
  } else {
    // bfs: 使用 head 指標維持 O(N)
    const queue: TreeNode[] = [root];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      if (!current) {
        continue;
      }
      const matched = current.value === target;
      steps.push({
        nodeId: current.id,
        value: current.value,
        stepIndex: steps.length,
        matched,
        note: matched ? `命中目標「${target}」！` : `檢查「${current.value}」≠ ${target}`,
      });
      if (matched) {
        foundNodeId = current.id;
        break;
      }
      if (current.left) {
        queue.push(current.left);
      }
      if (current.right) {
        queue.push(current.right);
      }
    }
  }

  return {
    target,
    mode,
    found: foundNodeId !== null,
    foundNodeId,
    steps,
  };
}
