import { describe, expect, it } from 'vitest';
import {
  computeBstDeleteAnimation,
  computeBstInsertAnimation,
  serializeTreeToLevelOrder,
} from '../bstMutate';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { parseTreeText } from '../parser';
import { computeTraversalSteps } from '../traversal';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

function inorderValues(tokens: readonly (string | null)[]) {
  const root = buildBinaryTreeFromLevelOrder(tokens).root;
  return computeTraversalSteps(root, 'inorder').map((s) => s.value);
}

describe('tree-visualizer Phase 4B: BST insert & delete animation', () => {
  it('空樹插入應建立根節點，重複值不應重複插入', () => {
    const insEmpty = computeBstInsertAnimation(null, '10');
    expect(insEmpty.changed).toBe(true);
    expect(insEmpty.finalTokens).toEqual(['10']);

    const root = buildFromText('10, 5, 15');
    const dup = computeBstInsertAnimation(root, '5');
    expect(dup.changed).toBe(false);
    expect(dup.finalTokens).toEqual(['10', '5', '15']);
  });

  it('插入新節點（含負數）後中序走訪應維持遞增順序', () => {
    const root = buildFromText('10, 5, 15, 3, 7');
    const ins1 = computeBstInsertAnimation(root, '8');
    expect(ins1.changed).toBe(true);
    expect(inorderValues(ins1.finalTokens)).toEqual(['3', '5', '7', '8', '10', '15']);

    const insNeg = computeBstInsertAnimation(root, '-20');
    expect(insNeg.changed).toBe(true);
    expect(inorderValues(insNeg.finalTokens)).toEqual(['-20', '3', '5', '7', '10', '15']);
  });

  it('刪除葉節點、單子節點、雙子節點（含刪除根節點）應維持合法 BST', () => {
    const root = buildFromText('10, 5, 15, 3, 7, 12, 20');

    // 刪葉節點 3
    const delLeaf = computeBstDeleteAnimation(root, '3');
    expect(delLeaf.changed).toBe(true);
    expect(inorderValues(delLeaf.finalTokens)).toEqual(['5', '7', '10', '12', '15', '20']);

    // 刪雙子根節點 10（後繼為 12）
    const delRoot = computeBstDeleteAnimation(root, '10');
    expect(delRoot.changed).toBe(true);
    expect(delRoot.finalTokens[0]).toBe('12');
    expect(inorderValues(delRoot.finalTokens)).toEqual(['3', '5', '7', '12', '15', '20']);

    // 刪單節點樹的根
    const singleDel = computeBstDeleteAnimation(buildFromText('42'), '42');
    expect(singleDel.changed).toBe(true);
    expect(singleDel.finalTokens).toEqual([]);
  });

  it('找不到刪除目標應安全回傳 changed=false 且原樹不變', () => {
    const root = buildFromText('10, 5, 15');
    const missing = computeBstDeleteAnimation(root, '999');
    expect(missing.changed).toBe(false);
    expect(missing.finalTokens).toEqual(serializeTreeToLevelOrder(root));
  });
});
