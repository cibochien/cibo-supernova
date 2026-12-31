import { useState } from 'react';
import type { Locale } from './i18n';
import { usePreferences } from './preferences';

interface PaneEmptyPickerProps {
  readonly locale: Locale;
  readonly paneNumber: number;
  readonly onSelect: (toolId: string, preset?: string) => void;
}

type CategoryKey = 'tree-visualizer' | 'graph-visualizer' | null;

const TREE_SUB_OPTIONS = [
  { id: 'tree', zh: '二元樹', en: 'Binary Tree', descZh: 'BST、堆積與走訪動畫', descEn: 'BST, Heap & Traversals' },
  { id: 'binary-pointers', zh: '二元樹指標', en: 'Binary Pointers', descZh: '[ left | val | right ] 結構', descEn: 'Pointer node boxes' },
  { id: 'singly-flattened', zh: '單向鏈結串列', en: 'Singly Linked List', descZh: 'HEAD → [ val | next ]', descEn: 'Flattened linked list' },
  { id: 'lcrs', zh: '一般樹轉二元樹', en: 'General Tree (LCRS)', descZh: '長子右兄弟 4 步驟轉換', descEn: '4-step LCRS conversion' },
] as const;

const GRAPH_SUB_OPTIONS = [
  { id: 'bfs', zh: '無向連通圖', en: 'Undirected Graph', descZh: 'BFS / DFS 走訪探索', descEn: 'BFS / DFS traversal' },
  { id: 'dijkstra', zh: '有向加權圖', en: 'Weighted Directed', descZh: 'Dijkstra 最短路徑', descEn: 'Dijkstra shortest path' },
  { id: 'prim', zh: '最小生成樹', en: 'Minimum Spanning Tree', descZh: 'Prim / Kruskal 演算法', descEn: 'Prim / Kruskal MST' },
] as const;

export function PaneEmptyPicker({ locale, paneNumber, onSelect }: PaneEmptyPickerProps) {
  const { uiSkin } = usePreferences();
  const isClassic = uiSkin === 'default';
  const isEn = locale === 'en';
  const [expanded, setExpanded] = useState<CategoryKey>(null);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50/90 p-6 dark:bg-slate-950">
      <div className="w-full max-w-lg text-center">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
          {isEn ? `View ${paneNumber} · Choose Canvas` : `圖 ${paneNumber}・選擇要開啟的畫布`}
        </p>

        {/* 三顆微液態柔霧玻璃正方形大按鈕（0 Emoji、幾何線框 SVG、與小玻璃膠囊拉開層次） */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => (prev === 'tree-visualizer' ? null : 'tree-visualizer'))}
            className={`liquid-glass-soft group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl p-4 transition ${
              expanded === 'tree-visualizer'
                ? 'border-indigo-500 bg-indigo-50/90 ring-2 ring-indigo-500/70 dark:border-indigo-400 dark:bg-indigo-950/80 dark:ring-indigo-400/90'
                : 'hover:border-slate-300 dark:hover:border-slate-500'
            }`}
          >
            {isClassic ? (
              <span className="text-2xl transition-transform duration-200 group-hover:scale-110">🌳</span>
            ) : (
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-zinc-800 transition-transform duration-200 group-hover:scale-110 dark:text-zinc-100"
              >
                <circle cx="12" cy="5" r="2.5" />
                <circle cx="6" cy="18" r="2.5" />
                <circle cx="18" cy="18" r="2.5" />
                <path d="M10.8 7.2 7.2 15.8M13.2 7.2l3.6 8.6" />
              </svg>
            )}
            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Tree' : '樹狀圖'}
            </span>
            <span className="font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              {isEn ? '4 modes ▾' : '4 種視圖 ▾'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => (prev === 'graph-visualizer' ? null : 'graph-visualizer'))}
            className={`liquid-glass-soft group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl p-4 transition ${
              expanded === 'graph-visualizer'
                ? 'border-indigo-500 bg-indigo-50/90 ring-2 ring-indigo-500/70 dark:border-indigo-400 dark:bg-indigo-950/80 dark:ring-indigo-400/90'
                : 'hover:border-slate-300 dark:hover:border-slate-500'
            }`}
          >
            {isClassic ? (
              <span className="text-2xl transition-transform duration-200 group-hover:scale-110">🕸️</span>
            ) : (
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-zinc-800 transition-transform duration-200 group-hover:scale-110 dark:text-zinc-100"
              >
                <circle cx="6" cy="6" r="2.3" />
                <circle cx="18" cy="7" r="2.3" />
                <circle cx="7" cy="18" r="2.3" />
                <circle cx="17" cy="17" r="2.3" />
                <path d="M8.2 6.2 15.7 6.8M6.2 8.3 6.8 15.7M17.8 9.3 17.2 14.7M9.3 17.8 14.7 17.2M8 7.8l7.4 7.6" />
              </svg>
            )}
            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Graph' : '圖論'}
            </span>
            <span className="font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              {isEn ? '3 modes ▾' : '3 種模式 ▾'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelect('free-tree')}
            className="liquid-glass-soft group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl p-4"
          >
            {isClassic ? (
              <span className="text-2xl transition-transform duration-200 group-hover:scale-110">✨</span>
            ) : (
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-zinc-800 transition-transform duration-200 group-hover:scale-110 dark:text-zinc-100"
              >
                <circle cx="12" cy="5" r="2.3" />
                <circle cx="5" cy="17" r="2.2" />
                <circle cx="12" cy="18" r="2.2" />
                <circle cx="19" cy="17" r="2.2" />
                <path d="M10.6 7 6.4 15M12 7.3v8.5M13.4 7l4.2 8" />
              </svg>
            )}
            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Free Tree' : '自由樹'}
            </span>
            <span className="font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              {isEn ? 'Open →' : '直接進入 →'}
            </span>
          </button>
        </div>

        {/* 細項選擇抽屜卡片（帶彈簧縮放進場） */}
        {expanded === 'tree-visualizer' ? (
          <div className="animate-modal-spring mt-4 grid grid-cols-2 gap-2 text-left">
            {TREE_SUB_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect('tree-visualizer', opt.id)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-indigo-400 hover:bg-indigo-50/70 dark:border-slate-600 dark:bg-slate-800/95 dark:hover:border-indigo-400 dark:hover:bg-indigo-950/75"
              >
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isEn ? opt.en : opt.zh}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-300">
                  {isEn ? opt.descEn : opt.descZh}
                </p>
              </button>
            ))}
          </div>
        ) : expanded === 'graph-visualizer' ? (
          <div className="mt-4 grid grid-cols-3 gap-2 text-left">
            {GRAPH_SUB_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect('graph-visualizer', opt.id)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-indigo-400 hover:bg-indigo-50/70 dark:border-slate-600 dark:bg-slate-800/95 dark:hover:border-indigo-400 dark:hover:bg-indigo-950/75"
              >
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isEn ? opt.en : opt.zh}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {isEn ? opt.descEn : opt.descZh}
                </p>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
