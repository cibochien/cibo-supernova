import { useMemo } from 'react';
import {
  buildDijkstraActionTable,
  buildKruskalExamTable,
  buildPrimExamTable,
} from '../logic/examTables';
import type {
  DijkstraActionRow,
  KruskalExamRow,
  PrimExamTable,
} from '../logic/examTables';
import type { GraphEdge, GraphNode, GraphStep } from '../logic/types';

interface GraphExamTablesProps {
  readonly isEn: boolean;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly edges: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[];
  readonly weighted: boolean;
  readonly steps: readonly GraphStep[];
  readonly currentStepIndex: number;
  readonly step: GraphStep | null;
}

function DijkstraTableView({
  isEn,
  nodes,
  rows,
}: {
  readonly isEn: boolean;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly rows: readonly DijkstraActionRow[];
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isEn ? 'Action of Shortest Path' : 'Dijkstra 逐回合距離表'}
        </h3>
        <span className="text-[10px] text-slate-400">
          {isEn ? 'Amber = updated' : '黃底 = 本輪更新'}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full border-collapse text-center font-mono text-[11px]">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="border-b border-r border-slate-200 px-1.5 py-1 font-sans">
                {isEn ? 'Rnd' : '輪'}
              </th>
              <th className="border-b border-r border-slate-200 px-1.5 py-1 font-sans">
                {isEn ? 'Pick' : '選出'}
              </th>
              {nodes.map((node) => (
                <th key={node.id} className="border-b border-slate-200 px-1.5 py-1 font-bold">
                  {node.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => (
              <tr
                key={row.round}
                className={row.isActive ? 'bg-indigo-50/80 font-bold' : 'text-slate-700'}
              >
                <td className="border-r border-slate-200 px-1.5 py-1 text-slate-500">
                  {row.round === 0 ? 'Init' : row.round}
                </td>
                <td className="border-r border-slate-200 px-1.5 py-1 font-bold text-indigo-800">
                  {row.selectedLabel}
                </td>
                {nodes.map((node) => {
                  const dist = row.distances[node.id];
                  const updated = row.updatedNodeIds.includes(node.id);
                  return (
                    <td
                      key={`${row.round}-${node.id}`}
                      className={`px-1.5 py-1 ${
                        updated ? 'bg-amber-100 font-bold text-amber-900' : ''
                      }`}
                    >
                      {dist === undefined ? '-' : Number.isFinite(dist) ? dist : '∞'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PrimTableView({
  isEn,
  table,
}: {
  readonly isEn: boolean;
  readonly table: PrimExamTable;
}) {
  return (
    <div className="space-y-2.5">
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isEn ? 'Selected MST Edges' : 'Prim 已選取邊表'}
        </h3>
        <div className="mt-1 overflow-hidden rounded-xl border border-slate-200">
          {table.selectedEdges.length === 0 ? (
            <p className="bg-slate-50 px-2.5 py-2 text-[11px] text-slate-400">
              {isEn ? 'No edges selected yet.' : '尚未選取任何邊。'}
            </p>
          ) : (
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-slate-100 font-sans text-slate-600">
                <tr>
                  <th className="px-2 py-1">#</th>
                  <th className="px-2 py-1">{isEn ? 'Edge' : '邊'}</th>
                  <th className="px-2 py-1">{isEn ? 'W' : '權重'}</th>
                  <th className="px-2 py-1">{isEn ? 'Sum' : '累計'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {table.selectedEdges.map((row) => (
                  <tr key={row.edgeId} className="bg-emerald-50/50 text-emerald-950">
                    <td className="px-2 py-1 text-slate-500">{row.order}</td>
                    <td className="px-2 py-1 font-bold">
                      ({row.fromLabel}, {row.toLabel})
                    </td>
                    <td className="px-2 py-1">{row.weight}</td>
                    <td className="px-2 py-1 font-bold text-emerald-700">{row.cumulativeWeight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isEn ? 'Candidate Frontier Edges' : '目前候選邊（Min-Heap）'}
        </h3>
        <div className="mt-1 overflow-hidden rounded-xl border border-slate-200">
          {table.candidateEdges.length === 0 ? (
            <p className="bg-slate-50 px-2.5 py-2 text-[11px] text-slate-400">
              {isEn ? 'No remaining candidate edges.' : '目前無待選候選邊。'}
            </p>
          ) : (
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-slate-100 font-sans text-slate-600">
                <tr>
                  <th className="px-2 py-1">{isEn ? 'Candidate' : '候選邊'}</th>
                  <th className="px-2 py-1">{isEn ? 'Key' : '權重'}</th>
                  <th className="px-2 py-1">{isEn ? 'Status' : '狀態'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {table.candidateEdges.map((cand) => (
                  <tr
                    key={cand.nodeId}
                    className={cand.isBestNext ? 'bg-amber-50 font-bold text-amber-900' : 'text-slate-700'}
                  >
                    <td className="px-2 py-1">
                      ({cand.fromLabel}, {cand.toLabel})
                    </td>
                    <td className="px-2 py-1">{cand.weight}</td>
                    <td className="px-2 py-1 font-sans text-[10px]">
                      {cand.isBestNext
                        ? isEn
                          ? 'Next Min'
                          : '下輪最小'
                        : isEn
                          ? 'Queued'
                          : '候選中'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function KruskalTableView({
  isEn,
  rows,
}: {
  readonly isEn: boolean;
  readonly rows: readonly KruskalExamRow[];
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isEn ? 'Kruskal Accept / Reject Table' : 'Kruskal 藍加／紅拒邊表'}
        </h3>
        <span className="text-[10px] text-slate-500">
          {isEn ? 'Blue=Add · Red=Cycle' : '藍加 · 紅拒'}
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="bg-slate-100 font-sans text-slate-600">
            <tr>
              <th className="px-2 py-1">#</th>
              <th className="px-2 py-1">{isEn ? 'Edge' : '邊'}</th>
              <th className="px-2 py-1">{isEn ? 'W' : '權重'}</th>
              <th className="px-2 py-1">{isEn ? 'Decision' : '判定'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => {
              const rowClass =
                row.status === 'accepted'
                  ? 'bg-sky-50 font-bold text-sky-900'
                  : row.status === 'rejected'
                    ? 'bg-rose-50 font-semibold text-rose-800 line-through'
                    : row.status === 'current'
                      ? 'bg-amber-50 font-bold text-amber-900'
                      : 'text-slate-500';
              const badge =
                row.status === 'accepted'
                  ? isEn
                    ? 'Add'
                    : '藍加'
                  : row.status === 'rejected'
                    ? isEn
                      ? 'Reject'
                      : '紅拒（成環）'
                    : row.status === 'current'
                      ? isEn
                        ? 'Check'
                        : '檢視中'
                      : isEn
                        ? 'Wait'
                        : '待審';
              return (
                <tr key={row.edgeId} className={rowClass}>
                  <td className="px-2 py-1">{row.rank}</td>
                  <td className="px-2 py-1">
                    ({row.fromLabel}, {row.toLabel})
                  </td>
                  <td className="px-2 py-1">{row.weight}</td>
                  <td className="px-2 py-1 font-sans text-[10px] no-underline">{badge}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GraphExamTables({
  isEn,
  nodes,
  edges,
  weighted,
  steps,
  currentStepIndex,
  step,
}: GraphExamTablesProps) {
  const dijkstraRows = useMemo(
    () =>
      step?.algorithm === 'dijkstra'
        ? buildDijkstraActionTable(nodes, steps, currentStepIndex)
        : [],
    [step?.algorithm, nodes, steps, currentStepIndex],
  );
  const primTable = useMemo(
    () => (step?.algorithm === 'prim' ? buildPrimExamTable(nodes, edges, weighted, step) : null),
    [step, nodes, edges, weighted],
  );
  const kruskalRows = useMemo(
    () =>
      step?.algorithm === 'kruskal' ? buildKruskalExamTable(nodes, edges, weighted, step) : [],
    [step, nodes, edges, weighted],
  );

  if (!step) return null;
  if (step.algorithm === 'dijkstra') {
    return <DijkstraTableView isEn={isEn} nodes={nodes} rows={dijkstraRows} />;
  }
  if (step.algorithm === 'prim' && primTable) {
    return <PrimTableView isEn={isEn} table={primTable} />;
  }
  if (step.algorithm === 'kruskal') {
    return <KruskalTableView isEn={isEn} rows={kruskalRows} />;
  }
  return null;
}
