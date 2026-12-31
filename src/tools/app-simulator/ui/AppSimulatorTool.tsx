import { useCallback, useRef, useState } from 'react';
import { huffmanEngine, type HuffmanSnapshot } from '../../../logic/sandbox/engines/huffmanCodec';
import { DEFAULT_AUTOCOMPLETE_WORDS } from '../../../logic/sandbox/engines/trieAutocomplete';
import { SANDBOX_BRIDGES } from '../../../logic/sandbox/registry';
import { usePreferences } from '../../../shell/preferences';
import { ThemeIcon } from '../../../shell/ThemeIcon';
import {
  queuePendingTreeImport,
  serializeGeneralTreeToLcrsText,
  type TreeImportTargetTool,
} from '../../../shell/treeClipboard';
import { AutocompleteSimView } from '../../../ui/sandbox/AutocompleteSimView';
import { BinaryTreeBridgeBanner } from '../../../ui/sandbox/BinaryTreeBridgeBanner';
import { HuffmanSimView } from '../../../ui/sandbox/HuffmanSimView';
import { extractHuffmanTreeNodes, extractTrieTreeNodes } from '../logic/extractSimTree';

type AppSimTab = 'huffman' | 'autocomplete';

/**
 * 第四個正式工具：應用層面模擬（無損文字壓縮 + 即時搜尋補全）。
 * 沿用全站液態玻璃與雙語設計語言，並支援將當下即時生成的樹結構一鍵匯入並自動渲染於二元樹／自由多叉樹畫布。
 */
export function AppSimulatorTool() {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [activeTab, setActiveTab] = useState<AppSimTab>('huffman');

  const huffmanSnapRef = useRef<HuffmanSnapshot | null>(null);
  const trieStateRef = useRef<{
    readonly dictionary: readonly string[];
    readonly prefix: string;
  }>({
    dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
    prefix: '台北',
  });

  const handleHuffmanSnapshot = useCallback((snapshot: HuffmanSnapshot) => {
    huffmanSnapRef.current = snapshot;
  }, []);

  const handleTrieState = useCallback(
    (state: { readonly dictionary: readonly string[]; readonly prefix: string }) => {
      trieStateRef.current = state;
    },
    [],
  );

  const handleImportToCanvas = (targetTool: TreeImportTargetTool) => {
    const nodes =
      activeTab === 'huffman'
        ? extractHuffmanTreeNodes(
            huffmanSnapRef.current ?? huffmanEngine.simulate('supernova tree compression 🐋🐋'),
          )
        : extractTrieTreeNodes(trieStateRef.current.dictionary, trieStateRef.current.prefix);

    queuePendingTreeImport({
      targetTool,
      nodes,
      sourceLabelZh: activeTab === 'huffman' ? 'Huffman 壓縮樹' : 'Trie 搜尋前綴樹',
      sourceLabelEn: activeTab === 'huffman' ? 'Huffman Tree' : 'Trie Prefix Tree',
    });

    const { text } = serializeGeneralTreeToLcrsText(nodes);
    if (text && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    window.dispatchEvent(new CustomEvent('cbs:select-tool', { detail: { toolId: targetTool } }));
  };

  const activeBridge =
    activeTab === 'huffman'
      ? SANDBOX_BRIDGES['sim-huffman']
      : SANDBOX_BRIDGES['sim-autocomplete'];

  return (
    <div className="cbs-skin-page flex h-full w-full min-w-0 max-w-full flex-col overflow-hidden bg-slate-50/60 dark:bg-zinc-950/60">
      {/* 隨四大風格切換之頂部工具列 */}
      <div className="cbs-skin-toolbar liquid-glass flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 px-3.5 py-2 dark:border-zinc-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-demo-id="app-sim-tab-huffman"
            onClick={() => setActiveTab('huffman')}
            className={`btn-craft-linear inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'huffman'
                ? 'cbs-skin-btn-primary border-zinc-900 bg-zinc-900 text-white shadow-sm dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'cbs-skin-btn border-zinc-200/90 bg-white/80 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200'
            }`}
          >
            <ThemeIcon name="package" />
            <span>{isEn ? 'Huffman Compression' : 'Huffman 壓縮'}</span>
          </button>
          <button
            type="button"
            data-demo-id="app-sim-tab-autocomplete"
            onClick={() => setActiveTab('autocomplete')}
            className={`btn-craft-linear inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'autocomplete'
                ? 'cbs-skin-btn-primary border-zinc-900 bg-zinc-900 text-white shadow-sm dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'cbs-skin-btn border-zinc-200/90 bg-white/80 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200'
            }`}
          >
            <ThemeIcon name="search" />
            <span>{isEn ? 'Trie Autocomplete' : 'Trie 搜尋補全'}</span>
          </button>
        </div>

        {/* 跨工具一鍵自動匯入渲染：帶出當下即時產生的樹並直接渲染上目標畫布 */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            data-demo-id="app-sim-import-tree"
            onClick={() => handleImportToCanvas('tree-visualizer')}
            title={
              isEn
                ? 'Automatically imports this live tree into Binary Tree (LCRS) and renders immediately'
                : '將目前畫面即時生成的樹一鍵匯入二元樹（LCRS）並自動渲染'
            }
            className="cbs-skin-btn btn-craft-linear inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2.5 py-1 font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            <ThemeIcon name="tree" />
            <span>{isEn ? '→ Binary Tree' : '→ 匯入二元樹'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleImportToCanvas('free-tree')}
            title={
              isEn
                ? 'Automatically imports this live tree into Free General Tree and auto-layouts'
                : '將目前畫面即時生成的樹一鍵匯入自由多叉樹並自動排版渲染'
            }
            className="cbs-skin-btn btn-craft-linear inline-flex items-center gap-1 rounded-full border border-violet-200/90 bg-violet-50/90 px-2.5 py-1 font-semibold text-violet-900 transition hover:bg-violet-100 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-200"
          >
            <ThemeIcon name="leaf" />
            <span>{isEn ? '→ Free Tree' : '→ 匯入多叉樹'}</span>
          </button>
        </div>
      </div>

      {/* 共用二元樹概念橋接橫幅 */}
      <BinaryTreeBridgeBanner key={activeTab} bridge={activeBridge} isEn={isEn} />

      {/* 互動主內容區 */}
      <div className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3.5 py-3">
        <div className="mx-auto w-full min-w-0 max-w-5xl">
          {activeTab === 'huffman' ? (
            <HuffmanSimView isEn={isEn} onSnapshotChange={handleHuffmanSnapshot} />
          ) : (
            <AutocompleteSimView isEn={isEn} onStateChange={handleTrieState} />
          )}
        </div>
      </div>
    </div>
  );
}
