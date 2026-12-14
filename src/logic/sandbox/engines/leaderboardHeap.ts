import type { PlayerScore } from './leaderboardTree';

export interface HeapTopKResult {
  readonly topKResult: readonly PlayerScore[];
  readonly comparisons: number;
}

/**
 * 迭代式 Binary Min-Heap（容量 K）取 Top-K（O(N log K)）。
 * 堆頂維持「當前 Top-K 中最弱者（comparePlayerRank 最大者）」，
 * 新玩家優於堆頂即替換並下濾，最後依複合鍵排序輸出。
 */
export function computeTopKWithBinaryHeap(
  players: readonly PlayerScore[],
  topK: number,
  compareRank: (a: PlayerScore, b: PlayerScore) => number,
): HeapTopKResult {
  const k = Math.max(0, Math.floor(topK));
  if (k === 0 || players.length === 0) {
    return { topKResult: [], comparisons: 0 };
  }

  const heap: PlayerScore[] = [];
  let comparisons = 0;

  const isWorse = (a: PlayerScore, b: PlayerScore): boolean => {
    comparisons += 1;
    return compareRank(a, b) > 0;
  };

  const siftUp = (startIdx: number): void => {
    let idx = startIdx;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      const cur = heap[idx];
      const par = heap[parent];
      if (!cur || !par || !isWorse(cur, par)) break;
      heap[idx] = par;
      heap[parent] = cur;
      idx = parent;
    }
  };

  const siftDown = (startIdx: number): void => {
    let idx = startIdx;
    while (true) {
      const left = idx * 2 + 1;
      const right = left + 1;
      let worst = idx;
      const wNode = heap[worst];
      const lNode = heap[left];
      const rNode = heap[right];
      if (lNode && wNode && isWorse(lNode, wNode)) worst = left;
      const wNode2 = heap[worst];
      if (rNode && wNode2 && isWorse(rNode, wNode2)) worst = right;
      if (worst === idx) break;
      const cur = heap[idx];
      const target = heap[worst];
      if (!cur || !target) break;
      heap[idx] = target;
      heap[worst] = cur;
      idx = worst;
    }
  };

  for (const player of players) {
    if (heap.length < k) {
      heap.push(player);
      siftUp(heap.length - 1);
    } else {
      const top = heap[0];
      if (top && isWorse(top, player)) {
        heap[0] = player;
        siftDown(0);
      }
    }
  }

  heap.sort((a, b) => {
    comparisons += 1;
    return compareRank(a, b);
  });

  return { topKResult: heap, comparisons };
}
