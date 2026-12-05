import { useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import type { TreeClassificationResult } from '../logic/types';

interface ClassifierPanelProps {
  readonly classification: TreeClassificationResult;
}

export function ClassifierPanel({ classification }: ClassifierPanelProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [expanded, setExpanded] = useState<boolean>(true);
  const matchedCount = classification.properties.filter((p) => p.matched).length;

  return (
    <aside className="border-t border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-2 text-left hover:bg-slate-50"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-800">
            {isEn ? 'Tree Type Classification & Reasons' : '樹型自動辨別與判斷依據'}
          </span>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
            {isEn
              ? `${matchedCount} / ${classification.properties.length} matched`
              : `符合 ${matchedCount} / ${classification.properties.length} 項`}
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {expanded ? (isEn ? 'Collapse ▼' : '收合 ▼') : isEn ? 'Expand ▲' : '展開 ▲'}
        </span>
      </button>

      {expanded ? (
        <div className="grid grid-cols-1 gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {classification.properties.map((prop) => (
            <div
              key={prop.key}
              className={`rounded-lg border px-3 py-2 ${
                prop.matched
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">{prop.label}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    prop.matched
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {prop.matched ? (isEn ? 'Yes' : '是') : isEn ? 'No' : '否'}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{prop.reason}</p>
            </div>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
