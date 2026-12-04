import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { generateRandomTreeTokens } from '../generator';
import { buildNodeInspectorMap, getPathToNode } from '../inspector';
import { parseTreeText } from '../parser';

function buildFromText(text: string) {
  return buildBinaryTreeFromLevelOrder(parseTreeText(text).tokens).root;
}

describe('tree-visualizer Phase 3A: node inspector & path', () => {
  it('空樹應回傳空 Map 與空路徑', () => {
    const map = buildNodeInspectorMap(null);
    expect(map.size).toBe(0);
    expect(getPathToNode(map, 'non-existent').values).toEqual([]);
  });

  it('單節點應為根節點且同時為葉節點、階度為 0', () => {
    const root = buildFromText('99');
    const map = buildNodeInspectorMap(root);
    expect(map.size).toBe(1);
    const info = root ? map.get(root.id) : undefined;
    expect(info).toBeDefined();
    expect(info?.isRoot).toBe(true);
    expect(info?.isLeaf).toBe(true);
    expect(info?.degree).toBe(0);
    expect(info?.depth).toBe(0);
    expect(info?.level).toBe(1);
    expect(info?.parentValue).toBeNull();
    expect(info?.siblingValue).toBeNull();
  });

  it('應正確計算父子關係、兄弟節點、階度、深度與根到節點路徑', () => {
    const root = buildFromText('10, 5, 15, 3, 7');
    const map = buildNodeInspectorMap(root);
    const node7 = root?.left?.right ?? null;
    expect(node7).not.toBeNull();

    const info7 = node7 ? map.get(node7.id) : undefined;
    expect(info7?.value).toBe('7');
    expect(info7?.parentValue).toBe('5');
    expect(info7?.siblingValue).toBe('3');
    expect(info7?.degree).toBe(0);
    expect(info7?.depth).toBe(2);
    expect(info7?.level).toBe(3);
    expect(info7?.isLeaf).toBe(true);

    const path = getPathToNode(map, node7?.id ?? null);
    expect(path.values).toEqual(['10', '5', '7']);
    expect(path.nodeIds).toHaveLength(3);
  });

  it('200 節點極端斜樹應不爆棧且最底節點路徑長度為 200', () => {
    const tokens = generateRandomTreeTokens({ nodeCount: 200, shape: 'right-skewed', seed: 7 });
    const root = buildBinaryTreeFromLevelOrder(tokens).root;
    const map = buildNodeInspectorMap(root);
    expect(map.size).toBe(200);

    let cursor = root;
    while (cursor?.right) {
      cursor = cursor.right;
    }
    const path = getPathToNode(map, cursor?.id ?? null);
    expect(path.values).toHaveLength(200);
  });
});
