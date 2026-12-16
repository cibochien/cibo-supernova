import { usePreferences } from '../../../shell/preferences';
import type { LinkedSubMode } from './LinkedListView';

interface StructureDrawerProps {
  readonly open: boolean;
  readonly onToggleOpen: () => void;
  readonly viewMode: 'tree' | 'linked-list' | 'lcrs';
  readonly linkedSubMode: LinkedSubMode;
  readonly showHeapStrip: boolean;
  readonly showClassifier: boolean;
  readonly onSelectTree: () => void;
  readonly onSelectLinkedPointers: () => void;
  readonly onSelectSinglyList: () => void;
  readonly onSelectLcrs: () => void;
  readonly onToggleHeapStrip: () => void;
  readonly onToggleClassifier: () => void;
}

export function StructureDrawer({
  open,
  onToggleOpen,
  viewMode,
  linkedSubMode,
  showHeapStrip,
  showClassifier,
  onSelectTree,
  onSelectLinkedPointers,
  onSelectSinglyList,
  onSelectLcrs,
  onToggleHeapStrip,
  onToggleClassifier,
}: StructureDrawerProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';

  return (
    <aside
      className={`shrink-0 overflow-hidden border-l border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 ${
        open
          ? 'cbs-diamond-surface cbs-slide-in-right absolute inset-y-0 right-0 z-30 flex w-56 max-w-[85vw] flex-col shadow-xl lg:static lg:z-auto lg:w-52 lg:shadow-none'
          : 'flex w-10 flex-col items-center py-3'
      }`}
    >
      {!open ? (
        <>
          <button
            type="button"
            data-demo-id="structure-drawer-expand"
            onClick={onToggleOpen}
            title={isEn ? 'Expand structure drawer' : '展開結構切換側邊欄'}
            className="btn-craft-linear rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            ◀
          </button>
          <span
            className="mt-3 text-[11px] font-bold tracking-widest text-slate-400"
            style={{ writingMode: 'vertical-rl' }}
          >
            {isEn ? 'VIEWS' : '結構切換'}
          </span>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <span className="whitespace-nowrap text-xs font-bold text-slate-800 dark:text-slate-100">
              {isEn ? 'Structure & Views' : '結構與視圖切換'}
            </span>
            <button
              type="button"
              onClick={onToggleOpen}
              title={isEn ? 'Collapse drawer' : '收合側邊欄'}
              className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              ▶
            </button>
          </div>

      <div data-sound-layer="tab" className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
        <p className="text-[11px] font-semibold text-zinc-400">
          {isEn ? 'Canvas View' : '畫布呈現方式'}
        </p>

        <button
          type="button"
          data-demo-id="view-standard-tree"
          onClick={onSelectTree}
          className={`btn-craft-linear w-full rounded-xl border px-3 py-2 text-left ${
            viewMode === 'tree'
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800'
          }`}
        >
          <div className="font-bold">{isEn ? 'Standard Tree' : '標準樹狀圖'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">
            {isEn ? 'Circular nodes · Hover info & path' : '圓形節點・Hover 定義與路徑'}
          </div>
        </button>

        <button
          type="button"
          data-demo-id="view-linked-pointers"
          onClick={onSelectLinkedPointers}
          className={`btn-craft-linear w-full rounded-xl border px-3 py-2 text-left ${
            viewMode === 'linked-list' && linkedSubMode === 'binary-pointers'
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800'
          }`}
        >
          <div className="font-bold">{isEn ? 'Binary Tree Pointers' : '二元樹指標圖'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">
            {isEn ? '[ L | val | R ] pointer arrows' : '[ L | val | R ] 真實箭頭'}
          </div>
        </button>

        <button
          type="button"
          data-demo-id="view-singly-list"
          onClick={onSelectSinglyList}
          className={`btn-craft-linear w-full rounded-xl border px-3 py-2 text-left ${
            viewMode === 'linked-list' && linkedSubMode === 'singly-flattened'
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800'
          }`}
        >
          <div className="font-bold">{isEn ? 'Singly Linked List' : '單向鏈結串列圖'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">HEAD → [val|next] → NULL</div>
        </button>

        <button
          type="button"
          data-demo-id="view-lcrs"
          onClick={onSelectLcrs}
          className={`btn-craft-linear w-full rounded-xl border px-3 py-2 text-left ${
            viewMode === 'lcrs'
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800'
          }`}
        >
          <div className="font-bold">{isEn ? 'General Tree → Binary' : '一般樹轉二元樹'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">
            {isEn ? 'LCRS 4-step conversion' : '左子右兄弟 (LCRS) 4 步驟動畫'}
          </div>
        </button>

        <div className="space-y-1.5 pt-2">
          <p className="mb-1.5 text-[11px] font-semibold text-slate-400">
            {isEn ? 'Diagnostics & Helpers' : '輔助結構與診斷面板'}
          </p>
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 select-none hover:bg-slate-100">
            <span className="font-semibold text-slate-700">
              {isEn ? 'Heap Array & Check' : '堆積陣列與判定'}
            </span>
            <input
              type="checkbox"
              checked={showHeapStrip}
              onChange={onToggleHeapStrip}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 select-none hover:bg-slate-100">
            <div>
              <div className="font-semibold text-slate-700">
                {isEn ? 'Tree Classifier' : '樹型診斷判定'}
              </div>
              <div className="text-[10px] text-slate-500">
                {isEn ? 'Complete / Full / Perfect / Balanced / Skewed' : '完整 / 完滿 / 滿 / 平衡 / 斜樹'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={showClassifier}
              onChange={onToggleClassifier}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
          </label>
        </div>
      </div>
        </>
      )}
    </aside>
  );
}
