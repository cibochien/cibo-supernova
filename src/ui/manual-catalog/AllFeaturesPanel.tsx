import { useMemo, useState } from 'react';
import {
  FEATURE_CATALOG,
  type FeatureCatalogItem,
  type FeatureCategory,
} from './featureCatalogData';
import { FEATURE_CATALOG_EXTRA } from './featureCatalogExtra';
import { FeatureOpDiagram } from './FeatureOpDiagram';

const ALL_FEATURES: readonly FeatureCatalogItem[] = [...FEATURE_CATALOG, ...FEATURE_CATALOG_EXTRA];

interface AllFeaturesPanelProps {
  readonly isEn: boolean;
  readonly onLocateFeature: (item: FeatureCatalogItem) => void;
}

const CATEGORIES: ReadonlyArray<{
  readonly id: FeatureCategory;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'all', zh: '全部功能', en: 'All' },
  { id: 'tree', zh: '二元樹', en: 'Binary Tree' },
  { id: 'free-tree', zh: '自由樹', en: 'Free Tree' },
  { id: 'graph', zh: '圖論', en: 'Graph' },
  { id: 'code-tutorial', zh: '程式教學', en: 'Code Lab' },
  { id: 'app-sim', zh: '應用模擬', en: 'App Sim' },
  { id: 'workspace', zh: '視窗與外觀', en: 'Workspace' },
];

export function AllFeaturesPanel({ isEn, onLocateFeature }: AllFeaturesPanelProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FeatureCategory>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_FEATURES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      const haystack = [
        item.titleZh,
        item.titleEn,
        item.summaryZh,
        item.summaryEn,
        ...item.stepsZh,
        ...item.stepsEn,
        ...item.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, query]);

  return (
    <div className="space-y-3">
      {/* 搜尋框 + 命中計數 */}
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-slate-400"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7.5" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            isEn
              ? 'Search any feature, algorithm, or shortcut (e.g. Sollin, C struct, LCRS, Demo, ⌘K)...'
              : '搜尋任何功能、演算法或快捷鍵（例：Sollin、C 語言、LCRS、實機演示、Huffman、⌘K）...'
          }
          className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          >
            ✕
          </button>
        ) : null}
        <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-400">
          {filtered.length}/{ALL_FEATURES.length}
        </span>
      </div>

      {/* 分類篩選 */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
              category === cat.id
                ? 'border-indigo-500 bg-indigo-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {isEn ? cat.en : cat.zh}
          </button>
        ))}
      </div>

      {/* 全功能操作圖文卡清單 */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {isEn ? 'No matching features found. Try another keyword.' : '找不到相符功能，請換個關鍵字試試。'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition hover:border-indigo-300 sm:flex-row sm:items-start dark:border-slate-700/80 dark:bg-slate-900/70 dark:hover:border-indigo-500/60"
            >
              <FeatureOpDiagram kind={item.diagram} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      {isEn ? item.titleEn : item.titleZh}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {isEn ? item.summaryEn : item.summaryZh}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLocateFeature(item)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-200"
                  >
                    {isEn ? 'Locate →' : '前往定位 →'}
                  </button>
                </div>
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                  {(isEn ? item.stepsEn : item.stepsZh).map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
