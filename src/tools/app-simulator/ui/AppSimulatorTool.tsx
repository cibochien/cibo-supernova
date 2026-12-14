import { useState } from 'react';
import { huffmanEngine } from '../../../logic/sandbox/engines/huffmanCodec';
import { SANDBOX_BRIDGES } from '../../../logic/sandbox/registry';
import { usePreferences } from '../../../shell/preferences';
import {
  serializeGeneralTreeToLcrsText,
  setGeneralTreeClipboard,
  type SharedGeneralTreeNode,
} from '../../../shell/treeClipboard';
import { AutocompleteSimView } from '../../../ui/sandbox/AutocompleteSimView';
import { BinaryTreeBridgeBanner } from '../../../ui/sandbox/BinaryTreeBridgeBanner';
import { HuffmanSimView } from '../../../ui/sandbox/HuffmanSimView';

type AppSimTab = 'huffman' | 'autocomplete';

function buildDemoTreeForClipboard(tab: AppSimTab): readonly SharedGeneralTreeNode[] {
  if (tab === 'huffman') {
    const snap = huffmanEngine.simulate('supernova tree');
    if (snap.treeVisual.mode === 'tree') {
      const parentByChild = new Map<string, string>();
      for (const edge of snap.treeVisual.edges) {
        const parts = edge.id.split('-');
        const fromId = parts[0];
        const toId = parts[2];
        if (fromId && toId) parentByChild.set(toId, fromId);
      }
      return snap.treeVisual.nodes.map((node) => {
        const idStr = String(node.id);
        const label = node.isLeaf && node.char !== null ? `${node.char}(${node.freq})` : `f${node.freq}`;
        return { id: idStr, label, parentId: parentByChild.get(idStr) ?? null };
      });
    }
  }
  return [
    { id: 'r', label: 'ROOT', parentId: null },
    { id: 'c1', label: '台', parentId: 'r' },
    { id: 'c2', label: '北', parentId: 'c1' },
    { id: 'c3', label: '101', parentId: 'c2' },
    { id: 'c4', label: '車站', parentId: 'c2' },
    { id: 'c5', label: '中', parentId: 'c1' },
    { id: 'c6', label: '逢甲', parentId: 'c5' },
  ];
}

function syncTreeAndJump(tab: AppSimTab, toolId: string): void {
  const nodes = buildDemoTreeForClipboard(tab);
  setGeneralTreeClipboard(nodes);
  const { text } = serializeGeneralTreeToLcrsText(nodes);
  if (text && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => {});
  }
  window.dispatchEvent(new CustomEvent('cbs:select-tool', { detail: { toolId } }));
}

/**
 * 第四個正式工具：應用層面模擬（無損文字壓縮 + 即時搜尋補全）。
 * 沿用全站液態玻璃與雙語設計語言，並支援將樹結構寫入共用剪貼簿後連動至其他工具。
 */
export function AppSimulatorTool() {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [activeTab, setActiveTab] = useState<AppSimTab>('huffman');

  const activeBridge =
    activeTab === 'huffman'
      ? SANDBOX_BRIDGES['sim-huffman']
      : SANDBOX_BRIDGES['sim-autocomplete'];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50/60 dark:bg-zinc-950/60">
      {/* 與全站一致的液態玻璃頂部工具列 */}
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 px-4 py-2.5 dark:border-zinc-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('huffman')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'huffman'
                ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-zinc-200/90 bg-white/80 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200'
            }`}
          >
            {isEn ? '📦 Lossless Compression (Huffman)' : '📦 無損文字壓縮（Huffman）'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('autocomplete')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'autocomplete'
                ? 'border-zinc-900 bg-zinc-900 text-white shadow-sm dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-zinc-200/90 bg-white/80 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200'
            }`}
          >
            {isEn ? '🔍 Live Search Autocomplete (Trie)' : '🔍 即時搜尋補全（Trie）'}
          </button>
        </div>

        {/* 跨工具資料連動：寫入共用樹剪貼簿＋系統剪貼簿並跳轉 */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="hidden text-zinc-400 sm:inline">
            {isEn ? 'Send Tree →' : '帶出樹結構 →'}
          </span>
          <button
            type="button"
            onClick={() => syncTreeAndJump(activeTab, 'tree-visualizer')}
            title={
              isEn
                ? 'Copies current tree to shared clipboard (LCRS paste-ready) and opens Binary Tree'
                : '將目前樹結構寫入跨工具剪貼簿（可於 LCRS 直接貼上）並前往二元樹工具'
            }
            className="rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2.5 py-1 font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            {isEn ? '🌳 Carry to Binary Tree (LCRS)' : '🌳 帶入二元樹（LCRS 貼上）'}
          </button>
          <button
            type="button"
            onClick={() => syncTreeAndJump(activeTab, 'free-tree')}
            title={
              isEn
                ? 'Copies current tree to shared clipboard and opens Free General Tree'
                : '將目前樹結構寫入跨工具剪貼簿並前往自由多叉樹'
            }
            className="rounded-full border border-violet-200/90 bg-violet-50/90 px-2.5 py-1 font-semibold text-violet-900 transition hover:bg-violet-100 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-200"
          >
            {isEn ? '🌿 Carry to Free Tree' : '🌿 帶入自由多叉樹'}
          </button>
        </div>
      </div>

      {/* 共用二元樹概念橋接橫幅 */}
      <BinaryTreeBridgeBanner key={activeTab} bridge={activeBridge} isEn={isEn} />

      {/* 互動主內容區 */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-5xl">
          {activeTab === 'huffman' ? (
            <HuffmanSimView isEn={isEn} />
          ) : (
            <AutocompleteSimView isEn={isEn} />
          )}
        </div>
      </div>
    </div>
  );
}
