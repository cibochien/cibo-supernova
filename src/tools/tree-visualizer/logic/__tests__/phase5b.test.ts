import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import {
  convertGeneralTreeToLcrs,
  layoutGeneralTree,
  parseGeneralTree,
} from '../generalTree';

describe('Phase 5B: 一般樹解析、線性排版與左子右兄弟法 (LCRS) 轉換', () => {
  it('能正確處理空輸入與單節點', () => {
    expect(parseGeneralTree('   ')).toBeNull();
    const emptyRes = convertGeneralTreeToLcrs(null);
    expect(emptyRes.nodeCount).toBe(0);
    expect(emptyRes.binaryRoot).toBeNull();
    expect(emptyRes.levelOrderTokens).toEqual([]);

    const single = parseGeneralTree('Root');
    expect(single?.value).toBe('Root');
    expect(single?.children).toHaveLength(0);
    const singleRes = convertGeneralTreeToLcrs(single);
    expect(singleRes.nodeCount).toBe(1);
    expect(singleRes.binaryRoot?.value).toBe('Root');
    expect(singleRes.levelOrderTokens).toEqual(['Root']);
  });

  it('能解析多行「父: 子」格式並正確執行 LCRS 轉換', () => {
    const root = parseGeneralTree('A: B, C, D\nB: E, F\nD: G');
    const res = convertGeneralTreeToLcrs(root);

    expect(res.nodeCount).toBe(7);
    // A 的左子是長子 B，A 沒有右兄弟
    expect(res.binaryRoot?.value).toBe('A');
    expect(res.binaryRoot?.right).toBeNull();
    expect(res.binaryRoot?.left?.value).toBe('B');
    // B 的左子是 E，右兄弟是 C；C 的右兄弟是 D
    expect(res.binaryRoot?.left?.left?.value).toBe('E');
    expect(res.binaryRoot?.left?.left?.right?.value).toBe('F');
    expect(res.binaryRoot?.left?.right?.value).toBe('C');
    expect(res.binaryRoot?.left?.right?.right?.value).toBe('D');
    expect(res.binaryRoot?.left?.right?.right?.left?.value).toBe('G');

    // 原始一般樹 6 條父子邊，兄弟邊 3 條（B-C, C-D, E-F）
    expect(res.generalEdges).toHaveLength(6);
    expect(res.siblingEdges).toHaveLength(3);
    expect(res.binaryEdges).toHaveLength(6);
    expect(res.levelOrderTokens).not.toBeNull();
  });

  it('能解析括號表示法且能防呆循環參照', () => {
    const parenRoot = parseGeneralTree('A(B(E, F), C, D(G))');
    const parenRes = convertGeneralTreeToLcrs(parenRoot);
    expect(parenRes.nodeCount).toBe(7);
    expect(parenRes.binaryRoot?.left?.value).toBe('B');
    expect(parenRes.binaryRoot?.left?.right?.value).toBe('C');

    // 循環參照不應無窮迴圈
    const cyclicRoot = parseGeneralTree('A: B\nB: A, C\nC: A');
    const cyclicRes = convertGeneralTreeToLcrs(cyclicRoot);
    expect(cyclicRes.nodeCount).toBe(3);
  });

  it('深斜樹排版不爆棧，且精簡層序可精準還原回主二元樹不產生多餘 null', () => {
    const lines: string[] = [];
    for (let i = 0; i < 20; i += 1) {
      lines.push(`N${i}: N${i + 1}`);
    }
    const deepRoot = parseGeneralTree(lines.join('\n'));
    const layout = layoutGeneralTree(deepRoot);
    expect(layout.nodes).toHaveLength(21);
    expect(layout.width).toBeGreaterThan(0);

    const res = convertGeneralTreeToLcrs(deepRoot);
    expect(res.nodeCount).toBe(21);
    expect(res.binaryHeight).toBe(21);
    // 21 個節點的深斜樹用精簡層序只需 O(N) 個 token，能無損還原
    const rebuilt = buildBinaryTreeFromLevelOrder(res.levelOrderTokens);
    expect(rebuilt.nodeCount).toBe(21);
    expect(rebuilt.height).toBe(21);
  });
});
