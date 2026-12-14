import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import {
  computeNestedTraversalTokens,
  computeSubtreeRoleMap,
  computeTraversalSteps,
  findNearestSubtreeFocusId,
} from '../traversal';

describe('computeTraversalSteps NLR role and depth classification', () => {
  const built = buildBinaryTreeFromLevelOrder(['A', 'B', 'C', 'D', 'E', null, 'F']);

  it('classifies preorder (NLR) as N followed by L then R', () => {
    const steps = computeTraversalSteps(built.root, 'preorder');
    expect(steps.map((s) => `${s.role}:${s.value}`)).toEqual([
      'N:A',
      'L:B',
      'L:D',
      'L:E',
      'R:C',
      'R:F',
    ]);
  });

  it('classifies inorder (LNR) as L followed by N then R', () => {
    const steps = computeTraversalSteps(built.root, 'inorder');
    expect(steps.map((s) => `${s.role}:${s.value}`)).toEqual([
      'L:D',
      'L:B',
      'L:E',
      'N:A',
      'R:C',
      'R:F',
    ]);
  });

  it('classifies postorder (LRN) as L followed by R then N', () => {
    const steps = computeTraversalSteps(built.root, 'postorder');
    expect(steps.map((s) => `${s.role}:${s.value}`)).toEqual([
      'L:D',
      'L:E',
      'L:B',
      'R:F',
      'R:C',
      'N:A',
    ]);
  });

  it('attaches exact depth for levelorder (BFS)', () => {
    const steps = computeTraversalSteps(built.root, 'levelorder');
    expect(steps.map((s) => `L${s.depth}:${s.value}`)).toEqual([
      'L0:A',
      'L1:B',
      'L1:C',
      'L2:D',
      'L2:E',
      'L2:F',
    ]);
  });

  it('computes focused subtree NLR role map for level-2 node B (Plan B)', () => {
    const bId = built.root?.left?.id ?? null;
    const roleMap = computeSubtreeRoleMap(built.root, bId);
    const dId = built.root?.left?.left?.id ?? '';
    const eId = built.root?.left?.right?.id ?? '';
    const cId = built.root?.right?.id ?? '';
    expect(roleMap.get(bId ?? '')).toBe('N');
    expect(roleMap.get(dId)).toBe('L');
    expect(roleMap.get(eId)).toBe('R');
    expect(roleMap.has(cId)).toBe(false);
  });

  it('resolves nearest subtree focus for internal and leaf nodes (Plan C)', () => {
    const bId = built.root?.left?.id ?? null;
    const dId = built.root?.left?.left?.id ?? null;
    expect(findNearestSubtreeFocusId(built.root, bId)).toBe(bId);
    expect(findNearestSubtreeFocusId(built.root, dId)).toBe(bId);
  });

  it('emits nested bracket tokens for preorder/inorder/postorder (Plan A)', () => {
    const pre = computeNestedTraversalTokens(built.root, 'preorder', 6);
    expect(pre.map((t) => (t.kind === 'open' ? '[' : t.kind === 'close' ? ']' : t.value))).toEqual([
      'A',
      '[',
      'B',
      'D',
      'E',
      ']',
      '[',
      'C',
      'F',
      ']',
    ]);

    const inOrder = computeNestedTraversalTokens(built.root, 'inorder', 6);
    expect(
      inOrder.map((t) => (t.kind === 'open' ? '[' : t.kind === 'close' ? ']' : t.value)),
    ).toEqual(['[', 'D', 'B', 'E', ']', 'A', '[', 'C', 'F', ']']);

    const post = computeNestedTraversalTokens(built.root, 'postorder', 6);
    expect(
      post.map((t) => (t.kind === 'open' ? '[' : t.kind === 'close' ? ']' : t.value)),
    ).toEqual(['[', 'D', 'E', 'B', ']', '[', 'F', 'C', ']', 'A']);
  });
});
