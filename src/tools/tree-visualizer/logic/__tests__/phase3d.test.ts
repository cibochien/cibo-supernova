import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { generateRandomTreeTokens } from '../generator';
import { analyzeHeap, buildHeapTokens } from '../heap';
import { parseTreeText } from '../parser';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

describe('tree-visualizer Phase 3D: Max-Heap & Min-Heap', () => {
  it('空樹與單節點應安全回傳且同時符合最大與最小堆積', () => {
    const empty = analyzeHeap(null);
    expect(empty.isMaxHeap).toBe(true);
    expect(empty.isMinHeap).toBe(true);
    expect(empty.arrayItems).toEqual([]);

    const single = analyzeHeap(buildFromText('42'));
    expect(single.isMaxHeap).toBe(true);
    expect(single.isMinHeap).toBe(true);
    expect(single.arrayItems).toHaveLength(1);
  });

  it('應正確辨別合法 Max-Heap、合法 Min-Heap 與非完整樹', () => {
    const maxRes = analyzeHeap(buildFromText('50, 30, 40, 10, 20, 35'));
    expect(maxRes.isMaxHeap).toBe(true);
    expect(maxRes.isMinHeap).toBe(false);

    const minRes = analyzeHeap(buildFromText('5, 10, 8, 20, 15, 12'));
    expect(minRes.isMinHeap).toBe(true);
    expect(minRes.isMaxHeap).toBe(false);

    const incomplete = analyzeHeap(buildFromText('50, 30, 40, null, 20'));
    expect(incomplete.isComplete).toBe(false);
    expect(incomplete.isMaxHeap).toBe(false);
    expect(incomplete.isMinHeap).toBe(false);
  });

  it('一鍵堆積化應將任意樹（含負數與 200 節點斜樹）轉成合法 Max/Min-Heap', () => {
    const rawRoot = buildFromText('10, -5, 25, 3, -20, 12, 40');

    const maxTokens = buildHeapTokens(rawRoot, 'max');
    const maxRoot = buildBinaryTreeFromLevelOrder(maxTokens).root;
    expect(analyzeHeap(maxRoot).isMaxHeap).toBe(true);
    expect(maxTokens[0]).toBe('40');

    const minTokens = buildHeapTokens(rawRoot, 'min');
    const minRoot = buildBinaryTreeFromLevelOrder(minTokens).root;
    expect(analyzeHeap(minRoot).isMinHeap).toBe(true);
    expect(minTokens[0]).toBe('-20');

    const skewedTokens = generateRandomTreeTokens({ nodeCount: 200, shape: 'right-skewed', seed: 11 });
    const skewedRoot = buildBinaryTreeFromLevelOrder(skewedTokens).root;
    const heapedMax = buildBinaryTreeFromLevelOrder(buildHeapTokens(skewedRoot, 'max')).root;
    expect(analyzeHeap(heapedMax).isMaxHeap).toBe(true);
  });
});
