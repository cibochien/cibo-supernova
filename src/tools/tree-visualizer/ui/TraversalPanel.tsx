import { usePreferences } from '../../../shell/preferences';
import type {
  NestedTraversalToken,
  SearchMode,
  TraversalOrder,
  TraversalRole,
} from '../logic/types';

export interface PlaybackSequenceItem {
  readonly nodeId: string;
  readonly value: string;
  readonly stepIndex: number;
  readonly matched?: boolean;
  readonly note?: string;
  readonly role?: TraversalRole;
  readonly depth?: number;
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
  readonly searchNotFound?: boolean;
  readonly steps: readonly PlaybackSequenceItem[];
  readonly currentStep: number;
  readonly classifyColors: boolean;
  readonly onToggleClassifyColors: () => void;
  readonly autoFocusSubtree: boolean;
  readonly onToggleAutoFocusSubtree: () => void;
  readonly nestedTokens?: readonly NestedTraversalToken[];
  readonly focusRoleMap?: ReadonlyMap<string, TraversalRole>;
  readonly focusNodeLabel?: string | null;
  readonly isSubtreeFocused?: boolean;
  readonly isPinnedFocus?: boolean;
  readonly onClearPinnedFocus?: () => void;
  readonly onSelectFocusNode?: (nodeId: string) => void;
}

const ORDER_OPTIONS: ReadonlyArray<{ value: TraversalOrder; labelZh: string; labelEn: string }> = [
  { value: 'preorder', labelZh: '前序 (NLR)', labelEn: 'Pre (NLR)' },
  { value: 'inorder', labelZh: '中序 (LNR)', labelEn: 'In (LNR)' },
  { value: 'postorder', labelZh: '後序 (LRN)', labelEn: 'Post (LRN)' },
  { value: 'levelorder', labelZh: '層序 (Level)', labelEn: 'Level (BFS)' },
];

const SEARCH_MODE_OPTIONS: ReadonlyArray<{ value: SearchMode; labelZh: string; labelEn: string }> = [
  { value: 'bst', labelZh: 'BST 比較搜尋', labelEn: 'BST Search' },
  { value: 'bfs', labelZh: 'BFS 層序搜尋', labelEn: 'BFS Search' },
  { value: 'dfs', labelZh: 'DFS 深度搜尋', labelEn: 'DFS Search' },
];

const ROLE_CHIP_STYLES: Record<TraversalRole, { readonly idle: string; readonly active: string }> = {
  N: {
    idle: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-amber-700',
    active: 'bg-amber-500 text-white ring-2 ring-amber-300 shadow-sm',
  },
  L: {
    idle: 'bg-sky-100 text-sky-900 ring-1 ring-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:ring-sky-700',
    active: 'bg-sky-600 text-white ring-2 ring-sky-300 shadow-sm',
  },
  R: {
    idle: 'bg-violet-100 text-violet-900 ring-1 ring-violet-300 dark:bg-violet-950/70 dark:text-violet-200 dark:ring-violet-700',
    active: 'bg-violet-600 text-white ring-2 ring-violet-300 shadow-sm',
  },
};

const LEVEL_CHIP_PALETTE: ReadonlyArray<{ readonly idle: string; readonly active: string }> = [
  ROLE_CHIP_STYLES.N,
  ROLE_CHIP_STYLES.L,
  ROLE_CHIP_STYLES.R,
  {
    idle: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:ring-emerald-700',
    active: 'bg-emerald-600 text-white ring-2 ring-emerald-300 shadow-sm',
  },
  {
    idle: 'bg-rose-100 text-rose-900 ring-1 ring-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:ring-rose-700',
    active: 'bg-rose-600 text-white ring-2 ring-rose-300 shadow-sm',
  },
];

