import type { AsymptoticNotation } from '../../logic/sandbox/types';

interface ComplexityBadgeProps {
  readonly title: string;
  readonly notation: AsymptoticNotation;
}

/**
 * 嚴格區分 O（上界）、Ω（下界）與 Θ（緊確界）的共用複雜度對照徽章。
 */
export function ComplexityBadge({ title, notation }: ComplexityBadgeProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-2.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-bold text-zinc-900 dark:text-zinc-100">{title}</span>
        <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
          <span className="rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-900 dark:bg-rose-950 dark:text-rose-200">
            {notation.bigO}
          </span>
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
            {notation.bigOmega}
          </span>
          <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200">
            {notation.bigTheta}
          </span>
        </div>
      </div>
      <p className="mt-1 text-[10px] leading-relaxed text-zinc-600 dark:text-zinc-400">
        {notation.note}
      </p>
    </div>
  );
}
