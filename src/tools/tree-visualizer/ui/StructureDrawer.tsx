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

  if (!open) {
    return (
      <aside className="flex w-10 shrink-0 flex-col items-center border-l border-slate-200 bg-white py-3">
        <button
          type="button"
          onClick={onToggleOpen}
          title={isEn ? 'Expand structure drawer' : '展開結構切換側邊欄'}
          className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50"
        >
          ◀
        </button>
        <span
          className="mt-3 text-[11px] font-bold tracking-widest text-slate-400"
          style={{ writingMode: 'vertical-rl' }}
        >
          {isEn ? 'VIEWS' : '結構切換'}
        </span>
      </aside>
    );
  }

  return (
    <aside className="absolute inset-y-0 right-0 z-30 flex w-56 max-w-[85vw] shrink-0 flex-col border-l border-slate-200 bg-white shadow-xl lg:static lg:z-auto lg:w-52 lg:shadow-none">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5">
        <span className="text-xs font-bold text-slate-800">
          {isEn ? 'Structure & Views' : '結構與視圖切換'}
        </span>
        <button
          type="button"
          onClick={onToggleOpen}
          title={isEn ? 'Collapse drawer' : '收合側邊欄'}
          className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
        >
          ▶
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
        <p className="text-[11px] font-semibold text-slate-400">
          {isEn ? 'Canvas View' : '畫布呈現方式'}
        </p>

        <button
          type="button"
          onClick={onSelectTree}
          className={`w-full rounded-lg border px-3 py-2 text-left transition ${
            viewMode === 'tree'
              ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="font-bold">{isEn ? 'Standard Tree' : '標準樹狀圖'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">
            {isEn ? 'Circular nodes · Hover info & path' : '圓形節點・Hover 定義與路徑'}
          </div>
        </button>

        <button
          type="button"
          onClick={onSelectLinkedPointers}
          className={`w-full rounded-lg border px-3 py-2 text-left transition ${
            viewMode === 'linked-list' && linkedSubMode === 'binary-pointers'
              ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="font-bold">{isEn ? 'Binary Tree Pointers' : '二元樹指標圖'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">
            {isEn ? '[ L | val | R ] pointer arrows' : '[ L | val | R ] 真實箭頭'}
          </div>
        </button>

        <button
          type="button"
          onClick={onSelectSinglyList}
          className={`w-full rounded-lg border px-3 py-2 text-left transition ${
            viewMode === 'linked-list' && linkedSubMode === 'singly-flattened'
              ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="font-bold">{isEn ? 'Singly Linked List' : '單向鏈結串列圖'}</div>
          <div className="mt-0.5 text-[10px] opacity-75">HEAD → [val|next] → NULL</div>
        </button>

        <button
          type="button"
          onClick={onSelectLcrs}
          className={`w-full rounded-lg border px-3 py-2 text-left transition ${
            viewMode === 'lcrs'
              ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
    </aside>
  );
}