function resolveChipStyle(
  step: PlaybackSequenceItem,
  isActive: boolean,
  classifyActive: boolean,
  order: TraversalOrder,
): { readonly className: string; readonly badge: string | null } {
  if (step.matched) {
    return { className: 'bg-sky-600 text-white shadow-sm', badge: null };
  }
  if (classifyActive) {
    if (order === 'levelorder') {
      const depth = step.depth ?? 0;
      const palette = LEVEL_CHIP_PALETTE[depth % LEVEL_CHIP_PALETTE.length] ?? ROLE_CHIP_STYLES.N;
      return { className: isActive ? palette.active : palette.idle, badge: `L${depth}` };
    }
    const role = step.role ?? 'N';
    const palette = ROLE_CHIP_STYLES[role];
    return { className: isActive ? palette.active : palette.idle, badge: role };
  }
  return {
    className: isActive
      ? 'bg-emerald-600 text-white shadow-sm'
      : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:ring-emerald-800',
    badge: null,
  };
}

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
  searchNotFound = false,
  steps,
  currentStep,
  classifyColors,
  onToggleClassifyColors,
  autoFocusSubtree,
  onToggleAutoFocusSubtree,
  nestedTokens,
  focusRoleMap,
  focusNodeLabel,
  isSubtreeFocused = false,
  isPinnedFocus = false,
  onClearPinnedFocus,
  onSelectFocusNode,
}: TraversalPanelProps) {
  const { locale, uiSkin } = usePreferences();
  const isEn = locale === 'en';
  const hasSteps = steps.length > 0;
  const visibleSequence = currentStep >= 0 ? steps.slice(0, currentStep + 1) : [];
  const currentItem = currentStep >= 0 ? steps[currentStep] : undefined;
  const classifyActive = activeMode === 'traversal' && classifyColors;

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
                data-demo-id={`traversal-order-${opt.value}`}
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

        {/* NLR / 層級 分類著色開關（僅走訪模式顯示） */}
        {activeMode === 'traversal' ? (
          <button
            type="button"
            role="switch"
            data-demo-id="traversal-nlr-toggle"
            aria-checked={classifyColors}
            onClick={onToggleClassifyColors}
            title={
              order === 'levelorder'
                ? isEn
                  ? 'Color-code traversal chips by tree level (L0, L1, L2…)'
                  : '依層級（L0、L1、L2…）以不同顏色分類標示走訪序列'
                : isEn
                  ? 'Color-code traversal chips into N (Root), L (Left), R (Right)'
                  : '將走訪序列依 N（根）、L（左子樹）、R（右子樹）分類著色標示'
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              classifyColors
                ? 'border-violet-500 bg-violet-50 text-violet-900 shadow-sm dark:border-violet-400 dark:bg-violet-950/60 dark:text-violet-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              <span className="h-2 w-2 rounded-full bg-violet-500" />
            </span>
            <span>
              {order === 'levelorder'
                ? isEn
                  ? 'Level Color'
                  : '層級著色'
                : isEn
                  ? 'NLR Color'
                  : 'NLR 分類著色'}
            </span>
          </button>
        ) : null}

        {/* 方案 C：動畫動態聚焦當前子樹開關（僅 NLR 著色開啟且非層序時顯示） */}
        {activeMode === 'traversal' && classifyColors && order !== 'levelorder' ? (
          <button
            type="button"
            data-demo-id="traversal-dynamic-focus-toggle"
            role="switch"
            aria-checked={autoFocusSubtree}
            onClick={onToggleAutoFocusSubtree}
            title={
              isEn
                ? 'Automatically shift N/L/R focus to the active subtree during playback'
                : '播放動畫時自動跟隨當前子樹切換焦點 N / L / R'
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
              autoFocusSubtree
                ? 'border-amber-500 bg-amber-50 text-amber-900 shadow-sm dark:border-amber-400 dark:bg-amber-950/60 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {uiSkin === 'default' ? (
              <span aria-hidden="true">🎯</span>
            ) : (
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <circle cx="8" cy="8" r="5.5" />
                <circle cx="8" cy="8" r="2.2" />
                <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" />
              </svg>
            )}
            <span>{isEn ? 'Auto Subtree' : '動態聚焦子樹'}</span>
          </button>
        ) : null}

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
            data-demo-id="traversal-search-input"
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
            data-demo-id="traversal-search-submit"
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

        {classifyActive ? (
          <span className="mr-1 inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold dark:border-slate-700 dark:bg-slate-800">
            {order === 'levelorder' ? (
              <>
                <span className="text-amber-700 dark:text-amber-300">L0</span>
                <span className="text-sky-700 dark:text-sky-300">L1</span>
                <span className="text-violet-700 dark:text-violet-300">L2</span>
                <span className="text-emerald-700 dark:text-emerald-300">L3…</span>
              </>
            ) : (
              <>
                <span className="text-amber-700 dark:text-amber-300">
                  {isEn ? 'N Root' : 'N 根'}
                </span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-sky-700 dark:text-sky-300">
                  {isEn ? 'L Left' : 'L 左子樹'}
                </span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-violet-700 dark:text-violet-300">
                  {isEn ? 'R Right' : 'R 右子樹'}
                </span>
                {focusNodeLabel ? (
                  <>
                    <span className="text-slate-300 dark:text-slate-600">|</span>
                    <span className="text-slate-700 dark:text-slate-200">
                      {isEn ? `Focus: ${focusNodeLabel}` : `焦點：${focusNodeLabel}`}
                    </span>
                    {isPinnedFocus && onClearPinnedFocus ? (
                      <button
                        type="button"
                        onClick={onClearPinnedFocus}
                        className="ml-0.5 rounded bg-slate-200 px-1 text-[9px] text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200"
                        title={isEn ? 'Reset focus to root' : '回到總根'}
                      >
                        ×
                      </button>
                    ) : null}
                  </>
                ) : null}
              </>
            )}
          </span>
        ) : null}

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
        ) : classifyActive && order !== 'levelorder' && nestedTokens ? (
          nestedTokens.map((token, idx) => {
            if (token.kind === 'open' || token.kind === 'close') {
              const bracketColor =
                token.role === 'L'
                  ? 'text-sky-500 dark:text-sky-400'
                  : token.role === 'R'
                    ? 'text-violet-500 dark:text-violet-400'
                    : 'text-amber-500 dark:text-amber-400';
              return (
                <span
                  key={token.key}
                  aria-hidden="true"
                  className={`shrink-0 font-mono text-sm font-black ${bracketColor}`}
                >
                  {token.kind === 'open' ? '[' : ']'}
                </span>
              );
            }
            const isActive = token.stepIndex === currentStep;
            const inFocus = !isSubtreeFocused || Boolean(focusRoleMap?.has(token.nodeId));
            const palette = ROLE_CHIP_STYLES[token.role];
            const prevToken = idx > 0 ? nestedTokens[idx - 1] : undefined;
            const showArrow = prevToken !== undefined && prevToken.kind !== 'open';
            return (
              <span key={token.key} className="inline-flex shrink-0 items-center gap-1">
                {showArrow ? (
                  <span className="font-bold text-slate-400" aria-hidden="true">
                    →
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => onSelectFocusNode?.(token.nodeId)}
                  title={
                    isEn
                      ? `Click to inspect ${token.value}'s subtree N/L/R on canvas`
                      : `點擊展開「${token.value}」的子樹 NLR 並同步顯示於畫布`
                  }
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold transition hover:scale-105 ${
                    inFocus
                      ? isActive
                        ? palette.active
                        : palette.idle
                      : 'bg-slate-100 text-slate-400 opacity-50 hover:opacity-85 dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  {inFocus ? (
                    <span className="text-[9px] font-extrabold opacity-80">{token.role}</span>
                  ) : null}
                  <span>{token.value}</span>
                </button>
              </span>
            );
          })
        ) : (
          visibleSequence.map((step, idx) => {
            const isActive = idx === currentStep;
            const isMissedFinal =
              activeMode === 'search' &&
              searchNotFound &&
              isActive &&
              currentStep === steps.length - 1;
            const style = resolveChipStyle(step, isActive, classifyActive, order);
            const chipClassName = isMissedFinal
              ? 'bg-rose-600 text-white shadow-xs ring-2 ring-rose-300 dark:ring-rose-500/60'
              : style.className;
            return (
              <span
                key={`${step.nodeId}-${step.stepIndex}`}
                className="inline-flex shrink-0 items-center gap-1.5"
              >
                {idx > 0 ? (
                  <span className="font-bold text-slate-400" aria-hidden="true">
                    →
                  </span>
                ) : null}
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${chipClassName}`}
                >
                  {style.badge ? (
                    <span className="text-[9px] font-extrabold opacity-80">{style.badge}</span>
                  ) : null}
                  <span>{step.value}</span>
                </span>
              </span>
            );
          })
        )}

        {(activeMode === 'search' || activeMode === 'mutate') && currentItem?.note ? (
          <span
            className={`ml-2 shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              activeMode === 'search' && searchNotFound && currentStep === steps.length - 1
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-200'
                : 'bg-sky-50 text-sky-800 dark:bg-sky-950/70 dark:text-sky-200'
            }`}
          >
            {currentItem.note}
          </span>
        ) : null}

        {activeMode === 'search' && searchOutcomeText && currentStep === steps.length - 1 ? (
          <span
            className={`ml-1 shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
              searchNotFound
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-700/80 dark:bg-rose-950/80 dark:text-rose-200'
                : 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700/80 dark:bg-emerald-950/80 dark:text-emerald-200'
            }`}
          >
            {searchOutcomeText}
          </span>
        ) : null}
      </div>
    </div>
  );
}
