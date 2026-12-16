import { useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import type { HeapKind } from '../logic/types';

export type MutateTargetMode = 'bst' | 'max-heap' | 'min-heap' | 'linked-list';

interface MutatePanelProps {
  readonly targetMode: MutateTargetMode;
  readonly onTargetModeChange: (mode: MutateTargetMode) => void;
  readonly activeNote: string | null;
  readonly hasMixedTypes: boolean;
  readonly nodeCount: number;
  readonly onBstInsert: (value: string) => void;
  readonly onBstDelete: (value: string) => void;
  readonly onHeapPush: (value: string, kind: HeapKind) => void;
  readonly onHeapPop: (kind: HeapKind) => void;
  readonly onConvertHeap: (kind: HeapKind) => void;
  readonly onListInsert: (value: string, pos?: number) => void;
  readonly onListDelete: (value: string) => void;
  readonly hasCustomList: boolean;
  readonly onResetCustomList: () => void;
}

const TARGET_OPTIONS: ReadonlyArray<{ id: MutateTargetMode; labelZh: string; labelEn: string }> = [
  { id: 'bst', labelZh: 'BST 二元搜尋樹', labelEn: 'BST' },
  { id: 'max-heap', labelZh: '最大堆積', labelEn: 'Max-Heap' },
  { id: 'min-heap', labelZh: '最小堆積', labelEn: 'Min-Heap' },
  { id: 'linked-list', labelZh: '單向鏈結串列', labelEn: 'Singly List' },
];

export function MutatePanel({
  targetMode,
  onTargetModeChange,
  activeNote,
  hasMixedTypes,
  nodeCount,
  onBstInsert,
  onBstDelete,
  onHeapPush,
  onHeapPop,
  onConvertHeap,
  onListInsert,
  onListDelete,
  hasCustomList,
  onResetCustomList,
}: MutatePanelProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [valueInput, setValueInput] = useState<string>('');
  const [posInput, setPosInput] = useState<string>('');

  const isHeap = targetMode === 'max-heap' || targetMode === 'min-heap';
  const heapKind: HeapKind = targetMode === 'min-heap' ? 'min' : 'max';

  const handleInsert = () => {
    const trimmed = valueInput.trim();
    if (!trimmed) {
      return;
    }
    if (targetMode === 'bst') {
      onBstInsert(trimmed);
    } else if (isHeap) {
      onHeapPush(trimmed, heapKind);
    } else {
      const parsedPos = posInput.trim() === '' ? undefined : Number(posInput.trim());
      onListInsert(trimmed, parsedPos);
    }
    setValueInput('');
    setPosInput('');
  };

  const handleDelete = () => {
    if (isHeap) {
      onHeapPop(heapKind);
      return;
    }
    const trimmed = valueInput.trim();
    if (!trimmed) {
      return;
    }
    if (targetMode === 'bst') {
      onBstDelete(trimmed);
    } else {
      onListDelete(trimmed);
    }
    setValueInput('');
  };

  return (
    <div className="border-b border-slate-200 bg-white px-4 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        {/* 操作對象切換 */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {TARGET_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-demo-id={`mutate-target-${opt.id}`}
              onClick={() => onTargetModeChange(opt.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                targetMode === opt.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {isEn ? opt.labelEn : opt.labelZh}
            </button>
          ))}
        </div>

        {/* 統一輸入與插入／刪除按鈕 */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleInsert();
          }}
          className="flex flex-wrap items-center gap-1.5"
        >
          <input
            type="text"
            data-demo-id="mutate-value-input"
            value={valueInput}
            onChange={(event) => setValueInput(event.target.value)}
            placeholder={isEn ? 'Node value...' : '輸入節點值...'}
            className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
          />

          {targetMode === 'linked-list' ? (
            <input
              type="number"
              min={0}
              value={posInput}
              onChange={(event) => setPosInput(event.target.value)}
              placeholder={isEn ? 'Index (tail)' : '索引(預設尾)'}
              className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          ) : null}

          <button
            type="submit"
            data-demo-id="mutate-insert-btn"
            disabled={valueInput.trim().length === 0}
            className="btn-craft-linear rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-1 text-xs font-semibold text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
          >
            {isHeap
              ? isEn
                ? '+ Push (Sift Up)'
                : '+ 插入上浮 (Push)'
              : isEn
                ? '+ Insert'
                : '+ 插入節點'}
          </button>

          <button
            type="button"
            data-sound-layer="danger"
            disabled={isHeap ? nodeCount === 0 : valueInput.trim().length === 0}
            onClick={handleDelete}
            className="btn-craft-linear rounded-lg border border-rose-600 bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isHeap
              ? isEn
                ? '− Pop Root (Sift Down)'
                : '− 刪除頂端下沉 (Pop)'
              : isEn
                ? '− Delete'
                : '− 刪除節點'}
          </button>
        </form>

        {/* 堆積專用：一鍵整樹建堆 */}
        {isHeap ? (
          <button
            type="button"
            data-demo-id="mutate-convert-heap-btn"
            disabled={nodeCount === 0}
            onClick={() => onConvertHeap(heapKind)}
            className="btn-craft-swiss rounded-lg border border-zinc-900 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-200 dark:text-zinc-100 dark:hover:text-zinc-950"
          >
            <span className="relative z-10">
              {heapKind === 'max'
                ? isEn
                  ? 'Animate Build Max-Heap'
                  : '整樹轉最大堆積動畫'
                : isEn
                  ? 'Animate Build Min-Heap'
                  : '整樹轉最小堆積動畫'}
            </span>
          </button>
        ) : null}

        {targetMode === 'linked-list' && hasCustomList ? (
          <button
            type="button"
            onClick={onResetCustomList}
            className="btn-craft-linear rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {isEn ? 'Reset to Tree List' : '重設回樹狀串列'}
          </button>
        ) : null}
      </div>

      {/* 即時動畫步驟說明與混用提示 */}
      {activeNote || (hasMixedTypes && targetMode !== 'linked-list') ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {activeNote ? (
            <span className="rounded-md bg-pink-50 px-2.5 py-1 text-[11px] font-semibold text-pink-800 ring-1 ring-pink-200">
              {activeNote}
            </span>
          ) : null}
          {hasMixedTypes && targetMode !== 'linked-list' ? (
            <span className="rounded-md bg-amber-50 px-2.5 py-1 text-[11px] text-amber-800 ring-1 ring-amber-200">
              {isEn
                ? 'Note: Mixed numbers & text use numeric comparison first, then lexicographical order.'
                : '提示：目前同時混用數字與文字，比大小採「純數字優先、文字字典序」。'}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
