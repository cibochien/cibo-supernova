import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { generateRandomTreeTokens } from '../generator';
import { layoutBinaryTree } from '../layout';
import { formatLevelOrderTokens, parseTreeText } from '../parser';

describe('tree-visualizer logic', () => {
  describe('空樹邊界測資 (Empty Tree)', () => {
    it('空字串、空白、空括號與全 null 皆安全回傳空樹', () => {
      const inputs = ['', '   \n\t  ', '[]', 'null', 'None, NULL, -'];

      for (const raw of inputs) {
        const parsed = parseTreeText(raw);
        const built = buildBinaryTreeFromLevelOrder(parsed.tokens);
        const layout = layoutBinaryTree(built.root);

        expect(built.root).toBeNull();
        expect(built.nodeCount).toBe(0);
        expect(built.height).toBe(0);
        expect(layout.nodes).toHaveLength(0);
        expect(layout.edges).toHaveLength(0);
        expect(layout.nodeCount).toBe(0);
      }
    });
  });

  describe('單節點邊界測資 (Single Node)', () => {
    it('單一節點應正確標示為根節點且無邊線', () => {
      const parsed = parseTreeText('42');
      const built = buildBinaryTreeFromLevelOrder(parsed.tokens);
      const layout = layoutBinaryTree(built.root);

      expect(built.root?.value).toBe('42');
      expect(built.nodeCount).toBe(1);
      expect(built.height).toBe(1);
      expect(layout.nodes).toHaveLength(1);
      expect(layout.edges).toHaveLength(0);
      expect(layout.nodes[0]?.isRoot).toBe(true);
      expect(layout.nodes[0]?.value).toBe('42');
    });
  });

  describe('極端斜樹邊界測資 (Extreme Skewed Trees)', () => {
    it('極端右斜樹（精簡層序格式）應以 O(N) 寬度排版且零重疊', () => {
      const count = 200;
      const tokens = generateRandomTreeTokens({
        nodeCount: count,
        shape: 'right-skewed',
      });
      const built = buildBinaryTreeFromLevelOrder(tokens);
      const layout = layoutBinaryTree(built.root, {
        horizontalGap: 70,
        verticalGap: 90,
        paddingX: 50,
        paddingY: 50,
      });

      expect(built.nodeCount).toBe(count);
      expect(built.height).toBe(count);
      expect(layout.nodes).toHaveLength(count);
      expect(layout.edges).toHaveLength(count - 1);

      // 驗證寬度為線性 O(N)，而非 O(2^h)
      expect(layout.width).toBe(50 * 2 + (count - 1) * 70);

      // 驗證所有節點 X 座標互異，完全不重疊
      const uniqueX = new Set(layout.nodes.map((node) => node.x));
      expect(uniqueX.size).toBe(count);

      // 驗證根節點唯一
      const roots = layout.nodes.filter((node) => node.isRoot);
      expect(roots).toHaveLength(1);
      expect(roots[0]?.value).toBe('1');
    });

    it('極端左斜樹（精簡層序格式）應正確建樹且無爆棧', () => {
      const count = 200;
      const tokens = generateRandomTreeTokens({
        nodeCount: count,
        shape: 'left-skewed',
      });
      const built = buildBinaryTreeFromLevelOrder(tokens);
      const layout = layoutBinaryTree(built.root);

      expect(built.nodeCount).toBe(count);
      expect(built.height).toBe(count);
      expect(layout.nodes).toHaveLength(count);
      expect(layout.edges.every((edge) => edge.side === 'left')).toBe(true);
    });
  });

  describe('格式混亂輸入容錯 (Messy Input Formats)', () => {
    it('支援 BOM、中括號、全形逗號、空白換行與混合大小寫 null/None', () => {
      const messy = '\uFEFF [ 10，  20 \n 30, null, None, "40", \'50\' ; - ] ';
      const parsed = parseTreeText(messy);
      const built = buildBinaryTreeFromLevelOrder(parsed.tokens);

      expect(parsed.tokens).toEqual(['10', '20', '30', null, null, '40', '50', null]);
      expect(built.nodeCount).toBe(5);
      expect(built.root?.value).toBe('10');
      expect(built.root?.left?.value).toBe('20');
      expect(built.root?.right?.value).toBe('30');
      expect(built.root?.right?.left?.value).toBe('40');
      expect(built.root?.right?.right?.value).toBe('50');
    });
  });

  describe('隨機產生器與格式化 (Generator)', () => {
    it('隨機產生指定節點數後可正確重建同節點數的樹', () => {
      const tokens = generateRandomTreeTokens({
        nodeCount: 25,
        shape: 'random',
        seed: 12345,
      });
      const text = formatLevelOrderTokens(tokens);
      const reparsed = parseTreeText(text);
      const built = buildBinaryTreeFromLevelOrder(reparsed.tokens);

      expect(built.nodeCount).toBe(25);
      expect(built.root).not.toBeNull();
    });
  });
});
