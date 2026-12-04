import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { generateRandomTreeTokens } from '../generator';
import { parseTreeText } from '../parser';
import { computeSearchSteps } from '../search';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

describe('tree-visualizer Phase 3B: search steps', () => {
  it('空樹或空白目標應回傳找不到且步驟為空', () => {
    expect(computeSearchSteps(null, '10', 'bfs').found).toBe(false);
    expect(computeSearchSteps(buildFromText('10, 5, 15'), '   ', 'bst').steps).toEqual([]);
  });

  it('BST 搜尋應只走根到目標的路徑（O(h)）', () => {
    const root = buildFromText('10, 5, 15, 3, 7, 12, 20');
    const result = computeSearchSteps(root, '7', 'bst');
    expect(result.found).toBe(true);
    expect(result.steps.map((s) => s.value)).toEqual(['10', '5', '7']);
    expect(result.steps[2]?.matched).toBe(true);
  });

  it('BFS 與 DFS 搜尋應依各自順序並在命中時立即停止', () => {
    const root = buildFromText('10, 5, 15, 3, 7, 12, 20');
    const bfs = computeSearchSteps(root, '15', 'bfs');
    expect(bfs.found).toBe(true);
    expect(bfs.steps.map((s) => s.value)).toEqual(['10', '5', '15']);

    const dfs = computeSearchSteps(root, '15', 'dfs');
    expect(dfs.found).toBe(true);
    expect(dfs.steps.map((s) => s.value)).toEqual(['10', '5', '3', '7', '15']);
  });

  it('找不到目標時應回傳 found=false', () => {
    const root = buildFromText('10, 5, 15, 3, 7');
    const result = computeSearchSteps(root, '99', 'bst');
    expect(result.found).toBe(false);
    expect(result.foundNodeId).toBeNull();
    expect(result.steps.map((s) => s.value)).toEqual(['10', '15']);
  });

  it('200 節點斜樹搜尋應不爆棧', () => {
    const tokens = generateRandomTreeTokens({ nodeCount: 200, shape: 'right-skewed', seed: 3 });
    const root = buildBinaryTreeFromLevelOrder(tokens).root;
    const result = computeSearchSteps(root, '__missing__', 'bfs');
    expect(result.found).toBe(false);
    expect(result.steps).toHaveLength(200);
  });

  it('負數與字母節點的 BST 搜尋應依正確數值／字典序比較', () => {
    const numRoot = buildFromText('0, -10, 10, -20, -2');
    const negResult = computeSearchSteps(numRoot, '-20', 'bst');
    expect(negResult.found).toBe(true);
    expect(negResult.steps.map((s) => s.value)).toEqual(['0', '-10', '-20']);

    const alphaRoot = buildFromText('M, D, T, A, H');
    const alphaResult = computeSearchSteps(alphaRoot, 'H', 'bst');
    expect(alphaResult.found).toBe(true);
    expect(alphaResult.steps.map((s) => s.value)).toEqual(['M', 'D', 'H']);
  });

  it('重複節點值：BFS 優先命中較淺層，DFS 優先命中左子樹深層', () => {
    const root = buildFromText('10, 5, 7, 7, 3');
    const bfs = computeSearchSteps(root, '7', 'bfs');
    expect(bfs.found).toBe(true);
    expect(bfs.steps.map((s) => s.value)).toEqual(['10', '5', '7']);

    const dfs = computeSearchSteps(root, '7', 'dfs');
    expect(dfs.found).toBe(true);
    expect(dfs.steps.map((s) => s.value)).toEqual(['10', '5', '7']);
    expect(bfs.foundNodeId).not.toBe(dfs.foundNodeId);
  });
});
