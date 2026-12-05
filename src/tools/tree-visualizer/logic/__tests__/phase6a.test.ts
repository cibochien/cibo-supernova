import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { computeBstInsertAnimation } from '../bstMutate';
import { compareTreeValues } from '../compare';
import {
  computeBuildHeapAnimation,
  computeHeapPopAnimation,
  computeHeapPushAnimation,
} from '../heap';
import { parseTreeText } from '../parser';
import { computeSearchSteps } from '../search';

describe('Phase 6A 回歸測試：邏輯與邊界修復', () => {
  it('compareTreeValues 統一數值比較並安全處理空白與 Infinity', () => {
    expect(compareTreeValues('-10', '2')).toBeLessThan(0);
    expect(compareTreeValues('5.0', '5')).toBe(0);
    expect(compareTreeValues(' 05 ', '5')).toBe(0);
    // Infinity 非有限數字，應回退字典序而非數值比較
    expect(compareTreeValues('Infinity', '999999')).toBe('Infinity'.localeCompare('999999'));
  });

  it('堆積動畫與空樹 BST 插入的 activeNodeId 採用 1-based（與 builder 對齊，不出現 node-0）', () => {
    const emptyBst = computeBstInsertAnimation(null, '42');
    expect(emptyBst.frames[0]?.activeNodeId).toBe('node-1');

    const { root } = buildBinaryTreeFromLevelOrder(['3', '10', '5', '1', '20']);
    const buildAnim = computeBuildHeapAnimation(root, 'max');
    const pushAnim = computeHeapPushAnimation(root, '99', 'max');
    const popAnim = computeHeapPopAnimation(root, 'max');

    for (const anim of [buildAnim, pushAnim, popAnim]) {
      expect(anim.frames.length).toBeGreaterThan(0);
      for (const frame of anim.frames) {
        expect(frame.activeNodeId).not.toBe('node-0');
        if (frame.activeNodeId !== null) {
          const built = buildBinaryTreeFromLevelOrder(frame.tokens);
          expect(built.root?.id).toBe('node-1');
        }
      }
    }
  });

  it('parser 保留 CSV 連續逗號空欄位為 null，並正確解析標準 JSON 陣列', () => {
    const csv = parseTreeText('1,,2,null,3');
    expect(csv.tokens).toEqual(['1', null, '2', null, '3']);
    expect(csv.nonNullCount).toBe(3);

    const json = parseTreeText('[1, null, "Node A", 42]');
    expect(json.tokens).toEqual(['1', null, 'Node A', '42']);
    expect(json.nonNullCount).toBe(3);
  });

  it('BFS / DFS / BST 搜尋對數值等價字串（如 5.0 與 05）結果一致', () => {
    const { root } = buildBinaryTreeFromLevelOrder(['10', '5', '15', '3', '7']);
    for (const mode of ['bst', 'bfs', 'dfs'] as const) {
      const resFloat = computeSearchSteps(root, '5.0', mode);
      const resPadded = computeSearchSteps(root, '05', mode);
      expect(resFloat.found).toBe(true);
      expect(resFloat.foundNodeId).toBe('node-2');
      expect(resPadded.found).toBe(true);
      expect(resPadded.foundNodeId).toBe('node-2');
    }
  });
});
