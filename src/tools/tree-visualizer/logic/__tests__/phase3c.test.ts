import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { generateRandomTreeTokens } from '../generator';
import { buildBinaryTreePointerNodes, flattenTreeToLinkedList } from '../linkedList';
import { parseTreeText } from '../parser';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

describe('tree-visualizer Phase 3C: linked list conversion', () => {
  it('空樹應回傳空指標清單與空鏈結串列', () => {
    expect(buildBinaryTreePointerNodes(null)).toEqual([]);
    expect(flattenTreeToLinkedList(null, 'preorder')).toEqual([]);
  });

  it('單節點指標應為 left=null, right=null，拉平後 next=null', () => {
    const root = buildFromText('42');
    const pointers = buildBinaryTreePointerNodes(root);
    expect(pointers).toHaveLength(1);
    expect(pointers[0]?.address).toBe('0x01');
    expect(pointers[0]?.leftAddress).toBeNull();
    expect(pointers[0]?.rightAddress).toBeNull();

    const flattened = flattenTreeToLinkedList(root, 'preorder');
    expect(flattened).toHaveLength(1);
    expect(flattened[0]?.nextAddress).toBeNull();
  });

  it('滿二元樹指標結構應正確對應左右子節點位址，拉平串列尾端指向 null', () => {
    const root = buildFromText('10, 5, 15, 3, 7');
    const pointers = buildBinaryTreePointerNodes(root);
    expect(pointers[0]?.value).toBe('10');
    expect(pointers[0]?.leftValue).toBe('5');
    expect(pointers[0]?.leftAddress).toBe('0x02');
    expect(pointers[0]?.rightValue).toBe('15');
    expect(pointers[0]?.rightAddress).toBe('0x03');

    const inorderList = flattenTreeToLinkedList(root, 'inorder');
    expect(inorderList.map((n) => n.value)).toEqual(['3', '5', '7', '10', '15']);
    expect(inorderList[0]?.nextValue).toBe('5');
    expect(inorderList[inorderList.length - 1]?.nextAddress).toBeNull();
  });

  it('200 節點極端斜樹轉換應不爆棧且長度為 200', () => {
    const tokens = generateRandomTreeTokens({ nodeCount: 200, shape: 'left-skewed', seed: 9 });
    const root = buildBinaryTreeFromLevelOrder(tokens).root;
    expect(buildBinaryTreePointerNodes(root)).toHaveLength(200);
    const list = flattenTreeToLinkedList(root, 'preorder');
    expect(list).toHaveLength(200);
    expect(list[199]?.nextAddress).toBeNull();
  });
});
