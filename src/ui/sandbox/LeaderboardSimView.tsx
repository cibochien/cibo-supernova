import { useMemo, useState } from 'react';
import {
  benchmarkLeaderboard,
  DEFAULT_LEADERBOARD_PLAYERS,
  leaderboardEngine,
  TIE_STRESS_PLAYERS,
  type LeaderboardBenchMetrics,
  type PlayerScore,
} from '../../logic/sandbox/engines/leaderboardTree';
import type { BenchmarkResult } from '../../logic/sandbox/types';
import { ComplexityBadge } from './ComplexityBadge';
import { MetricsComparisonPanel } from './MetricsComparisonPanel';
import { SandboxAcademicDrawer } from './SandboxAcademicDrawer';

export function LeaderboardSimView({ isEn }: { readonly isEn: boolean }) {
  const [players, setPlayers] = useState<readonly PlayerScore[]>(DEFAULT_LEADERBOARD_PLAYERS);
  const [newName, setNewName] = useState<string>('Grace');
  const [newScore, setNewScore] = useState<number>(910);
  const [topK, setTopK] = useState<number>(5);
  const [rangeMin, setRangeMin] = useState<number>(750);
  const [rangeMax, setRangeMax] = useState<number>(950);
  const [benchResult, setBenchResult] =
    useState<BenchmarkResult<LeaderboardBenchMetrics> | null>(null);

  const snapshot = useMemo(
    () => leaderboardEngine.simulate({ players, topK, rangeMin, rangeMax }),
    [players, rangeMax, rangeMin, topK],
  );

  const handleUpsertPlayer = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setPlayers((prev) => {
      const idx = prev.findIndex((p) => p.name.toLowerCase() === trimmed.toLowerCase());
      if (idx >= 0) {
        return prev.map((p, i) => (i === idx ? { ...p, score: newScore } : p));
      }
      return [...prev, { id: `u-${prev.length + 1}`, name: trimmed, score: newScore }];
    });
    setNewName('');
  };

  const handleAdjustScore = (id: string, delta: number) => {
    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, score: Math.max(0, p.score + delta) } : p)),
    );
  };

  const leader = snapshot.topKResult[0];

  return (
    <div className="space-y-4 text-xs">
      {/* 一句話直覺結論卡 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2.5 dark:border-indigo-800/60 dark:bg-indigo-950/35">
        <div className="text-sm font-bold text-indigo-950 dark:text-indigo-100">
          {leader
            ? isEn
              ? `🏆 #1 ${leader.name} (${leader.score} pts) · ${snapshot.rangeResult.length} in [${rangeMin}, ${rangeMax}]`
              : `🏆 目前榜首：${leader.name}（${leader.score} 分）・區間 [${rangeMin}, ${rangeMax}] 共 ${snapshot.rangeResult.length} 人`
            : isEn
              ? 'Add players to see live ranking.'
              : '新增玩家即可即時查看排名跳動。'}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlayers(TIE_STRESS_PLAYERS);
              setTopK(8);
              setRangeMin(850);
              setRangeMax(900);
            }}
            className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
          >
            {isEn ? 'Tie-Score Stress' : '同分壓力測試'}
          </button>
          <button
            type="button"
            onClick={() => setPlayers(DEFAULT_LEADERBOARD_PLAYERS)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {isEn ? 'Reset' : '重置名單'}
          </button>
        </div>
      </div>

      {/* 控制列：新增／更新玩家、Top-K、段位區間與萬筆壓測 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={isEn ? 'Player name' : '玩家名稱（同名更新）'}
            className="w-32 rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="number"
            value={newScore}
            onChange={(e) => setNewScore(Number(e.target.value))}
            className="w-20 rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
          />
          <button
            type="button"
            onClick={handleUpsertPlayer}
            className="rounded-md bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-500"
          >
            {isEn ? '+ Add / Update' : '+ 新增／改分'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <label className="flex items-center gap-1">
            <span>Top-K</span>
            <input
              type="number"
              min={0}
              max={20}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="w-12 rounded border border-zinc-300 bg-white px-1.5 py-0.5 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <label className="flex items-center gap-1">
            <span>[</span>
            <input
              type="number"
              value={rangeMin}
              onChange={(e) => setRangeMin(Number(e.target.value))}
              className="w-16 rounded border border-zinc-300 bg-white px-1.5 py-0.5 dark:border-zinc-700 dark:bg-zinc-950"
            />
            <span>,</span>
            <input
              type="number"
              value={rangeMax}
              onChange={(e) => setRangeMax(Number(e.target.value))}
              className="w-16 rounded border border-zinc-300 bg-white px-1.5 py-0.5 dark:border-zinc-700 dark:bg-zinc-950"
            />
            <span>]</span>
          </label>
          <button
            type="button"
            onClick={() => setBenchResult(benchmarkLeaderboard(10000, { topK: 10 }))}
            className="rounded-lg bg-zinc-900 px-3 py-1 font-bold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
          >
            {isEn ? '10K BENCH' : '萬筆壓測'}
          </button>
        </div>
      </div>

      {/* Top-K 即時跳動榜 + 段位區間 */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-bold text-zinc-800 dark:text-zinc-100">
              Top-{topK} {isEn ? '(Click ±50 to watch rank jump)' : '（點 ±50 看名次即時跳動）'}
            </span>
            <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
              {snapshot.zeroDriftMatched ? '✓ 3-Way Match' : '✗ Drift'}
            </span>
          </div>
          <ol className="space-y-1 font-mono text-[11px]">
            {snapshot.topKResult.map((p, idx) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-md px-1.5 py-0.5 hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
              >
                <span className="truncate">
                  #{idx + 1} {p.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAdjustScore(p.id, -50)}
                    className="rounded border border-zinc-200 px-1.5 text-[10px] text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    -50
                  </button>
                  <span className="w-10 text-right font-bold text-indigo-700 dark:text-indigo-300">
                    {p.score}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAdjustScore(p.id, 50)}
                    className="rounded border border-emerald-200 bg-emerald-50 px-1.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    +50
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-1.5 font-bold text-zinc-800 dark:text-zinc-100">
            {isEn
              ? `Tier Filter [${rangeMin}, ${rangeMax}] (${snapshot.rangeResult.length})`
              : `段位分數區間 [${rangeMin}, ${rangeMax}]（共 ${snapshot.rangeResult.length} 人）`}
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {snapshot.rangeResult.length === 0 ? (
              <span className="text-zinc-400">{isEn ? 'No players in range' : '此分數區間無玩家'}</span>
            ) : (
              snapshot.rangeResult.map((p) => (
                <span
                  key={p.id}
                  className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                >
                  {p.name}: {p.score}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <MetricsComparisonPanel
        treeHeader="Heap / AVL"
        baselineHeader="Array Full Sort"
        rows={[
          {
            label: isEn ? 'Top-K Steps (Heap / AVL)' : 'Top-K 比對（Heap / AVL）',
            treeValue: `Heap ${snapshot.heapTopKComparisons} · AVL ${snapshot.avlTopKSteps}`,
            baselineValue: `${snapshot.arrayTopKSteps}`,
            highlight: true,
          },
          {
            label: isEn ? 'Range Query Steps (AVL)' : '區間查詢步數（AVL 剪枝）',
            treeValue: `${snapshot.avlRangeSteps}`,
            baselineValue: `${snapshot.arrayRangeSteps}`,
          },
          ...(benchResult?.status === 'completed'
            ? [
                {
                  label: isEn ? '10K Top-10 Heap vs Array (ms)' : '萬筆 Top-10 耗時（Heap vs 陣列）',
                  treeValue: `Heap ${benchResult.metrics.heapTopKMs.toFixed(2)} ms`,
                  baselineValue: `${benchResult.metrics.arraySortAndQueryMs.toFixed(2)} ms`,
                  highlight: true,
                },
                {
                  label: isEn ? '10K Heap / AVL Comparisons' : '萬筆比對（Heap / AVL）',
                  treeValue: `${benchResult.metrics.heapTopKComparisons.toLocaleString()} / ${benchResult.metrics.avlQuerySteps}`,
                  baselineValue: `${benchResult.metrics.arrayQuerySteps.toLocaleString()}`,
                },
              ]
            : []),
        ]}
      />

      <SandboxAcademicDrawer isEn={isEn}>
        <div className="grid gap-2 md:grid-cols-3">
          <ComplexityBadge title="Binary Heap Top-K" notation={snapshot.complexity.heap} />
          <ComplexityBadge title="AVL Range & Rank" notation={snapshot.complexity.avl} />
          <ComplexityBadge title="Array Full Sort" notation={snapshot.complexity.array} />
        </div>
      </SandboxAcademicDrawer>
    </div>
  );
}
