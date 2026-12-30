import { useEffect, useMemo, useState } from 'react';
import {
  autocompleteEngine,
  benchmarkAutocomplete,
  DEFAULT_AUTOCOMPLETE_WORDS,
  type AutocompleteBenchMetrics,
} from '../../logic/sandbox/engines/trieAutocomplete';
import type { BenchmarkResult } from '../../logic/sandbox/types';
import { ComplexityBadge } from './ComplexityBadge';
import { MetricsComparisonPanel } from './MetricsComparisonPanel';
import { SandboxAcademicDrawer } from './SandboxAcademicDrawer';

const EVERYDAY_WORDS: readonly string[] = [
  '台北101',
  '台北車站',
  '台北夜市',
  '台中逢甲夜市',
  '台中歌劇院',
  '台南牛肉湯',
  '台南孔廟',
  '高雄駁二',
  '珍珠奶茶',
  '珍奶半糖去冰',
  '珍奶微糖微冰',
  '滷肉飯',
  '牛肉麵',
  '小籠包',
  'YouTube',
  'Instagram',
  'LINE',
  'Google Map',
  'Google 翻譯',
  'Spotify',
  '🐋supernova',
  '🐋whale',
];

export function AutocompleteSimView({
  isEn,
  onStateChange,
}: {
  readonly isEn: boolean;
  readonly onStateChange?: (state: {
    readonly dictionary: readonly string[];
    readonly prefix: string;
  }) => void;
}) {
  const [dictMode, setDictMode] = useState<'everyday' | 'cs'>('everyday');
  const [prefix, setPrefix] = useState<string>('台北');
  const [benchResult, setBenchResult] =
    useState<BenchmarkResult<AutocompleteBenchMetrics> | null>(null);

  const dictionary = dictMode === 'everyday' ? EVERYDAY_WORDS : DEFAULT_AUTOCOMPLETE_WORDS;
  useEffect(() => {
    onStateChange?.({ dictionary, prefix });
  }, [onStateChange, dictionary, prefix]);
  const snapshot = useMemo(
    () =>
      autocompleteEngine.simulate({
        dictionary,
        prefix,
      }),
    [dictionary, prefix],
  );

  return (
    <div className="space-y-3 text-xs">
      {/* 生活化類 Google 搜尋框 */}
      <div className="cbs-skin-card space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/80 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDictMode('everyday');
                setPrefix('珍');
              }}
              className={`btn-craft-linear rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                dictMode === 'everyday'
                  ? 'cbs-skin-btn-primary border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'cbs-skin-btn border-zinc-300 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
              }`}
            >
              {isEn ? 'Everyday Words' : '日常詞庫（地名／美食）'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDictMode('cs');
                setPrefix('bi');
              }}
              className={`btn-craft-linear rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                dictMode === 'cs'
                  ? 'cbs-skin-btn-primary border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'cbs-skin-btn border-zinc-300 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
              }`}
            >
              {isEn ? 'CS Terms' : '演算法詞庫'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBenchResult(benchmarkAutocomplete(10000))}
            className="cbs-skin-btn-primary btn-craft-linear rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-1 font-mono text-[11px] font-bold text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
          >
            {isEn ? '10K DICT BENCH' : '萬筆詞庫秒搜壓測'}
          </button>
        </div>

        <div className="relative">
          <input
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder={isEn ? 'Type: 台北, 珍, Google, 🐋...' : '像 Google 一樣打字試試：台北、珍、Google、🐋…'}
            className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-sky-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          {snapshot.candidates.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {snapshot.candidates.slice(0, 8).map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => setPrefix(word)}
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                >
                  🔍 {word}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Trie 走訪路徑與候選詞 */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="cbs-skin-card rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="font-bold text-zinc-800 dark:text-zinc-100">
            {isEn ? 'Trie Traversal Path' : 'Trie 走訪路徑（逐碼點定位）'}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1 font-mono text-[11px]">
            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              ROOT
            </span>
            {snapshot.matchedPath.map((ch, idx) => (
              <span key={`${ch}-${idx}`} className="inline-flex items-center gap-1">
                <span className="text-zinc-400">→</span>
                <span className="rounded bg-sky-100 px-1.5 py-0.5 font-bold text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                  {ch}
                </span>
              </span>
            ))}
          </div>
          {snapshot.branchSummary.visibleKeys.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center gap-1 font-mono text-[10px]">
              <span className="text-zinc-500">
                {isEn ? 'K-way children:' : '目前 K 叉分支：'}
              </span>
              {snapshot.branchSummary.visibleKeys.map((k) => (
                <span
                  key={k}
                  className="rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-200"
                >
                  {k}
                </span>
              ))}
              {snapshot.branchSummary.overflowCount > 0 ? (
                <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  +{snapshot.branchSummary.overflowCount}
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-zinc-800 dark:text-zinc-100">
            <span>{isEn ? 'Matched Candidates' : '符合候選詞'}</span>
            <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {snapshot.candidates.length} / 20
            </span>
          </div>
          {snapshot.candidates.length === 0 ? (
            <div className="mt-1 text-zinc-400">{isEn ? 'No match' : '無符合前綴'}</div>
          ) : (
            <div className="mt-1 flex flex-wrap gap-1">
              {snapshot.candidates.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setPrefix(w)}
                  className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                >
                  {w}
                </button>
              ))}
            </div>
          )}
        </div>

        <MetricsComparisonPanel
          treeHeader="Trie (K-way)"
          baselineHeader="Sorted Array (BSearch)"
          rows={[
            {
              label: isEn ? 'Prefix Comparisons' : '前綴定位比對次數',
              treeValue: `${snapshot.triePrefixComparisons} (L=${snapshot.prefixLength})`,
              baselineValue: `${snapshot.arrayCharComparisons}`,
              highlight: true,
            },
            {
              label: isEn ? 'Est. Memory (Nodes)' : '估算記憶體（節點數）',
              treeValue: `~${(snapshot.estimatedTrieBytes / 1024).toFixed(1)} KB (${snapshot.trieNodeCount})`,
              baselineValue: `~${(snapshot.estimatedArrayBytes / 1024).toFixed(1)} KB (${snapshot.dictionarySize})`,
            },
            ...(benchResult?.status === 'completed'
              ? [
                  {
                    label: isEn ? '10K Query Time' : '萬筆詞庫查詢耗時',
                    treeValue: `${benchResult.metrics.trieMs.toFixed(3)} ms`,
                    baselineValue: `${benchResult.metrics.arrayMs.toFixed(3)} ms`,
                    highlight: true,
                  },
                  {
                    label: isEn ? '10K Comparisons' : '萬筆比對次數',
                    treeValue: `${benchResult.metrics.trieComparisons}`,
                    baselineValue: `${benchResult.metrics.arrayComparisons.toLocaleString()}`,
                  },
                  {
                    label: isEn ? '10K Est. Memory' : '萬筆估算記憶體',
                    treeValue: `~${(benchResult.metrics.estimatedTrieBytes / 1024).toFixed(0)} KB (${benchResult.metrics.trieNodeCount.toLocaleString()})`,
                    baselineValue: `~${(benchResult.metrics.estimatedArrayBytes / 1024).toFixed(0)} KB`,
                  },
                ]
              : []),
          ]}
        />
      </div>

      {benchResult?.status === 'aborted' ? (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
          ABORTED: {benchResult.reason}
        </div>
      ) : null}

      <SandboxAcademicDrawer isEn={isEn}>
        <div className="grid gap-2 md:grid-cols-2">
          <ComplexityBadge title="Trie Autocomplete" notation={snapshot.complexity.trie} />
          <ComplexityBadge title="Sorted Array Binary Search" notation={snapshot.complexity.array} />
        </div>
      </SandboxAcademicDrawer>
    </div>
  );
}
