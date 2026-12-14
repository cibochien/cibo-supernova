import { useMemo, useState } from 'react';
import { AutoDemoStage } from './AutoDemoStage';
import {
  GLOSSARY_ENTRIES,
  type GlossaryEntry,
  type GlossaryToolId,
  type ManualTabTarget,
} from './glossaryData';
import { GlossaryMiniSvg } from './GlossaryMiniSvg';

interface GlossarySandboxPanelProps {
  readonly isEn: boolean;
  readonly activeToolId?: string;
  readonly onJumpToManualTab: (tab: ManualTabTarget) => void;
  readonly onJumpToTool?: (toolId: string) => void;
}

const TOOL_FILTERS: ReadonlyArray<{
  readonly id: 'all' | GlossaryToolId;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'all', zh: '全部', en: 'All' },
  { id: 'tree-visualizer', zh: '二元樹', en: 'Binary Tree' },
  { id: 'free-tree', zh: '自由樹', en: 'Free Tree' },
  { id: 'graph-visualizer', zh: '圖論', en: 'Graph' },
  { id: 'app-simulator', zh: '應用模擬', en: 'App Sim' },
];

function resolveInitialFilter(activeToolId?: string): 'all' | GlossaryToolId {
  if (
    activeToolId === 'tree-visualizer' ||
    activeToolId === 'free-tree' ||
    activeToolId === 'graph-visualizer' ||
    activeToolId === 'app-simulator'
  ) {
    return activeToolId;
  }
  return 'all';
}

export function GlossarySandboxPanel({
  isEn,
  activeToolId,
  onJumpToManualTab,
  onJumpToTool,
}: GlossarySandboxPanelProps) {
  const [toolFilter, setToolFilter] = useState<'all' | GlossaryToolId>(() =>
    resolveInitialFilter(activeToolId),
  );
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<GlossaryEntry | null>(null);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (toolFilter !== 'all' && entry.toolId !== toolFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.titleZh.toLowerCase().includes(q) ||
        entry.titleEn.toLowerCase().includes(q) ||
        entry.summaryZh.toLowerCase().includes(q) ||
        entry.summaryEn.toLowerCase().includes(q) ||
        entry.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    });
  }, [query, toolFilter]);

  if (selected) {
    return (
      <div className="cbs-modal-sheet-enter space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isEn ? '← Back to Glossary' : '← 返回名詞列表'}
          </button>
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {selected.complexity}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {isEn ? selected.titleEn : selected.titleZh}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {isEn ? selected.summaryEn : selected.summaryZh}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {isEn ? selected.detailEn : selected.detailZh}
          </p>
        </div>

        <AutoDemoStage key={selected.id} toolId={selected.toolId} isEn={isEn} />

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onJumpToManualTab(selected.manualTab)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isEn ? 'View Related Manual Section' : '跳至對應說明章節'}
          </button>
          {onJumpToTool ? (
            <button
              type="button"
              onClick={() => onJumpToTool(selected.toolId)}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              {isEn ? 'Open Corresponding Tool ↗' : '前往對應工具 ↗'}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isEn ? 'Search terms (e.g. BST, Heap, Dijkstra)...' : '搜尋名詞（如 BST、堆積、最短路徑）...'}
          className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <div className="flex flex-wrap gap-1">
          {TOOL_FILTERS.map((f) => {
            const active = toolFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setToolFilter(f.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {isEn ? f.en : f.zh}
              </button>
            );
          })}
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">
          {isEn ? 'No matching terms found.' : '找不到符合關鍵字的名詞定義。'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filteredEntries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelected(entry)}
              className="group flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-white hover:shadow-md dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-400 dark:hover:bg-slate-800"
            >
              <div className="w-full rounded-lg bg-white/90 p-1.5 dark:bg-slate-900/70">
                <GlossaryMiniSvg entryId={entry.id} />
              </div>
              <div className="mt-2 flex w-full items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-300">
                  {isEn ? entry.titleEn : entry.titleZh}
                </span>
                <span className="shrink-0 font-mono text-[9px] text-slate-400">
                  {isEn ? 'Details →' : '詳解 →'}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {isEn ? entry.summaryEn : entry.summaryZh}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
