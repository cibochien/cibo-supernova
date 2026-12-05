import { useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import type { HeapAnalysisResult } from '../logic/types';

interface HeapViewProps {
  readonly analysis: HeapAnalysisResult;
  readonly hasMixedTypes: boolean;
}

export function HeapView({ analysis, hasMixedTypes }: HeapViewProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const hoveredItem =
    hoveredIndex !== null ? (analysis.arrayItems[hoveredIndex] ?? null) : null;

  return (
    <div className="border-t border-slate-200 bg-slate-50/95 px-4 py-2.5 text-xs">
      {/* 上排：Max/Min Heap 判定結果 */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
            analysis.isMaxHeap
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <span className="font-bold">{isEn ? 'Max-Heap' : '最大堆積 (Max-Heap)'}</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              analysis.isMaxHeap
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {analysis.isMaxHeap ? (isEn ? 'Valid' : '符合') : isEn ? 'No' : '不符合'}
          </span>
          <span className="text-[11px] text-slate-500">· {analysis.maxHeapReason}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
            analysis.isMinHeap
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <span className="font-bold">{isEn ? 'Min-Heap' : '最小堆積 (Min-Heap)'}</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              analysis.isMinHeap
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {analysis.isMinHeap ? (isEn ? 'Valid' : '符合') : isEn ? 'No' : '不符合'}
          </span>
          <span className="text-[11px] text-slate-500">· {analysis.minHeapReason}</span>
        </div>

        {hasMixedTypes ? (
          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800 ring-1 ring-amber-200">
            {isEn
              ? 'Mixed numbers & text (numeric first, then lexicographical)'
              : '混用數字與文字（採數值優先＋字典序）'}
          </span>
        ) : null}
      </div>

      {/* 下排：0-based 陣列索引對照列 */}
      {analysis.arrayItems.length > 0 ? (
        <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span className="font-bold text-slate-700">
              {isEn
                ? 'Heap Array Mapping (0-based, hover for parent/children):'
                : '堆積陣列對應（0-based，懸停查看父／子索引）：'}
            </span>
            {hoveredItem ? (
              <span className="font-mono font-semibold text-indigo-700">
                i = {hoveredItem.index} ({isEn ? 'val' : '值'} {hoveredItem.value}) | parent ={' '}
                {hoveredItem.parentIndex !== null ? `[${hoveredItem.parentIndex}]` : isEn ? 'none' : '無'} | left ={' '}
                {hoveredItem.leftChildIndex !== null ? `[${hoveredItem.leftChildIndex}]` : isEn ? 'none' : '無'} |
                right ={' '}
                {hoveredItem.rightChildIndex !== null ? `[${hoveredItem.rightChildIndex}]` : isEn ? 'none' : '無'}
              </span>
            ) : (
              <span className="font-mono text-slate-400">
                parent = ⌊(i-1)/2⌋ · left = 2i+1 · right = 2i+2
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {analysis.arrayItems.map((item) => {
              const isSelf = hoveredItem?.index === item.index;
              const isParent = hoveredItem?.parentIndex === item.index;
              const isLeft = hoveredItem?.leftChildIndex === item.index;
              const isRight = hoveredItem?.rightChildIndex === item.index;

              let cellStyle = 'border-slate-200 bg-slate-50 text-slate-800';
              let roleTag: string | null = null;
              if (isSelf) {
                cellStyle = 'border-indigo-600 bg-indigo-600 text-white shadow-sm';
                roleTag = isEn ? 'Self' : '目前';
              } else if (isParent) {
                cellStyle = 'border-amber-500 bg-amber-100 text-amber-900';
                roleTag = isEn ? 'Parent' : '父';
              } else if (isLeft) {
                cellStyle = 'border-emerald-500 bg-emerald-100 text-emerald-900';
                roleTag = isEn ? 'Left' : '左子';
              } else if (isRight) {
                cellStyle = 'border-sky-500 bg-sky-100 text-sky-900';
                roleTag = isEn ? 'Right' : '右子';
              }

              return (
                <div
                  key={item.nodeId}
                  onMouseEnter={() => setHoveredIndex(item.index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className={`flex min-w-[46px] shrink-0 cursor-pointer flex-col items-center rounded-md border-2 px-2 py-0.5 transition ${cellStyle}`}
                >
                  <span className="font-mono text-[10px] opacity-75">[{item.index}]</span>
                  <span className="font-mono text-xs font-bold">{item.value}</span>
                  <span className="h-3 text-[9px] font-bold">{roleTag ?? ''}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
