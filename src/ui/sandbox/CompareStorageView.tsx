import { useMemo, useState } from 'react';
import {
  compareStorageEngine,
  MAX_VISUAL_ARRAY_HEIGHT,
  type StorageShape,
} from '../../logic/sandbox/compareStorage';

interface CompareStorageViewProps {
  readonly isEn: boolean;
}

export function CompareStorageView({ isEn }: CompareStorageViewProps) {
  const [shape, setShape] = useState<StorageShape>('right-skewed');
  const [nodeCount, setNodeCount] = useState<number>(6);

  const snapshot = useMemo(() => {
    const values: number[] = [];
    for (let i = 1; i <= nodeCount; i += 1) values.push(i);
    return compareStorageEngine.simulate({ values, shape });
  }, [nodeCount, shape]);

  const wastePct = (snapshot.arrayWasteRatio * 100).toFixed(1);

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-zinc-600 dark:text-zinc-300">
            {isEn ? 'Tree Shape:' : '樹形狀：'}
          </span>
          {(
            [
              ['balanced', isEn ? 'Balanced Complete' : '完全平衡樹'],
              ['sparse', isEn ? 'Sparse Zigzag' : '稀疏交錯樹'],
              ['right-skewed', isEn ? 'Right-Skewed' : '極端右歪斜樹'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setShape(id)}
              className={`rounded-md border px-2.5 py-1 font-semibold transition ${
                shape === id
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
          <span>{isEn ? `Nodes N=${nodeCount}` : `節點數 N=${nodeCount}`}</span>
          <input
            type="range"
            min={1}
            max={16}
            value={nodeCount}
            onChange={(e) => setNodeCount(Number(e.target.value))}
            className="w-28 accent-amber-600"
          />
        </label>
      </div>

      {/* Array-based vs Pointer-based 空間對比卡片 */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-amber-200/80 bg-white p-3 dark:border-amber-900/60 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Array-based (2i+1 / 2i+2)' : '陣列儲存法（2i+1 / 2i+2）'}
            </h3>
            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              h = {snapshot.height}
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px]">
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <dt className="text-[10px] text-zinc-500">2^h - 1</dt>
              <dd className="font-bold text-zinc-900 dark:text-zinc-100">
                {snapshot.arrayMetrics.allocatedSlots.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <dt className="text-[10px] text-zinc-500">{isEn ? 'Used' : '實佔'}</dt>
              <dd className="font-bold text-emerald-700 dark:text-emerald-300">
                {snapshot.arrayMetrics.usedSlots}
              </dd>
            </div>
            <div className="rounded-lg bg-rose-50 p-2 dark:bg-rose-950/40">
              <dt className="text-[10px] text-rose-600 dark:text-rose-300">
                {isEn ? 'NULL Waste' : '浪費率'}
              </dt>
              <dd className="font-bold text-rose-700 dark:text-rose-200">{wastePct}%</dd>
            </div>
          </dl>
          <p className="mt-2 border-t border-zinc-200/80 pt-2 text-[10px] leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
              {snapshot.complexity.arraySpace.bigO} / {snapshot.complexity.arraySpace.bigOmega} /{' '}
              {snapshot.complexity.arraySpace.bigTheta}
            </span>
            {' — '}
            {snapshot.complexity.arraySpace.note}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-emerald-900/60 dark:bg-zinc-950">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Pointer-based (Linked Nodes)' : '指標鏈結儲存法（Pointer-based）'}
            </h3>
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              100% {isEn ? 'Util' : '有效'}
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px]">
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <dt className="text-[10px] text-zinc-500">{isEn ? 'Allocated' : '配置節點'}</dt>
              <dd className="font-bold text-zinc-900 dark:text-zinc-100">
                {snapshot.pointerMetrics.allocatedSlots}
              </dd>
            </div>
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <dt className="text-[10px] text-zinc-500">{isEn ? 'Used' : '實佔'}</dt>
              <dd className="font-bold text-emerald-700 dark:text-emerald-300">
                {snapshot.pointerMetrics.usedSlots}
              </dd>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/40">
              <dt className="text-[10px] text-emerald-700 dark:text-emerald-300">
                {isEn ? 'Waste' : '空洞浪費'}
              </dt>
              <dd className="font-bold text-emerald-800 dark:text-emerald-200">0.0%</dd>
            </div>
          </dl>
          <p className="mt-2 border-t border-zinc-200/80 pt-2 text-[10px] leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
              {snapshot.complexity.pointerSpace.bigO} / {snapshot.complexity.pointerSpace.bigOmega}{' '}
              / {snapshot.complexity.pointerSpace.bigTheta}
            </span>
            {' — '}
            {snapshot.complexity.pointerSpace.note}
          </p>
        </div>
      </div>

      {/* 陣列格子視覺化（h > 6 強制啟動指數記憶體保護） */}
      <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-bold text-zinc-800 dark:text-zinc-100">
            {isEn ? 'Array-based Slot Layout' : '陣列底層格子分佈（紅框為浪費的 null 空洞）'}
          </span>
          <span className="font-mono text-[10px] text-zinc-500">
            {isEn ? `Guard: h ≤ ${MAX_VISUAL_ARRAY_HEIGHT}` : `防爆護欄：h ≤ ${MAX_VISUAL_ARRAY_HEIGHT}`}
          </span>
        </div>

        {snapshot.visualProtected ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {isEn
              ? `Height h=${snapshot.height} exceeds visual limit (h ≤ ${MAX_VISUAL_ARRAY_HEIGHT}). Switched to formula mode: 2^${snapshot.height} - 1 = ${snapshot.arrayMetrics.allocatedSlots.toLocaleString()} slots (${wastePct}% wasted).`
              : `樹高 h=${snapshot.height} 超過視覺化安全上限（h ≤ ${MAX_VISUAL_ARRAY_HEIGHT}），已自動啟動防指數爆記憶體保護，改以公式估算：2^${snapshot.height} - 1 = ${snapshot.arrayMetrics.allocatedSlots.toLocaleString()} 格（空洞浪費率 ${wastePct}%）。`}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1 font-mono text-[10px]">
            {snapshot.visualSlots.map((slot) => (
              <div
                key={slot.index}
                className={`flex min-w-[38px] flex-col items-center rounded border px-1.5 py-1 ${
                  slot.value === null
                    ? 'border-rose-200 bg-rose-50/70 text-rose-400 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-400'
                    : 'border-emerald-300 bg-emerald-50 font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                }`}
              >
                <span className="text-[8px] opacity-70">[{slot.index}]</span>
                <span>{slot.value === null ? '∅' : slot.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
