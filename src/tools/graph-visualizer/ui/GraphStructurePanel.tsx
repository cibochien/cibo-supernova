import { useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import { formatGraphSets } from '../logic/edgeNotation';
import type { GraphDictionary } from '../logic/i18n';
import type { GraphEdge, GraphNode, GraphStep } from '../logic/types';
import { GraphAnalysisTables } from './GraphAnalysisTables';
import { GraphExamTables } from './GraphExamTables';
import { GraphRepresentationPanel } from './GraphRepresentationPanel';

interface GraphStructurePanelProps {
  readonly open: boolean;
  readonly onToggleOpen: () => void;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly edges?: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[];
  readonly directed?: boolean;
  readonly weighted?: boolean;
  readonly steps?: readonly GraphStep[];
  readonly currentStepIndex?: number;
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
    case 'in-degree':
      return dict.structureInDegree;
    case 'aoe-events':
      return dict.structureAoeEvents;
    case 'component-groups':
      return dict.structureComponentGroups;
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

export function GraphStructurePanel({
  open,
  onToggleOpen,
  nodes,
  edges = [],
  directed = false,
  weighted = true,
  steps = [],
  currentStepIndex = 0,
  step,
  dict,
}: GraphStructurePanelProps) {
  const { locale } = usePreferences();
  const [drawerTab, setDrawerTab] = useState<'state' | 'representation'>('state');
  const { vertexSetText, edgeSetText } = formatGraphSets(nodes, edges, directed);
  const isEn = locale === 'en';
  const structureTitle = getStructureTitle(step, dict);
  const stepMessage = formatStepMessage(step, dict);
  const hasExamTable =
    step?.algorithm === 'dijkstra' ||
    step?.algorithm === 'prim' ||
    step?.algorithm === 'kruskal';

  if (!open) {
    return (
      <>
        {/* 手機版：浮動迷你膠囊，把 100% 畫布寬度留給觸控操作 */}
        <button
          type="button"
          onClick={onToggleOpen}
          title={isEn ? 'Expand data structure drawer' : '展開資料結構側邊欄'}
          className="fixed bottom-4 right-3 z-20 flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/95 px-3 py-2 text-xs font-bold text-indigo-700 shadow-lg backdrop-blur lg:hidden dark:border-indigo-500/40 dark:bg-slate-900/95 dark:text-indigo-200"
        >
          <span>◀</span>
          <span>{isEn ? 'State / Tables' : '狀態與課本表'}</span>
        </button>

        {/* 桌面版：優雅右側收合細條 */}
        <aside className="hidden w-10 shrink-0 flex-col items-center border-l border-slate-200 bg-white py-3 lg:flex dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={onToggleOpen}
            title={isEn ? 'Expand data structure drawer' : '展開資料結構側邊欄'}
            className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
          >
            ◀
          </button>
          <span
            className="mt-3 text-[11px] font-bold tracking-widest text-slate-400"
            style={{ writingMode: 'vertical-rl' }}
          >
            {isEn ? 'DATA' : '資料結構'}
          </span>
        </aside>
      </>
    );
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onToggleOpen}
        className="fixed inset-0 z-20 bg-slate-950/30 backdrop-blur-[1px] lg:hidden"
      />
      <aside className="absolute inset-y-0 right-0 z-30 flex w-80 max-w-[90vw] shrink-0 flex-col border-l border-slate-200 bg-white shadow-xl lg:static lg:z-auto lg:shadow-none dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setDrawerTab('state')}
            className={`rounded-md px-2 py-1 transition ${
              drawerTab === 'state'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {isEn ? 'Live State' : '即時狀態'}
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('representation')}
            className={`rounded-md px-2 py-1 transition ${
              drawerTab === 'representation'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {isEn ? 'Representations' : '課本表示法'}
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          title={isEn ? 'Collapse drawer' : '收合側邊欄'}
          className="rounded-md px-1.5 py-0.5 text-xs font-bold text-slate-500 hover:bg-slate-100"
        >
          ▶
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {drawerTab === 'representation' ? (
          <GraphRepresentationPanel
            isEn={isEn}
            nodes={nodes}
            edges={edges}
            directed={directed}
            weighted={weighted}
          />
        ) : (
          <>
        {/* 課本標準記法：預設折疊為精簡列，點擊展開檢視完整 V 與 E 集合 */}
        <details className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[11px] leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
          <summary className="cursor-pointer select-none font-sans text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {directed
              ? isEn
                ? `Directed · G = (V, E) · |V|=${nodes.length}, |E|=${edges.length}`
                : `有向圖 G=(V,E) · |V|=${nodes.length}, |E|=${edges.length}`
              : isEn
                ? `Undirected · G = (V, E) · |V|=${nodes.length}, |E|=${edges.length}`
                : `無向圖 G=(V,E) · |V|=${nodes.length}, |E|=${edges.length}`}
          </summary>
          <div className="mt-1.5 break-all">{vertexSetText}</div>
          <div className="mt-0.5 break-all">{edgeSetText}</div>
        </details>
        {/* 目前步驟說明與 MST 總權重 */}
        {stepMessage && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-medium text-indigo-900">
            <div className="leading-relaxed">{stepMessage}</div>
            {step?.mstTotalWeight !== undefined && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                <span>{dict.mstTotalWeightLabel}:</span>
                <span className="font-mono">{step.mstTotalWeight}</span>
              </div>
            )}
          </div>
        )}

        {/* 背後資料結構（Queue / Stack / Min-Heap / Union-Find） */}
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {structureTitle}
          </h3>
          <div className="mt-1.5 flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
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
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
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

        {/* 距離表 dist[]／考試步驟表／DAG・AOE・連通性專屬分析表 */}
        {step?.dagMeta || step?.aoeMetrics || step?.connectivityMeta ? (
          <GraphAnalysisTables
            isEn={isEn}
            nodes={nodes}
            dagMeta={step.dagMeta}
            aoeMetrics={step.aoeMetrics}
            connectivityMeta={step.connectivityMeta}
          />
        ) : hasExamTable ? (
          <GraphExamTables
            isEn={isEn}
            nodes={nodes}
            edges={edges}
            weighted={weighted}
            steps={steps}
            currentStepIndex={currentStepIndex}
            step={step}
          />
        ) : (
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {dict.distanceTableTitle}
            </h3>
            <div className="mt-1.5 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-2.5 py-1.5 font-semibold">{dict.colNode}</th>
                    <th className="px-2.5 py-1.5 font-semibold">{dict.colDist}</th>
                    <th className="px-2.5 py-1.5 font-semibold">{dict.colPrev}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {nodes.map((node) => {
                    const dist = step?.distances[node.id];
                    const prev = step?.predecessors[node.id];
                    const isCurrent = step?.currentNodeId === node.id;
                    return (
                      <tr
                        key={node.id}
                        className={
                          isCurrent ? 'bg-amber-50 font-semibold text-amber-900' : 'text-slate-700'
                        }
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
        )}
          </>
        )}
      </div>
    </aside>
    </>
  );
}
