import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { addChildToNode, deleteNodeSubtree, editNodeValue } from '../nodeDirectMutate';

describe('nodeDirectMutate', () => {
  it('adds a left or right child to a node with a suggested numeric value', () => {
    const built = buildBinaryTreeFromLevelOrder(['10', '5', null]);
    const rootId = built.root?.id ?? '';
    const res = addChildToNode(built.root, rootId, 'right');
    expect(res.changed).toBe(true);
    expect(res.addedValue).toBe('11');
    expect(res.tokens).toEqual(['10', '5', '11']);
  });

  it('does not overwrite an existing child slot', () => {
    const built = buildBinaryTreeFromLevelOrder(['10', '5', '15']);
    const rootId = built.root?.id ?? '';
    const res = addChildToNode(built.root, rootId, 'left', '99');
    expect(res.changed).toBe(false);
    expect(res.tokens).toEqual(['10', '5', '15']);
  });

  it('rejects BST-violating child addition and node edit', () => {
    const built = buildBinaryTreeFromLevelOrder(['10', '5', '15']);
    const leftId = built.root?.left?.id ?? '';
    const badAdd = addChildToNode(built.root, leftId, 'right', '12', 'bst');
    expect(badAdd.changed).toBe(false);
    expect(badAdd.errorZh).toContain('BST');

    const badEdit = editNodeValue(built.root, leftId, '20', 'bst');
    expect(badEdit.changed).toBe(false);
    expect(badEdit.errorZh).toContain('BST');

    const goodEdit = editNodeValue(built.root, leftId, '6', 'bst');
    expect(goodEdit.changed).toBe(true);
    expect(goodEdit.tokens).toEqual(['10', '6', '15']);
  });

  it('rejects Max-Heap and Min-Heap violations', () => {
    const maxHeap = buildBinaryTreeFromLevelOrder(['50', '30', '40']);
    const leftId = maxHeap.root?.left?.id ?? '';
    const badMax = addChildToNode(maxHeap.root, leftId, 'left', '35', 'max-heap');
    expect(badMax.changed).toBe(false);
    expect(badMax.errorZh).toContain('最大堆積');

    const minHeap = buildBinaryTreeFromLevelOrder(['10', '20', '30']);
    const minLeftId = minHeap.root?.left?.id ?? '';
    const badMin = editNodeValue(minHeap.root, minLeftId, '5', 'min-heap');
    expect(badMin.changed).toBe(false);
    expect(badMin.errorZh).toContain('最小堆積');
  });

  it('deletes a non-root node and its subtree', () => {
    const built = buildBinaryTreeFromLevelOrder(['10', '5', '15', '3', '7']);
    const leftId = built.root?.left?.id ?? '';
    const res = deleteNodeSubtree(built.root, leftId);
    expect(res.changed).toBe(true);
    expect(res.deletedValue).toBe('5');
    expect(res.tokens).toEqual(['10', null, '15']);
  });

  it('clears the tree when deleting the root node', () => {
    const built = buildBinaryTreeFromLevelOrder(['10', '5', '15']);
    const rootId = built.root?.id ?? '';
    const res = deleteNodeSubtree(built.root, rootId);
    expect(res.changed).toBe(true);
    expect(res.deletedValue).toBe('10');
    expect(res.tokens).toEqual([]);
  });
});
