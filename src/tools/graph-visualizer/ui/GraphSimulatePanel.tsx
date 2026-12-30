import { useState } from 'react';
import type { GraphGlossaryEntry } from '../logic/glossary';
import type { GraphDictionary } from '../logic/i18n';
import type { GraphAlgorithmId, GraphPresetId } from '../logic/types';
import { GraphNotationForm } from './GraphNotationForm';

interface GraphSimulatePanelProps {
  readonly isEn: boolean;
  readonly dict: GraphDictionary;
  readonly presetId: GraphPresetId;
  readonly algorithm: GraphAlgorithmId;
  readonly requiresStartNode: boolean;
  readonly effectiveStartId: string;
  readonly nodes: readonly { readonly id: string; readonly label: string }[];
  readonly directed: boolean;
  readonly weighted: boolean;
  readonly showGlossary: boolean;
  readonly glossaryEntry: GraphGlossaryEntry;
  readonly statusMessage: string | null;
  readonly notationInput: string;
  readonly onPresetChange: (presetId: GraphPresetId) => void;
  readonly onAlgorithmChange: (algorithm: GraphAlgorithmId) => void;
  readonly onStartNodeChange: (nodeId: string) => void;
  readonly onDirectedChange: (directed: boolean) => void;
  readonly onWeightedChange: (weighted: boolean) => void;
  readonly onToggleGlossary: () => void;
  readonly onNotationChange: (value: string) => void;
  readonly onNotationSubmit: () => void;
}

export function GraphSimulatePanel({
  isEn,
  dict,
  presetId,
  algorithm,
  requiresStartNode,
  effectiveStartId,
  nodes,
  directed,
  weighted,
  showGlossary,
  glossaryEntry,
  statusMessage,
  notationInput,
  onPresetChange,
  onAlgorithmChange,
  onStartNodeChange,
  onDirectedChange,
  onWeightedChange,
  onToggleGlossary,
  onNotationChange,
  onNotationSubmit,
}: GraphSimulatePanelProps) {
  const [showNotation, setShowNotation] = useState(false);

  return (
    <div className="border-b border-slate-200 bg-white px-3 py-2 text-xs sm:px-4 sm:py-2.5 lg:px-5 lg:py-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 lg:gap-4">
        <div className="col-span-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3 lg:gap-4">
          <label className="flex min-w-0 flex-col gap-0.5 font-medium text-slate-700 sm:flex-row sm:items-center sm:gap-2 dark:text-slate-300">
            <span className="text-[10px] text-slate-500 sm:text-xs sm:text-slate-700 dark:text-slate-400">
              {dict.presetLabel}
            </span>
            <select
              data-demo-id="graph-preset-select"
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value as GraphPresetId)}
              className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 sm:w-auto lg:px-2.5 lg:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <optgroup label={dict.presetGroupBasic}>
                <option value="undirected-connected">{dict.presetUndirected}</option>
                <option value="directed-weighted">{dict.presetDirectedWeighted}</option>
                <option value="disconnected">{dict.presetDisconnected}</option>
                <option value="negative-weight">{dict.presetNegativeWeight}</option>
              </optgroup>
              <optgroup label={dict.presetGroupHorowitz}>
                <option value="horowitz-mst">{dict.presetHorowitzMst}</option>
                <option value="horowitz-dijkstra">{dict.presetHorowitzDijkstra}</option>
                <option value="horowitz-aov">{dict.presetHorowitzAov}</option>
                <option value="horowitz-aoe">{dict.presetHorowitzAoe}</option>
              </optgroup>
            </select>
          </label>

          <label className="flex min-w-0 flex-col gap-0.5 font-medium text-slate-700 sm:flex-row sm:items-center sm:gap-2 dark:text-slate-300">
            <span className="text-[10px] text-slate-500 sm:text-xs sm:text-slate-700 dark:text-slate-400">
              {dict.algorithmLabel}
            </span>
            <select
              data-demo-id="graph-algo-select"
              value={algorithm}
              onChange={(e) => onAlgorithmChange(e.target.value as GraphAlgorithmId)}
              className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 sm:w-auto lg:px-2.5 lg:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <optgroup label={dict.algoGroupTraversal}>
                <option value="bfs">{dict.algoBfs}</option>
                <option value="dfs">{dict.algoDfs}</option>
              </optgroup>
              <optgroup label={dict.algoGroupShortestPath}>
                <option value="dijkstra">{dict.algoDijkstra}</option>
              </optgroup>
              <optgroup label={dict.algoGroupMst}>
                <option value="prim">{dict.algoPrim}</option>
                <option value="kruskal">{dict.algoKruskal}</option>
                <option value="sollin">{dict.algoSollin}</option>
              </optgroup>
              <optgroup label={dict.algoGroupDagAnalysis}>
                <option value="aov-topo">{dict.algoAovTopo}</option>
                <option value="aoe-cpm">{dict.algoAoeCpm}</option>
                <option value="connectivity">{dict.algoConnectivity}</option>
              </optgroup>
            </select>
          </label>

          <div className="col-span-2 flex flex-wrap items-center gap-2.5 sm:col-span-1 lg:gap-3.5 lg:border-l lg:border-slate-200 lg:pl-4 dark:lg:border-slate-700/80">
            <label className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <span>{dict.startNodeLabel}</span>
              {requiresStartNode ? (
                <select
                  data-demo-id="graph-start-select"
                  value={effectiveStartId}
                  onChange={(e) => onStartNodeChange(e.target.value)}
                  disabled={nodes.length === 0}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 lg:px-2.5 lg:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {nodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  {dict.startNodeGlobalHint}
                </span>
              )}
            </label>

            <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={directed}
                onChange={(e) => onDirectedChange(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
              />
              <span>{dict.directedLabel}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={weighted}
                onChange={(e) => onWeightedChange(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
              />
              <span>{dict.weightedLabel}</span>
            </label>
          </div>
        </div>

        <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 lg:border-l lg:border-slate-200 lg:pl-4 dark:lg:border-slate-700/80">
          <button
            type="button"
            data-demo-id="graph-notation-toggle"
            onClick={() => setShowNotation((prev) => !prev)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 lg:px-3 lg:py-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {showNotation
              ? isEn
                ? 'Notation ▲'
                : '記法生圖 ▲'
              : isEn
                ? '✎ Notation'
                : '✎ 記法生圖'}
          </button>
          <button
            type="button"
            data-demo-id="graph-glossary-toggle"
            onClick={onToggleGlossary}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 lg:px-3 lg:py-1.5 dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-200"
          >
            {showGlossary
              ? isEn
                ? 'Concept ▲'
                : '名詞卡 ▲'
              : isEn
                ? '📖 Concept ▼'
                : '📖 名詞與複雜度 ▼'}
          </button>
        </div>
      </div>

      {showGlossary && (
        <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-slate-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-slate-200">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-indigo-900 dark:text-indigo-200">
            <span>{glossaryEntry.title}</span>
            <span className="rounded bg-white px-2 py-0.5 text-[11px] text-indigo-700 ring-1 ring-indigo-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-indigo-500/30">
              {glossaryEntry.structure}
            </span>
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
              {glossaryEntry.complexity}
            </span>
          </div>
          <p className="mt-1 leading-relaxed">{glossaryEntry.summary}</p>
        </div>
      )}

      {statusMessage ? (
        <p className="mt-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
          {statusMessage}
        </p>
      ) : null}

      {showNotation ? (
        <GraphNotationForm
          isEn={isEn}
          value={notationInput}
          onChange={onNotationChange}
          onSubmit={onNotationSubmit}
        />
      ) : null}
    </div>
  );
}
