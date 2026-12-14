import type { LanguageStats } from '../../logic/dev-inspector/types';

interface LangPieChartSvgProps {
  readonly stats: LanguageStats;
  readonly isEn: boolean;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function buildPieSlices(stats: LanguageStats) {
  let cumulative = 0;
  return stats.items.map((item) => {
    const ratio = stats.totalLoc > 0 ? item.loc / stats.totalLoc : 0;
    const dash = ratio * CIRCUMFERENCE;
    const offset = -cumulative * CIRCUMFERENCE;
    cumulative += ratio;
    return { ...item, dash, offset };
  });
}

/**
 * 零外部依賴純 SVG 語言佔比圓餅圖（Donut Chart）＋語意色圖例。
 */
export function LangPieChartSvg({ stats, isEn }: LangPieChartSvgProps) {
  const slices = buildPieSlices(stats);

  return (
    <div className="flex flex-wrap items-center gap-5 rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx={60}
            cy={60}
            r={RADIUS}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={18}
          />
          {slices.map((slice) => (
            <circle
              key={slice.language}
              cx={60}
              cy={60}
              r={RADIUS}
              fill="none"
              stroke={slice.color}
              strokeWidth={18}
              strokeDasharray={`${slice.dash} ${CIRCUMFERENCE - slice.dash}`}
              strokeDashoffset={slice.offset}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
            {stats.totalFiles}
          </span>
          <span className="text-[9px] text-zinc-500">{isEn ? 'files' : '檔案'}</span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">
            {isEn ? 'Codebase Language Distribution' : '專案程式語言佔比（有效行數 LOC）'}
          </span>
          <span className="font-mono text-[10px] text-zinc-500">
            {stats.totalLoc.toLocaleString()} LOC · {stats.generatedAt}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {stats.items.map((item) => (
            <div
              key={item.language}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-[11px] dark:border-zinc-700 dark:bg-zinc-950"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">{item.label}</span>
              <span className="font-mono text-[10px] text-zinc-500">
                {item.percentage.toFixed(1)}% ({item.files})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
