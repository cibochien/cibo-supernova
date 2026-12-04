import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { classifyBinaryTree } from '../classifier';
import { generateRandomTreeTokens } from '../generator';
import { parseTreeText } from '../parser';
import { computeTraversalSteps } from '../traversal';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

function propMap(text: string) {
  const result = classifyBinaryTree(buildFromText(text));
  return Object.fromEntries(result.properties.map((p) => [p.key, p.matched]));
}

describe('tree-visualizer Phase 2: traversal & classifier', () => {
  it('空樹：四種走訪皆為空陣列，且樹型判定安全回傳', () => {
    expect(computeTraversalSteps(null, 'preorder')).toEqual([]);
    expect(computeTraversalSteps(null, 'inorder')).toEqual([]);
    expect(computeTraversalSteps(null, 'postorder')).toEqual([]);
    expect(computeTraversalSteps(null, 'levelorder')).toEqual([]);

    const report = classifyBinaryTree(null);
    expect(report.nodeCount).toBe(0);
    expect(report.height).toBe(0);
    const map = Object.fromEntries(report.properties.map((p) => [p.key, p.matched]));
    expect(map).toEqual({
      complete: true,
      full: true,
      perfect: true,
      balanced: true,
      leftSkewed: false,
      rightSkewed: false,
    });
  });

  it('單節點：四種走訪皆回傳該節點，且不歸類為斜樹', () => {
    const root = buildFromText('42');
    for (const order of ['preorder', 'inorder', 'postorder', 'levelorder'] as const) {
      const steps = computeTraversalSteps(root, order);
      expect(steps.map((s) => s.value)).toEqual(['42']);
    }

    expect(propMap('42')).toEqual({
      complete: true,
      full: true,
      perfect: true,
      balanced: true,
      leftSkewed: false,
      rightSkewed: false,
    });
  });

  it('滿二元樹：四種走訪順序正確且判定為 complete/full/perfect/balanced', () => {
    const root = buildFromText('10, 5, 15, 3, 7, 12, 20');
    expect(computeTraversalSteps(root, 'preorder').map((s) => s.value)).toEqual([
      '10',
      '5',
      '3',
      '7',
      '15',
      '12',
      '20',
    ]);
    expect(computeTraversalSteps(root, 'inorder').map((s) => s.value)).toEqual([
      '3',
      '5',
      '7',
      '10',
      '12',
      '15',
      '20',
    ]);
    expect(computeTraversalSteps(root, 'postorder').map((s) => s.value)).toEqual([
      '3',
      '7',
      '5',
      '12',
      '20',
      '15',
      '10',
    ]);
    expect(computeTraversalSteps(root, 'levelorder').map((s) => s.value)).toEqual([
      '10',
      '5',
      '15',
      '3',
      '7',
      '12',
      '20',
    ]);

    expect(propMap('10, 5, 15, 3, 7, 12, 20')).toEqual({
      complete: true,
      full: true,
      perfect: true,
      balanced: true,
      leftSkewed: false,
      rightSkewed: false,
    });
  });

  it('完整但不完滿 (1, 2, 3, 4) 與 完滿但不完整 (1, 2, 3, null, null, 6, 7)', () => {
    expect(propMap('1, 2, 3, 4')).toEqual({
      complete: true,
      full: false,
      perfect: false,
      balanced: true,
      leftSkewed: false,
      rightSkewed: false,
    });

    expect(propMap('1, 2, 3, null, null, 6, 7')).toEqual({
      complete: false,
      full: true,
      perfect: false,
      balanced: true,
      leftSkewed: false,
      rightSkewed: false,
    });
  });

  it('極端左斜樹與右斜樹（200 節點）：迭代不爆棧且正確判定斜樹與不平衡', () => {
    const leftTokens = generateRandomTreeTokens({ nodeCount: 200, shape: 'left-skewed', seed: 1 });
    const leftRoot = buildBinaryTreeFromLevelOrder(leftTokens).root;
    expect(computeTraversalSteps(leftRoot, 'preorder')).toHaveLength(200);
    expect(computeTraversalSteps(leftRoot, 'inorder')).toHaveLength(200);
    expect(computeTraversalSteps(leftRoot, 'postorder')).toHaveLength(200);
    expect(computeTraversalSteps(leftRoot, 'levelorder')).toHaveLength(200);

    const leftReport = classifyBinaryTree(leftRoot);
    const leftMap = Object.fromEntries(leftReport.properties.map((p) => [p.key, p.matched]));
    expect(leftMap).toEqual({
      complete: false,
      full: false,
      perfect: false,
      balanced: false,
      leftSkewed: true,
      rightSkewed: false,
    });

    const rightTokens = generateRandomTreeTokens({ nodeCount: 200, shape: 'right-skewed', seed: 2 });
    const rightRoot = buildBinaryTreeFromLevelOrder(rightTokens).root;
    const rightReport = classifyBinaryTree(rightRoot);
    const rightMap = Object.fromEntries(rightReport.properties.map((p) => [p.key, p.matched]));
    expect(rightMap).toEqual({
      complete: false,
      full: false,
      perfect: false,
      balanced: false,
      leftSkewed: false,
      rightSkewed: true,
    });
  });
});
