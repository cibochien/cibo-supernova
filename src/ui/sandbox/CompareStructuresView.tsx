import { useMemo, useState } from 'react';
import {
  benchmarkCompareStructures,
  compareStructuresEngine,
  generateSequence,
  MAX_SAFE_BENCHMARK_N,
  type CompareStructuresBenchMetrics,
  type SequencePattern,
} from '../../logic/sandbox/compareStructures';
import type { BenchmarkResult } from '../../logic/sandbox/types';

interface CompareStructuresViewProps {
  readonly isEn: boolean;
}

const SAMPLE_SIZES = [500, 1500, 3000, MAX_SAFE_BENCHMARK_N] as const;

export function CompareStructuresView({ isEn }: CompareStructuresViewProps) {
  const [pattern, setPattern] = useState<SequencePattern>('ascending');
  const [simSize, setSimSize] = useState<number>(12);
  const [benchSize, setBenchSize] = useState<number>(3000);
  const [benchResult, setBenchResult] =
    useState<BenchmarkResult<CompareStructuresBenchMetrics> | null>(null);

  const snapshot = useMemo(() => {
    const values = generateSequence(simSize, pattern);
    return compareStructuresEngine.simulate({ values, searchTarget: simSize });
  }, [pattern, simSize]);

  const handleRunBenchmark = () => {
    const result = benchmarkCompareStructures(benchSize, { pattern });
    setBenchResult(result);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 控制列：樣本型態與小樣本模擬 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-zinc-600 dark:text-zinc-300">
            {isEn ? 'Input Pattern:' : '輸入序列型態：'}
          </span>
          {(
            [
              ['ascending', isEn ? 'Ascending (Degraded)' : '遞增（最易退化）'],
              ['random', isEn ? 'Random (Deterministic)' : '隨機（確定性）'],
              ['balanced', isEn ? 'Balanced Order' : '平衡順序'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPattern(id)}
              className={`rounded-md border px-2.5 py-1 font-semibold transition ${
                pattern === id
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
          <span>{isEn ? `Small N=${simSize}` : `小樣本 N=${simSize}`}</span>
          <input
            type="range"
            min={5}
            max={25}
            value={simSize}
            onChange={(e) => setSimSize(Number(e.target.value))}
            className="w-24 accent-indigo-600"
          />
        </label>
      </div>

      {/* 三大結構小樣本邏輯計數對照卡片 */}
      <div className="grid gap-3 md:grid-cols-3">
        {snapshot.structures.map((item) => (
          <div
            key={item.kind}
            className="rounded-xl border border-zinc-200 bg-white p-3 shadow-xs dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
                {isEn ? item.labelEn : item.labelZh}
              </h3>
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                h = {item.height}
              </span>
            </div>

            <dl className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
                <dt className="text-[10px] text-zinc-500">
                  {isEn ? 'Insert Cmp' : '插入比較'}
                </dt>
                <dd className="font-bold text-zinc-900 dark:text-zinc-100">
                  {item.insertMetrics.comparisons}
                </dd>
              </div>
              <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
                <dt className="text-[10px] text-zinc-500">
                  {isEn ? 'Search Cmp' : '搜尋比較'}
                </dt>
                <dd className="font-bold text-indigo-700 dark:text-indigo-300">
                  {item.searchMetrics.comparisons}
                </dd>
              </div>
              <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
                <dt className="text-[10px] text-zinc-500">
                  {isEn ? 'Rotations' : 'AVL 旋轉'}
                </dt>
                <dd className="font-bold text-emerald-700 dark:text-emerald-300">
                  {item.insertMetrics.rotations}
                </dd>
              </div>
              <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
                <dt className="text-[10px] text-zinc-500">
                  {isEn ? 'Search Path' : '搜尋軌跡'}
                </dt>
                <dd className="truncate text-[10px] text-zinc-700 dark:text-zinc-300">
                  {item.searchSteps.slice(0, 6).join('→')}
                  {item.searchSteps.length > 6 ? '…' : ''}
                </dd>
              </div>
            </dl>

            {/* 嚴格區分 O / Ω / Θ */}
            <div className="mt-2.5 space-y-1 border-t border-zinc-200/80 pt-2 text-[10px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
              <div>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {isEn ? 'Search: ' : '搜尋：'}
                </span>
                <span className="font-mono">
                  {item.complexity.search.bigO} / {item.complexity.search.bigOmega} /{' '}
                  {item.complexity.search.bigTheta}
                </span>
              </div>
              <p className="leading-relaxed">{item.complexity.search.note}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 大樣本真實 ms 壓測區（含安全熔斷保護） */}
      <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-indigo-950 dark:text-indigo-200">
              {isEn ? 'Real-Time Iterative Benchmark (ms)' : '大樣本迭代真實耗時壓測（ms）'}
            </div>
            <div className="text-[11px] text-indigo-800/80 dark:text-indigo-300/80">
              {isEn
                ? `Iterative engine with N ≤ ${MAX_SAFE_BENCHMARK_N} & 500ms circuit breaker.`
                : `純迭代零爆棧，內建 N ≤ ${MAX_SAFE_BENCHMARK_N} 上限與 500ms 超時熔斷。`}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {SAMPLE_SIZES.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setBenchSize(n)}
                className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold ${
                  benchSize === n
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-indigo-200 bg-white text-indigo-900 dark:border-indigo-800 dark:bg-zinc-900 dark:text-indigo-200'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={handleRunBenchmark}
              className="rounded-lg bg-zinc-900 px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
            >
              {isEn ? 'RUN MS BENCH' : '執行壓測'}
            </button>
          </div>
        </div>

        {benchResult ? (
          benchResult.status === 'aborted' ? (
            <div className="mt-2.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              ABORTED ({benchResult.elapsedMs.toFixed(1)} ms): {benchResult.reason}
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left font-mono text-[11px]">
                <thead>
                  <tr className="border-b border-indigo-200 text-zinc-500 dark:border-indigo-900">
                    <th className="py-1.5 pr-3">{isEn ? 'Structure' : '結構'}</th>
                    <th className="py-1.5 pr-3">{isEn ? 'Height' : '樹高 h'}</th>
                    <th className="py-1.5 pr-3">{isEn ? 'Insert (ms)' : '插入耗時'}</th>
                    <th className="py-1.5 pr-3">{isEn ? 'Search (ms)' : '搜尋耗時'}</th>
                    <th className="py-1.5 pr-3">{isEn ? 'Search Cmp' : '搜尋比較'}</th>
                    <th className="py-1.5">{isEn ? 'Rotations' : '旋轉數'}</th>
                  </tr>
                </thead>
                <tbody>
                  {benchResult.metrics.items.map((row) => (
                    <tr
                      key={row.kind}
                      className="border-b border-indigo-100/70 text-zinc-900 dark:border-indigo-950 dark:text-zinc-100"
                    >
                      <td className="py-1.5 pr-3 font-bold uppercase">{row.kind}</td>
                      <td className="py-1.5 pr-3">{row.height}</td>
                      <td className="py-1.5 pr-3">{row.insertMs.toFixed(2)} ms</td>
                      <td className="py-1.5 pr-3">{row.searchMs.toFixed(3)} ms</td>
                      <td className="py-1.5 pr-3 font-bold">{row.searchComparisons}</td>
                      <td className="py-1.5">{row.rotations}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
