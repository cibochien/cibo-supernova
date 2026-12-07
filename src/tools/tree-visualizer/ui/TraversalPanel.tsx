import { usePreferences } from '../../../shell/preferences';
import type { SearchMode, TraversalOrder } from '../logic/types';

export interface PlaybackSequenceItem {
  readonly nodeId: string;
  readonly value: string;
  readonly stepIndex: number;
  readonly matched?: boolean;
  readonly note?: string;
}

interface TraversalPanelProps {
  readonly activeMode: 'traversal' | 'search' | 'mutate';
  readonly order: TraversalOrder;
  readonly onOrderChange: (order: TraversalOrder) => void;
  readonly searchQuery: string;
  readonly onSearchQueryChange: (value: string) => void;
  readonly searchMode: SearchMode;
  readonly onSearchModeChange: (mode: SearchMode) => void;
  readonly onStartSearch: () => void;
  readonly searchOutcomeText: string | null;
  readonly steps: readonly PlaybackSequenceItem[];
  readonly currentStep: number;
}

const ORDER_OPTIONS: ReadonlyArray<{ value: TraversalOrder; labelZh: string; labelEn: string }> = [
  { value: 'preorder', labelZh: '前序 (Pre)', labelEn: 'Pre-order' },
  { value: 'inorder', labelZh: '中序 (In)', labelEn: 'In-order' },
  { value: 'postorder', labelZh: '後序 (Post)', labelEn: 'Post-order' },
  { value: 'levelorder', labelZh: '層序 (Level)', labelEn: 'Level-order' },
];

const SEARCH_MODE_OPTIONS: ReadonlyArray<{ value: SearchMode; labelZh: string; labelEn: string }> = [
  { value: 'bst', labelZh: 'BST 比較搜尋', labelEn: 'BST Search' },
  { value: 'bfs', labelZh: 'BFS 層序搜尋', labelEn: 'BFS Search' },
  { value: 'dfs', labelZh: 'DFS 深度搜尋', labelEn: 'DFS Search' },
];

export function TraversalPanel({
  activeMode,
  order,
  onOrderChange,
  searchQuery,
  onSearchQueryChange,
  searchMode,
  onSearchModeChange,
  onStartSearch,
  searchOutcomeText,
  steps,
  currentStep,
}: TraversalPanelProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const hasSteps = steps.length > 0;
  const visibleSequence = currentStep >= 0 ? steps.slice(0, currentStep + 1) : [];
  const currentItem = currentStep >= 0 ? steps[currentStep] : undefined;

  return (
    <div className="border-b border-slate-200 bg-white px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* 走訪模式切換 */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {ORDER_OPTIONS.map((opt) => {
            const active = activeMode === 'traversal' && order === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onOrderChange(opt.value)}
                className={`btn-craft-linear rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  active
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-transparent text-zinc-600 hover:border-zinc-200 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'
                }`}
              >
                {isEn ? opt.labelEn : opt.labelZh}
              </button>
            );
          })}
        </div>

        {/* 搜尋節點控制 */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onStartSearch();
          }}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            placeholder={isEn ? 'Search value...' : '搜尋節點值...'}
            className="w-24 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <select
            aria-label={isEn ? 'Search algorithm' : '搜尋演算法'}
            value={searchMode}
            onChange={(event) => onSearchModeChange(event.target.value as SearchMode)}
            className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
          >
            {SEARCH_MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isEn ? opt.labelEn : opt.labelZh}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={searchQuery.trim().length === 0}
            className="btn-craft-linear rounded-md border border-zinc-900 bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
          >
            {isEn ? 'Search' : '搜尋'}
          </button>
        </form>
      </div>

      {/* 走訪 / 搜尋 / 插入刪除過程序列 */}
      <div className="mt-2 flex items-center gap-1.5 overflow-x-auto py-1 text-xs leading-normal">
        <span className="shrink-0 font-semibold text-slate-500">
          {activeMode === 'search'
            ? isEn
              ? 'Search Trace:'
              : '搜尋過程：'
            : activeMode === 'mutate'
              ? isEn
                ? 'Steps:'
                : '操作步驟：'
              : isEn
                ? 'Traversal:'
                : '走訪序列：'}
        </span>
        {visibleSequence.length === 0 ? (
          <span className="text-slate-400">
            {hasSteps
              ? isEn
                ? 'Click Play or Next to start animation'
                : '點擊「播放」或「下一步」開始動畫'
              : isEn
                ? 'No steps available'
                : '目前無可播放步驟'}
          </span>
        ) : (
          visibleSequence.map((step, idx) => {
            const isActive = idx === currentStep;
            return (
              <span
                key={`${step.nodeId}-${step.stepIndex}`}
                className="inline-flex shrink-0 items-center gap-1.5"
              >
                {idx > 0 ? (
                  <span
                    className="font-bold text-slate-400"
                    aria-hidden="true"
                  >
                    →
                  </span>
                ) : null}
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                    step.matched
                      ? 'bg-sky-600 text-white shadow-sm'
                      : isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  }`}
                >
                  {step.value}
                </span>
              </span>
            );
          })
        )}

        {(activeMode === 'search' || activeMode === 'mutate') && currentItem?.note ? (
          <span className="ml-2 shrink-0 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
            {currentItem.note}
          </span>
        ) : null}

        {activeMode === 'search' && searchOutcomeText && currentStep === steps.length - 1 ? (
          <span className="ml-1 shrink-0 text-[11px] font-bold text-slate-700">
            {searchOutcomeText}
          </span>
        ) : null}
      </div>
    </div>
  );
}
