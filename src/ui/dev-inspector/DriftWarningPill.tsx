import { useState } from 'react';
import type { DriftReport } from '../../logic/dev-inspector/types';

interface DriftWarningPillProps {
  readonly drift: DriftReport;
  readonly isEn: boolean;
}

export function DriftWarningPill({ drift, isEn }: DriftWarningPillProps) {
  const [expanded, setExpanded] = useState(false);

  if (drift.status.kind === 'clean') {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span>
          {isEn
            ? `Registry Clean · ${drift.scannedCount} files verified`
            : `架構註冊表同步正常 · 已掃描 ${drift.scannedCount} 檔`}
        </span>
      </div>
    );
  }

  const totalWarnings = drift.status.untracked.length + drift.status.missing.length;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50/90 px-3 py-1 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200"
      >
        <span className="h-2 w-2 rounded-full bg-amber-500" />
        <span>
          {isEn
            ? `DRIFT_WARNINGS (${totalWarnings}): ${drift.status.untracked.length} untracked · ${drift.status.missing.length} missing`
            : `架構斷層警示（${totalWarnings}）：未登記 ${drift.status.untracked.length} · 死路徑 ${drift.status.missing.length}`}
        </span>
        <span className="font-mono text-[10px]">{expanded ? '▴' : '▾'}</span>
      </button>

      {expanded ? (
        <div className="animate-modal-spring space-y-2 rounded-xl border border-amber-200/90 bg-amber-50/60 p-3 text-[11px] dark:border-amber-800/60 dark:bg-amber-950/30">
          {drift.status.untracked.length > 0 ? (
            <div>
              <div className="font-mono font-bold text-amber-900 dark:text-amber-200">
                UNTRACKED ({drift.status.untracked.length})
              </div>
              <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-amber-800 dark:text-amber-300">
                {drift.status.untracked.map((file) => (
                  <li key={file}>+ {file}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {drift.status.missing.length > 0 ? (
            <div>
              <div className="font-mono font-bold text-rose-800 dark:text-rose-300">
                MISSING ({drift.status.missing.length})
              </div>
              <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-rose-700 dark:text-rose-300">
                {drift.status.missing.map((file) => (
                  <li key={file}>- {file}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
