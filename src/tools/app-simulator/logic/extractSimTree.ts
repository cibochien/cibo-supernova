import type { HuffmanSnapshot } from '../../../logic/sandbox/engines/huffmanCodec';
import type { SharedGeneralTreeNode } from '../../../shell/treeClipboard';

const MAX_TRIE_EXPORT_NODES = 36;
const MAX_WORD_DEPTH = 6;

function sanitizeNodeLabel(raw: string): string {
  return raw
    .replace(/\r?\n/g, '↵')
    .replace(/ /g, '␠')
    .replace(/:/g, '∶')
    .replace(/,/g, '，');
}

/**
 * 將當下即時產生的 HuffmanSnapshot 轉為跨工具通用樹節點（零遞迴）。
 * - 若為樹狀視覺模式：直接保留完整樹拓撲與葉節點字元＋頻率。
 * - 若因字元數過多降級：從碼表前 12 個高頻字元建出精簡示範樹，確保畫布可讀。
 */
export function extractHuffmanTreeNodes(
  snapshot: HuffmanSnapshot,
): readonly SharedGeneralTreeNode[] {
  if (snapshot.treeVisual.mode === 'tree' && snapshot.treeVisual.nodes.length > 0) {
    const parentByChild = new Map<string, string>();
    for (const edge of snapshot.treeVisual.edges) {
      const parts = edge.id.split('-');
      const fromId = parts[0];
      const toId = parts[2];
      if (fromId && toId) {
        parentByChild.set(toId, fromId);
      }
    }
    const usedLabels = new Map<string, number>();
    return snapshot.treeVisual.nodes.map((node) => {
      const idStr = `h-${node.id}`;
      const rawParent = parentByChild.get(String(node.id));
      const base =
        node.isLeaf && node.char !== null
          ? `${sanitizeNodeLabel(node.char)}(${node.freq})`
          : `f${node.freq}`;
      const seen = usedLabels.get(base) ?? 0;
      usedLabels.set(base, seen + 1);
      const label = seen === 0 ? base : `${base}#${seen + 1}`;
      return {
        id: idStr,
        label,
        parentId: rawParent ? `h-${rawParent}` : null,
      };
    });
  }

  if (snapshot.codeTable.length === 0) {
    return [{ id: 'h-empty', label: 'EMPTY', parentId: null }];
  }

  const topEntries = snapshot.codeTable.slice(0, 12);
  const out: SharedGeneralTreeNode[] = [{ id: 'h-root', label: 'HUFFMAN', parentId: null }];
  for (let i = 0; i < topEntries.length; i += 1) {
    const entry = topEntries[i];
    if (!entry) continue;
    out.push({
      id: `h-c-${i}`,
      label: `${sanitizeNodeLabel(entry.char)}(${entry.freq})`,
      parentId: 'h-root',
    });
  }
  return out;
}

/**
 * 迭代式從目前詞庫與搜尋前綴建立精簡 Trie 樹結構（Unicode/Emoji 碼點安全、上限 36 節點）。
 * 優先納入命中當前 prefix 的詞彙，讓畫布呈現使用者剛查到的分支。
 */
export function extractTrieTreeNodes(
  dictionary: readonly string[],
  prefix: string,
): readonly SharedGeneralTreeNode[] {
  const normalizedPrefix = prefix.trim().toLowerCase();
  const matched: string[] = [];
  const others: string[] = [];

  for (const word of dictionary) {
    if (!word) continue;
    if (normalizedPrefix && word.toLowerCase().startsWith(normalizedPrefix)) {
      matched.push(word);
    } else {
      others.push(word);
    }
  }

  const orderedWords = [...matched, ...others];
  const nodes: SharedGeneralTreeNode[] = [{ id: 't-0', label: 'ROOT', parentId: null }];
  const childLookup = new Map<string, string>();
  const labelCounts = new Map<string, number>([['ROOT', 1]]);
  let nextId = 1;

  for (const word of orderedWords) {
    if (nodes.length >= MAX_TRIE_EXPORT_NODES) break;
    const codePoints = Array.from(word).slice(0, MAX_WORD_DEPTH);
    let parentId = 't-0';
    for (const cp of codePoints) {
      const safeChar = sanitizeNodeLabel(cp);
      const edgeKey = `${parentId}\u0000${safeChar}`;
      const existing = childLookup.get(edgeKey);
      if (existing) {
        parentId = existing;
        continue;
      }
      if (nodes.length >= MAX_TRIE_EXPORT_NODES) break;
      const id = `t-${nextId}`;
      nextId += 1;
      const seen = labelCounts.get(safeChar) ?? 0;
      labelCounts.set(safeChar, seen + 1);
      const label = seen === 0 ? safeChar : `${safeChar}#${seen + 1}`;
      nodes.push({ id, label, parentId });
      childLookup.set(edgeKey, id);
      parentId = id;
    }
  }

  return nodes;
}
