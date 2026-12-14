import { useMemo, useState } from 'react';
import { DS_DICTIONARY } from '../../logic/dev-inspector/dsDictionary';

interface DsDictionaryDrawerProps {
  readonly isEn: boolean;
}

/**
 * 精簡版「資料結構中英對照字典」面板：
 * 提供關鍵字查詢、英文↔中文對照、作用、優缺點，以及「是否已是最優解」實事求是評估。
 */
export function DsDictionaryDrawer({ isEn }: DsDictionaryDrawerProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DS_DICTIONARY;
    return DS_DICTIONARY.filter(
      (item) =>
        item.enName.toLowerCase().includes(q) ||
        item.zhName.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="space-y-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5 dark:border-indigo-800/60 dark:bg-indigo-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-indigo-950 dark:text-indigo-100">
          {isEn
            ? `📖 Data Structure Dictionary (${filtered.length}/${DS_DICTIONARY.length})`
            : `📖 資料結構中英字典與最優解評估（${filtered.length}/${DS_DICTIONARY.length}）`}
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isEn ? 'Search Trie, AVL, Heap...' : '搜尋英文或中文（如 AVL、堆積、Trie）…'}
          className="w-56 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-800 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="space-y-1.5 rounded-lg border border-zinc-200/90 bg-white p-2.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <div className="font-bold text-zinc-900 dark:text-zinc-100">
                <span className="font-mono text-indigo-700 dark:text-indigo-300">{item.enName}</span>
                <span className="mx-1 text-zinc-400">·</span>
                <span>{item.zhName}</span>
              </div>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                  item.optimalityVerdict === 'optimal'
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200'
                }`}
              >
                {item.optimalityVerdict === 'optimal'
                  ? isEn
                    ? '✓ Optimal Here'
                    : '✓ 現階段最優解'
                  : isEn
                    ? '⚖ Trade-off'
                    : '⚖ 情境權衡解'}
              </span>
            </div>
            <p className="text-zinc-700 dark:text-zinc-300">{item.role}</p>
            <div className="space-y-0.5 text-[10px]">
              <div className="text-emerald-800 dark:text-emerald-300">
                <strong>優點：</strong>
                {item.pros}
              </div>
              <div className="text-rose-800 dark:text-rose-300">
                <strong>缺點：</strong>
                {item.cons}
              </div>
              <div className="rounded bg-zinc-100/90 px-1.5 py-1 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                <strong>是否最優解？</strong>
                {item.isOptimalNote}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
