import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import {
  analyzeHeap,
  computeHeapPopAnimation,
  computeHeapPushAnimation,
  hasMixedNumericAndText,
} from '../heap';
import { parseTreeText } from '../parser';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

describe('tree-visualizer Phase 4C: Heap push/pop animations', () => {
  it('Max-Heap 插入超大值應上浮至根節點並維持合法最大堆積', () => {
    const root = buildFromText('50, 30, 40, 10, 20');
    const res = computeHeapPushAnimation(root, '99', 'max');
    expect(res.changed).toBe(true);
    expect(res.finalTokens[0]).toBe('99');
    expect(res.frames.length).toBeGreaterThanOrEqual(3);

    const afterRoot = buildBinaryTreeFromLevelOrder(res.finalTokens).root;
    expect(analyzeHeap(afterRoot).isMaxHeap).toBe(true);
  });

  it('Min-Heap 插入極小負數應上浮至根節點並維持合法最小堆積', () => {
    const root = buildFromText('5, 10, 8, 20, 15');
    const res = computeHeapPushAnimation(root, '-10', 'min');
    expect(res.changed).toBe(true);
    expect(res.finalTokens[0]).toBe('-10');

    const afterRoot = buildBinaryTreeFromLevelOrder(res.finalTokens).root;
    expect(analyzeHeap(afterRoot).isMinHeap).toBe(true);
  });

  it('Max-Heap 與 Min-Heap 刪除頂端應正確下沉並維持堆積性質', () => {
    const maxRoot = buildFromText('50, 30, 40, 10, 20, 35');
    const popMax = computeHeapPopAnimation(maxRoot, 'max');
    expect(popMax.changed).toBe(true);
    expect(popMax.targetValue).toBe('50');
    expect(popMax.finalTokens[0]).toBe('40');
    expect(analyzeHeap(buildBinaryTreeFromLevelOrder(popMax.finalTokens).root).isMaxHeap).toBe(
      true,
    );

    const emptyPop = computeHeapPopAnimation(null, 'min');
    expect(emptyPop.changed).toBe(false);
    expect(emptyPop.frames).toEqual([]);
  });

  it('應正確偵測數字與文字混用情況', () => {
    expect(hasMixedNumericAndText(['10', '-5', '20'])).toBe(false);
    expect(hasMixedNumericAndText(['A', 'B', 'C'])).toBe(false);
    expect(hasMixedNumericAndText(['10', 'Apple', '5'])).toBe(true);
  });

  it('對非堆積樹直接執行插入上浮，應自動先建堆再上浮，最終成為完整合法堆積', () => {
    const bstRoot = buildFromText('10, 5, 15, 3, 7, 12, 20');
    const res = computeHeapPushAnimation(bstRoot, '25', 'max');
    expect(res.changed).toBe(true);
    expect(res.finalTokens[0]).toBe('25');
    expect(analyzeHeap(buildBinaryTreeFromLevelOrder(res.finalTokens).root).isMaxHeap).toBe(true);
  });
});
