import { describe, expect, it } from 'vitest';
import { huffmanEngine } from '../../../../logic/sandbox/engines/huffmanCodec';
import { serializeGeneralTreeToLcrsText } from '../../../../shell/treeClipboard';
import { extractHuffmanTreeNodes, extractTrieTreeNodes } from '../extractSimTree';

describe('extractSimTree', () => {
  it('extracts live Huffman tree with unique LCRS-safe labels', () => {
    const snapshot = huffmanEngine.simulate('a:b, c a:b');
    const nodes = extractHuffmanTreeNodes(snapshot);
    expect(nodes.length).toBeGreaterThan(3);
    const roots = nodes.filter((n) => n.parentId === null);
    expect(roots).toHaveLength(1);
    for (const node of nodes) {
      expect(node.label).not.toContain(':');
      expect(node.label).not.toContain(',');
    }
    const { text, rootCount } = serializeGeneralTreeToLcrsText(nodes);
    expect(rootCount).toBe(1);
    expect(text.split('\n').length).toBeGreaterThan(1);
  });

  it('extracts live Trie tree prioritizing matched prefix and respecting node cap', () => {
    const dict = ['台北101', '台北車站', '台中逢甲', '🐋supernova', '🐋whale'];
    const nodes = extractTrieTreeNodes(dict, '🐋');
    expect(nodes[0]?.label).toBe('ROOT');
    expect(nodes.length).toBeLessThanOrEqual(36);
    expect(nodes.some((n) => n.label.startsWith('🐋'))).toBe(true);
    const { text, rootCount } = serializeGeneralTreeToLcrsText(nodes);
    expect(rootCount).toBe(1);
    expect(text).toContain('ROOT:');
  });
});
