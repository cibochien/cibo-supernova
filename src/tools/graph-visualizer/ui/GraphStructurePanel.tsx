import type { GraphDictionary } from '../logic/i18n';
import type { GraphModel, GraphStep } from '../logic/types';

interface GraphStructurePanelProps {
  readonly graph: GraphModel;
  readonly step: GraphStep | null;
  readonly dict: GraphDictionary;
}

function getStructureTitle(step: GraphStep | null, dict: GraphDictionary): string {
  if (!step) return dict.structurePanelTitle;
  switch (step.structureKind) {
    case 'queue':
      return dict.structureQueue;
    case 'stack':
      return dict.structureStack;
    case 'min-heap':
      return dict.structureMinHeap;
    case 'union-find':
      return dict.structureUnionFind;
  }
}

function formatStepMessage(step: GraphStep | null, dict: GraphDictionary): string {
  if (!step) return '';
  const base = dict[step.messageKey];
  if (!step.messageParams) return base;
  const details = Object.entries(step.messageParams)
    .map(([key, value]) => `${key}: ${value}`)
    .join(' · ');
  return `${base} (${details})`;
}

export function GraphStructurePanel({ graph, step, dict }: GraphStructurePanelProps) {
  const structureTitle = getStructureTitle(step, dict);
  const stepMessage = formatStepMessage(step, dict);

  return (
    <aside className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* 目前步驟說明與 MST 總權重 */}
      {stepMessage && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-medium text-indigo-900">
          <div>{stepMessage}</div>
          {step?.mstTotalWeight !== undefined && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              <span>{dict.mstTotalWeightLabel}:</span>
              <span className="font-mono">{step.mstTotalWeight}</span>
            </div>
          )}
        </div>
      )}

      {/* 背後資料結構（Queue / Stack / Min-Heap） */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {structureTitle}
        </h3>
        <div className="mt-2 flex min-h-[48px] flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
          {!step || step.structureItems.length === 0 ? (
            <span className="text-xs text-slate-400">{dict.structureEmpty}</span>
          ) : (
            step.structureItems.map((item, idx) => (
              <span
                key={`${item.nodeId}-${idx}`}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs font-bold text-indigo-800 shadow-xs"
              >
                <span>{item.label}</span>
                {item.priority !== undefined && (
                  <span className="rounded bg-indigo-100 px-1 text-[10px] font-semibold text-indigo-700">
                    {item.priority}
                  </span>
                )}
              </span>
            ))
          )}
        </div>
      </div>

      {/* 已造訪順序 */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {dict.visitedOrderLabel}
        </h3>
        <div className="mt-1.5 flex items-center gap-1 overflow-x-auto py-1">
          {!step || step.visitedNodeIds.length === 0 ? (
            <span className="text-xs text-slate-400">{dict.structureEmpty}</span>
          ) : (
            step.visitedNodeIds.map((id, idx) => (
              <div key={`${id}-${idx}`} className="flex shrink-0 items-center gap-1">
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  {id}
                </span>
                {idx < step.visitedNodeIds.length - 1 && (
                  <span className="text-xs text-slate-400">→</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* 距離表 dist[] 與前驅 prev[] */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {dict.distanceTableTitle}
        </h3>
        <div className="mt-1.5 max-h-[190px] overflow-y-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-100 text-slate-600">
              <tr>
                <th className="px-2.5 py-1.5 font-semibold">{dict.colNode}</th>
                <th className="px-2.5 py-1.5 font-semibold">{dict.colDist}</th>
                <th className="px-2.5 py-1.5 font-semibold">{dict.colPrev}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {graph.nodes.map((node) => {
                const dist = step?.distances[node.id];
                const prev = step?.predecessors[node.id];
                const isCurrent = step?.currentNodeId === node.id;
                return (
                  <tr
                    key={node.id}
                    className={isCurrent ? 'bg-amber-50 font-semibold text-amber-900' : 'text-slate-700'}
                  >
                    <td className="px-2.5 py-1.5 font-bold">{node.label}</td>
                    <td className="px-2.5 py-1.5 font-mono">
                      {dist === undefined ? '-' : Number.isFinite(dist) ? dist : '∞'}
                    </td>
                    <td className="px-2.5 py-1.5 font-mono">{prev ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </aside>
  );
}
