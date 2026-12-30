import type {
  AoeStepMetrics,
  ConnectivityMeta,
  DagStepMeta,
  GraphNode,
} from '../logic/types';

interface GraphAnalysisTablesProps {
  readonly isEn: boolean;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly dagMeta?: DagStepMeta;
  readonly aoeMetrics?: AoeStepMetrics;
  readonly connectivityMeta?: ConnectivityMeta;
}

function DagAnalysisTable({
  isEn,
  nodes,
  dagMeta,
}: {
  readonly isEn: boolean;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly dagMeta: DagStepMeta;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isEn ? 'AOV In-Degree & Relations' : 'AOV 入度與先後繼表'}
        </span>
        {dagMeta.hasMultipleOrders ? (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
            {isEn ? 'Multiple Orders' : '多組拓撲解'}
          </span>
        ) : null}
        {dagMeta.cycleDetected ? (
          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
            {isEn ? 'Cycle Detected' : '偵測到迴路'}
          </span>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-2 py-1.5 font-semibold">{isEn ? 'Node' : '節點'}</th>
              <th className="px-2 py-1.5 font-semibold">{isEn ? 'In' : '入度'}</th>
              <th className="px-2 py-1.5 font-semibold">{isEn ? 'Pred / Succ' : '先行 / 後繼'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {nodes.map((node) => {
              const deg = dagMeta.inDegrees[node.id] ?? 0;
              const preds = dagMeta.predecessorsMap[node.id] ?? [];
              const succs = dagMeta.successorsMap[node.id] ?? [];
              const inCycle = dagMeta.cycleNodeIds.includes(node.id);
              return (
                <tr key={node.id} className={inCycle ? 'bg-rose-50 text-rose-900' : 'text-slate-700'}>
                  <td className="px-2 py-1.5 font-bold">{node.label}</td>
                  <td className="px-2 py-1.5 font-mono">{deg}</td>
                  <td className="px-2 py-1.5 font-mono text-[11px]">
                    {preds.join(',') || '—'} → {succs.join(',') || '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AoeAnalysisTable({
  isEn,
  aoeMetrics,
}: {
  readonly isEn: boolean;
  readonly aoeMetrics: AoeStepMetrics;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isEn ? 'AOE Activities (CPM)' : 'AOE 活動關鍵路徑表'}
        </span>
        {aoeMetrics.projectDuration !== null ? (
          <span className="rounded bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-800">
            {isEn ? `Min Time: ${aoeMetrics.projectDuration}` : `最短工期：${aoeMetrics.projectDuration}`}
          </span>
        ) : null}
      </div>

      {aoeMetrics.activities.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-1.5 py-1 font-semibold">{isEn ? 'Act' : '活動'}</th>
                <th className="px-1 py-1 font-semibold">EST</th>
                <th className="px-1 py-1 font-semibold">EFT</th>
                <th className="px-1 py-1 font-semibold">LST</th>
                <th className="px-1 py-1 font-semibold">LFT</th>
                <th className="px-1.5 py-1 font-semibold">Slack</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {aoeMetrics.activities.map((act) => (
                <tr
                  key={act.edgeId}
                  className={act.isCritical ? 'bg-rose-50 font-bold text-rose-900' : 'text-slate-700'}
                >
                  <td className="px-1.5 py-1">
                    {act.from}→{act.to}
                  </td>
                  <td className="px-1 py-1">{act.est}</td>
                  <td className="px-1 py-1">{act.eft}</td>
                  <td className="px-1 py-1">{act.lst}</td>
                  <td className="px-1 py-1">{act.lft}</td>
                  <td className="px-1.5 py-1">{act.slack}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
          {aoeMetrics.cycleDetected
            ? isEn
              ? 'Cycle detected: cannot compute critical path.'
              : '偵測到有向迴路，無法計算關鍵路徑。'
            : isEn
              ? 'Step to the end to inspect full EST/EFT/LST/LFT/Slack table.'
              : '播放至最後一步即可檢視完整 EST/EFT/LST/LFT/Slack 活動表。'}
        </p>
      )}
    </div>
  );
}

function ConnectivityAnalysisTable({
  isEn,
  nodes,
  meta,
}: {
  readonly isEn: boolean;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly meta: ConnectivityMeta;
}) {
  const typeLabelMap = {
    connected: isEn ? 'Connected' : '連通圖',
    disconnected: isEn ? 'Disconnected' : '不連通圖',
    'strongly-connected': isEn ? 'Strongly Connected' : '強連通有向圖',
    'weakly-connected': isEn ? 'Weakly Connected' : '弱連通有向圖',
  } as const;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {meta.mode === 'directed-scc'
            ? isEn
              ? 'SCC & In/Out Degrees'
              : '強連通元件與分支度'
            : isEn
              ? 'Components & Degrees'
              : '連通元件與分支度'}
        </span>
        <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
          {typeLabelMap[meta.connectivityType]}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-2 py-1.5 font-semibold">{isEn ? 'Node' : '節點'}</th>
              {meta.mode === 'directed-scc' ? (
                <>
                  <th className="px-2 py-1.5 font-semibold">in</th>
                  <th className="px-2 py-1.5 font-semibold">out</th>
                </>
              ) : (
                <th className="px-2 py-1.5 font-semibold">{isEn ? 'Degree' : '分支度'}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-mono">
            {nodes.map((node) => {
              const deg = meta.degrees[node.id] ?? { in: 0, out: 0 };
              return (
                <tr key={node.id} className="text-slate-700">
                  <td className="px-2 py-1 font-sans font-bold">{node.label}</td>
                  {meta.mode === 'directed-scc' ? (
                    <>
                      <td className="px-2 py-1">{deg.in}</td>
                      <td className="px-2 py-1">{deg.out}</td>
                    </>
                  ) : (
                    <td className="px-2 py-1">{deg.out}</td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GraphAnalysisTables({
  isEn,
  nodes,
  dagMeta,
  aoeMetrics,
  connectivityMeta,
}: GraphAnalysisTablesProps) {
  if (dagMeta) return <DagAnalysisTable isEn={isEn} nodes={nodes} dagMeta={dagMeta} />;
  if (aoeMetrics) return <AoeAnalysisTable isEn={isEn} aoeMetrics={aoeMetrics} />;
  if (connectivityMeta) return <ConnectivityAnalysisTable isEn={isEn} nodes={nodes} meta={connectivityMeta} />;
  return null;
}
