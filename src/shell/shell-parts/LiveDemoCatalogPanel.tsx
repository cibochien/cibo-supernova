import { useMemo, useState } from 'react';
import {
  dispatchStartLiveDemo,
  LIVE_DEMO_SCENARIOS,
} from './liveDemoEngine';
import {
  LIVE_DEMO_CATEGORIES,
  type LiveDemoCategoryId,
} from './liveDemoNewScenarios';

interface LiveDemoCatalogPanelProps {
  readonly isEn: boolean;
  readonly onCloseModal: () => void;
}

export function LiveDemoCatalogPanel({ isEn, onCloseModal }: LiveDemoCatalogPanelProps) {
  const [category, setCategory] = useState<LiveDemoCategoryId>('all');

  const visibleScenarios = useMemo(() => {
    if (category === 'all') return LIVE_DEMO_SCENARIOS;
    return LIVE_DEMO_SCENARIOS.filter((s) => s.toolId === category);
  }, [category]);

  return (
    <div className="cbs-diamond-surface rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-3.5 dark:border-indigo-500/30 dark:bg-indigo-950/35">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
            {isEn
              ? 'Live Interactive Auto-Demo (By Tool Category)'
              : '實機自動操作演示（依工具分類切換・共 14 支劇本）'}
          </h4>
          <p className="mt-0.5 text-[11px] text-indigo-900/75 dark:text-indigo-200/75">
            {isEn
              ? 'Filter by tool below and click any scenario to watch real UI steps (press ESC anytime to stop).'
              : '可依上方工具分類篩選，點擊任一劇本將於真實畫布逐步演示（隨時按 ESC 或點空白處即可中止）。'}
          </p>
        </div>
      </div>

      {/* 類多工頁面的工具分類切換按鈕 */}
      <div
        data-sound-layer="tab"
        className="mt-2.5 flex flex-wrap items-center gap-1 rounded-xl bg-white/75 p-1 ring-1 ring-indigo-200/70 dark:bg-slate-900/70 dark:ring-indigo-500/30"
      >
        {LIVE_DEMO_CATEGORIES.map((cat) => {
          const count =
            cat.id === 'all'
              ? LIVE_DEMO_SCENARIOS.length
              : LIVE_DEMO_SCENARIOS.filter((s) => s.toolId === cat.id).length;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-indigo-100/70 hover:text-indigo-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <span>{isEn ? cat.labelEn : cat.labelZh}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleScenarios.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            onClick={() => {
              onCloseModal();
              dispatchStartLiveDemo(scenario.id);
            }}
            title={isEn ? scenario.labelEn : scenario.labelZh}
            className="cbs-diamond-surface btn-craft-linear flex items-center justify-between gap-2.5 rounded-xl border border-indigo-300/80 bg-white/90 px-3 py-2.5 text-left text-xs font-semibold text-slate-900 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-md dark:border-indigo-500/40 dark:bg-slate-900/80 dark:text-slate-100"
          >
            <span className="leading-snug">
              {isEn ? scenario.labelEn : scenario.labelZh}
            </span>
            <span className="shrink-0 rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
              {isEn ? scenario.badgeEn : scenario.badgeZh}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
