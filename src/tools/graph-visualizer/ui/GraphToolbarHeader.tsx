import { HoldToClearButton } from '../../../shell/HoldToClearButton';
import type { GraphDictionary } from '../logic/i18n';
import type { ControlTab } from './useGraphController';

interface GraphToolbarHeaderProps {
  readonly isEn: boolean;
  readonly dict: GraphDictionary;
  readonly activeTab: ControlTab;
  readonly panelCollapsed: boolean;
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly isPlaying: boolean;
  readonly onSelectSimulateTab: () => void;
  readonly onSelectEditTab: () => void;
  readonly onToggleCollapse: () => void;
  readonly onClearGraph: () => void;
  readonly onPausePlayback: () => void;
}

export function GraphToolbarHeader({
  isEn,
  dict,
  activeTab,
  panelCollapsed,
  nodeCount,
  edgeCount,
  isPlaying,
  onSelectSimulateTab,
  onSelectEditTab,
  onToggleCollapse,
  onClearGraph,
  onPausePlayback,
}: GraphToolbarHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/90 px-3 py-1.5 sm:px-4 sm:py-2 lg:px-5 lg:py-2.5 dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex items-center gap-2 lg:gap-3">
        <div
          data-sound-layer="tab"
          className="relative inline-grid grid-cols-2 rounded-lg bg-zinc-200/80 p-0.5 dark:bg-zinc-800"
        >
          {!panelCollapsed ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/2)] rounded-md bg-white shadow-xs dark:bg-zinc-700"
              style={{
                transform: `translateX(${activeTab === 'simulate' ? 0 : 100}%)`,
                transition: 'transform 300ms var(--ease-spring)',
              }}
            />
          ) : null}
          <button
            type="button"
            data-demo-id="graph-tab-simulate"
            onClick={onSelectSimulateTab}
            className={`relative z-10 rounded-md px-2.5 py-1 text-xs font-bold transition-colors sm:px-3.5 sm:py-1.5 ${
              activeTab === 'simulate' && !panelCollapsed
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {dict.tabSimulate}
          </button>
          <button
            type="button"
            data-demo-id="graph-tab-edit"
            onClick={onSelectEditTab}
            className={`relative z-10 rounded-md px-2.5 py-1 text-xs font-bold transition-colors sm:px-3.5 sm:py-1.5 ${
              activeTab === 'edit' && !panelCollapsed
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {dict.tabEdit}
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          title={
            panelCollapsed
              ? isEn
                ? 'Show control panel'
                : '展開上方控制面板'
              : isEn
                ? 'Hide control panel for larger canvas'
                : '隱藏上方控制面板（留更多空間給畫布）'
          }
          aria-label={panelCollapsed ? (isEn ? 'Show panel' : '展開面板') : isEn ? 'Hide panel' : '隱藏面板'}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition ${
            panelCollapsed
              ? 'border-indigo-300 bg-indigo-50 text-indigo-700 md:border-slate-300 md:bg-white md:text-slate-600 dark:border-indigo-500/50 dark:bg-indigo-950/70 dark:text-indigo-200 dark:md:border-slate-700 dark:md:bg-slate-800 dark:md:text-slate-300'
              : 'border-indigo-500 bg-indigo-600 text-white md:border-slate-300 md:bg-white md:text-slate-600 dark:md:border-slate-700 dark:md:bg-slate-800 dark:md:text-slate-300'
          }`}
        >
          <span className="md:hidden">{panelCollapsed ? (isEn ? 'Open' : '展開') : isEn ? 'Hide' : '收合'}</span>
          <span className="text-base leading-none">{panelCollapsed ? '▾' : '▴'}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:gap-2">
        <HoldToClearButton
          variant="pill"
          onConfirm={onClearGraph}
          isEn={isEn}
          disabled={nodeCount === 0 && edgeCount === 0}
        />
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-800 shadow-xs ring-1 ring-slate-300 sm:px-2.5 sm:py-1 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
          <span className="sm:hidden">{`V:${nodeCount} · E:${edgeCount}`}</span>
          <span className="hidden sm:inline">
            {isEn ? `Nodes ${nodeCount} · Edges ${edgeCount}` : `節點 ${nodeCount}・邊數 ${edgeCount}`}
          </span>
        </span>
        {isPlaying ? (
          <button
            type="button"
            onClick={onPausePlayback}
            className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
          >
            {isEn ? '⏸ Pause' : '⏸ 暫停'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
