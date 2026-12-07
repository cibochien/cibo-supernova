import { useState } from 'react';
import type { Locale } from './i18n';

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
  const isEn = locale === 'en';
  const [expanded, setExpanded] = useState<CategoryKey>(null);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50/90 p-6 dark:bg-slate-950">
      <div className="w-full max-w-lg text-center">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
          {isEn ? `View ${paneNumber} · Choose Canvas` : `圖 ${paneNumber}・選擇要開啟的畫布`}
        </p>

        {/* 三顆正方形圓角大按鈕：樹狀 / 圖論 / 自由樹 */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => (prev === 'tree-visualizer' ? null : 'tree-visualizer'))}
            className={`group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
              expanded === 'tree-visualizer'
                ? 'border-indigo-400 bg-indigo-50/80 text-indigo-900 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            <span className="text-2xl transition-transform duration-200 group-hover:scale-110">🌳</span>
            <span className="text-xs font-extrabold">{isEn ? 'Tree' : '樹狀圖'}</span>
            <span className="text-[10px] font-medium text-slate-400">
              {isEn ? '4 modes ▾' : '4 種視圖 ▾'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => (prev === 'graph-visualizer' ? null : 'graph-visualizer'))}
            className={`group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
              expanded === 'graph-visualizer'
                ? 'border-indigo-400 bg-indigo-50/80 text-indigo-900 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            <span className="text-2xl transition-transform duration-200 group-hover:scale-110">🕸️</span>
            <span className="text-xs font-extrabold">{isEn ? 'Graph' : '圖論'}</span>
            <span className="text-[10px] font-medium text-slate-400">
              {isEn ? '3 modes ▾' : '3 種模式 ▾'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelect('free-tree')}
            className="group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-50/50 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500"
          >
            <span className="text-2xl transition-transform duration-200 group-hover:scale-110">✨</span>
            <span className="text-xs font-extrabold">{isEn ? 'Free Tree' : '自由樹'}</span>
            <span className="text-[10px] font-medium text-slate-400">
              {isEn ? 'Open now →' : '直接進入 →'}
            </span>
          </button>
        </div>

        {/* 細項選擇抽屜卡片 */}
        {expanded === 'tree-visualizer' ? (
          <div className="mt-4 grid grid-cols-2 gap-2 text-left">
            {TREE_SUB_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect('tree-visualizer', opt.id)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500"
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
        ) : expanded === 'graph-visualizer' ? (
          <div className="mt-4 grid grid-cols-3 gap-2 text-left">
            {GRAPH_SUB_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect('graph-visualizer', opt.id)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500"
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
