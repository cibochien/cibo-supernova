import { useMemo, useState } from 'react';
import {
  buildCompressedArrayRepresentation,
  buildWeightedAdjacencyList,
  buildWeightedAdjacencyMatrix,
} from '../logic/representations';
import type {
  CompressedArrayRepresentation,
  WeightedAdjacencyListRow,
  WeightedAdjacencyMatrix,
} from '../logic/representations';
import type { GraphEdge, GraphNode } from '../logic/types';

type RepresentationTab = 'matrix' | 'list' | 'compressed';

interface GraphRepresentationPanelProps {
  readonly isEn: boolean;
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  readonly edges: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[];
  readonly directed: boolean;
  readonly weighted: boolean;
}

function MatrixView({
  isEn,
  directed,
  data,
}: {
  readonly isEn: boolean;
  readonly directed: boolean;
  readonly data: WeightedAdjacencyMatrix;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="font-bold text-slate-700">
          {isEn ? 'Weighted Adjacency Matrix' : '加權相鄰矩陣'}
        </span>
        <span className="font-mono text-[10px]">
          {isEn ? 'diag=0 · none=∞' : '對角 0 · 無邊 ∞'}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full border-collapse text-center font-mono text-[11px]">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="border-b border-r border-slate-200 px-1.5 py-1 font-sans">
                {directed ? 'u\\v' : 'V'}
              </th>
              {data.nodes.map((col) => (
                <th key={col.id} className="border-b border-slate-200 px-1.5 py-1 font-bold">
                  {col.label}
                </th>
              ))}
              <th className="border-b border-l border-slate-200 bg-indigo-50 px-1.5 py-1 font-sans text-[10px] font-bold text-indigo-700">
                {isEn ? 'RowΣ' : '列總合'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data.nodes.map((rowNode, r) => (
              <tr key={rowNode.id}>
                <th className="border-r border-slate-200 bg-slate-50 px-1.5 py-1 font-bold text-slate-700">
                  {rowNode.label}
                </th>
                {data.matrix[r]?.map((cell, c) => (
                  <td
                    key={`${rowNode.id}-${c}`}
                    className={`px-1.5 py-1 ${
                      r === c
                        ? 'bg-slate-50 text-slate-400'
                        : cell === null
                          ? 'text-slate-300'
                          : 'font-semibold text-slate-800'
                    }`}
                  >
                    {cell === null ? '∞' : cell}
                  </td>
                ))}
                <td className="border-l border-slate-200 bg-indigo-50/60 px-1.5 py-1 font-bold text-indigo-800">
                  {data.rowSums[r]}
                </td>
              </tr>
            ))}
            <tr className="bg-indigo-50/70 font-bold text-indigo-800">
              <th className="border-r border-slate-200 px-1.5 py-1 font-sans text-[10px]">
                {isEn ? 'ColΣ' : '行總合'}
              </th>
              {data.colSums.map((sum, c) => (
                <td key={`col-sum-${c}`} className="px-1.5 py-1">
                  {sum}
                </td>
              ))}
              <td className="border-l border-slate-200 px-1.5 py-1 text-slate-400">—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdjacencyListView({
  isEn,
  weighted,
  rows,
}: {
  readonly isEn: boolean;
  readonly weighted: boolean;
  readonly rows: readonly WeightedAdjacencyListRow[];
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-bold text-slate-700">
        {isEn ? 'Weighted Adjacency List' : '加權相鄰串列'}
      </div>
      <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2 font-mono text-[11px]">
        {rows.map((row) => (
          <div key={row.nodeId} className="flex flex-wrap items-center gap-1">
            <span className="inline-flex min-w-[26px] justify-center rounded bg-slate-800 px-1.5 py-0.5 font-bold text-white">
              {row.nodeLabel}
            </span>
            <span className="text-slate-400">→</span>
            {row.items.length === 0 ? (
              <span className="text-slate-400">NULL</span>
            ) : (
              row.items.map((item, idx) => (
                <span key={`${item.edgeId}-${idx}`} className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center overflow-hidden rounded border border-indigo-200 bg-white">
                    <span className="px-1.5 py-0.5 font-bold text-indigo-800">{item.toLabel}</span>
                    {weighted ? (
                      <span className="border-l border-indigo-200 bg-indigo-50 px-1 py-0.5 text-[10px] text-indigo-700">
                        {item.weight}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-slate-400">→</span>
                </span>
              ))
            )}
            {row.items.length > 0 ? <span className="text-slate-400">NULL</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function CompressedArrayView({
  isEn,
  data,
}: {
  readonly isEn: boolean;
  readonly data: CompressedArrayRepresentation;
}) {
  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px]">
        <div className="font-bold text-indigo-900">
          {isEn ? 'Compressed 1D Array' : '壓縮一維陣列表示法'}
        </div>
        <div className="mt-0.5 font-mono text-[10px] text-indigo-700">{data.formulaLabel}</div>
      </div>

      <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
        <span className="inline-flex items-center gap-1 text-sky-800">
          <span className="inline-block h-2.5 w-2.5 rounded-xs border border-sky-300 bg-sky-100" />
          {isEn ? 'Vertices [0..n-1]' : '頂點區'}
        </span>
        <span className="inline-flex items-center gap-1 text-amber-800">
          <span className="inline-block h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-100" />
          {isEn ? 'Delimiter [n]' : '分割標記'}
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-800">
          <span className="inline-block h-2.5 w-2.5 rounded-xs border border-emerald-300 bg-emerald-100" />
          {isEn ? 'Edges [n+1..]' : '邊內容'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-2 font-mono">
        {data.cells.map((cell) => {
          const colorClass =
            cell.section === 'vertex'
              ? 'border-sky-300 bg-sky-50 text-sky-900'
              : cell.section === 'delimiter'
                ? 'border-amber-400 bg-amber-100 text-amber-950'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900';
          return (
            <div
              key={cell.index}
              title={
                cell.section === 'vertex'
                  ? `${cell.ownerLabel} → index ${cell.value}`
                  : cell.section === 'delimiter'
                    ? `Sentinel = ${cell.value}`
                    : `${cell.ownerLabel} → ${cell.value}${cell.weight !== undefined ? ` (w=${cell.weight})` : ''}`
              }
              className={`flex min-w-[36px] flex-col items-center rounded border px-1 py-0.5 ${colorClass}`}
            >
              <span className="text-[9px] opacity-65">[{cell.index}]</span>
              <span className="text-[11px] font-bold">{cell.value}</span>
              <span className="text-[9px] opacity-75">
                {cell.section === 'edge' && cell.weight !== undefined
                  ? `w:${cell.weight}`
                  : (cell.ownerLabel ?? '')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GraphRepresentationPanel({
  isEn,
  nodes,
  edges,
  directed,
  weighted,
}: GraphRepresentationPanelProps) {
  const [activeRep, setActiveRep] = useState<RepresentationTab>('matrix');

  const matrixData = useMemo(
    () => (activeRep === 'matrix' ? buildWeightedAdjacencyMatrix(nodes, edges, directed, weighted) : null),
    [activeRep, nodes, edges, directed, weighted],
  );
  const listData = useMemo(
    () => (activeRep === 'list' ? buildWeightedAdjacencyList(nodes, edges, directed, weighted) : null),
    [activeRep, nodes, edges, directed, weighted],
  );
  const compressedData = useMemo(
    () =>
      activeRep === 'compressed'
        ? buildCompressedArrayRepresentation(nodes, edges, directed, weighted)
        : null,
    [activeRep, nodes, edges, directed, weighted],
  );

  if (nodes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
        {isEn ? 'Add nodes to inspect textbook representations.' : '請先建立節點以檢視課本表示法。'}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-[11px] font-semibold">
        {(
          [
            ['matrix', isEn ? 'Matrix' : '相鄰矩陣'],
            ['list', isEn ? 'Adj List' : '相鄰串列'],
            ['compressed', isEn ? '1D Array' : '壓縮陣列'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveRep(tab)}
            className={`rounded-md px-1.5 py-1 transition ${
              activeRep === tab
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeRep === 'matrix' && matrixData ? (
        <MatrixView isEn={isEn} directed={directed} data={matrixData} />
      ) : null}
      {activeRep === 'list' && listData ? (
        <AdjacencyListView isEn={isEn} weighted={weighted} rows={listData} />
      ) : null}
      {activeRep === 'compressed' && compressedData ? (
        <CompressedArrayView isEn={isEn} data={compressedData} />
      ) : null}
    </div>
  );
}
