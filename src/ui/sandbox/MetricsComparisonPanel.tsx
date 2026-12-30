export interface ComparisonMetricRow {
  readonly label: string;
  readonly treeValue: string;
  readonly baselineValue: string;
  readonly highlight?: boolean;
}

interface MetricsComparisonPanelProps {
  readonly treeHeader: string;
  readonly baselineHeader: string;
  readonly rows: readonly ComparisonMetricRow[];
}

/**
 * 共用的「樹狀結構 vs. 基準方法」邏輯計數與耗時對比面板。
 */
export function MetricsComparisonPanel({
  treeHeader,
  baselineHeader,
  rows,
}: MetricsComparisonPanelProps) {
  return (
    <div className="cbs-skin-card overflow-x-auto rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
      <table className="w-full border-collapse text-left font-mono text-[11px]">
        <thead>
          <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <th className="py-1.5 pr-3">Metric</th>
            <th className="py-1.5 pr-3 text-emerald-700 dark:text-emerald-300">{treeHeader}</th>
            <th className="py-1.5 text-amber-700 dark:text-amber-300">{baselineHeader}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.label}
              className="border-b border-zinc-100 text-zinc-900 last:border-b-0 dark:border-zinc-900 dark:text-zinc-100"
            >
              <td className="py-1.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">
                {row.label}
              </td>
              <td className={`py-1.5 pr-3 ${row.highlight ? 'font-bold text-emerald-700 dark:text-emerald-300' : ''}`}>
                {row.treeValue}
              </td>
              <td className="py-1.5 text-zinc-700 dark:text-zinc-300">{row.baselineValue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
