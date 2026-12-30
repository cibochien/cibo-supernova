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
  return (
    <div className="border-b border-slate-200 bg-white px-5 py-3">
      <h2 className="mb-2 text-base font-bold text-slate-900">{dict.toolName}</h2>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 font-medium text-slate-700">
            <span>{dict.presetLabel}</span>
            <select
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value as GraphPresetId)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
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

          <label className="flex items-center gap-1.5 font-medium text-slate-700">
            <span>{dict.algorithmLabel}</span>
            <select
              value={algorithm}
              onChange={(e) => onAlgorithmChange(e.target.value as GraphAlgorithmId)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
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

          <label className="flex items-center gap-1.5 font-medium text-slate-700">
            <span>{dict.startNodeLabel}</span>
            {requiresStartNode ? (
              <select
                value={effectiveStartId}
                onChange={(e) => onStartNodeChange(e.target.value)}
                disabled={nodes.length === 0}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
              >
                {nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.label}
                  </option>
                ))}
              </select>
            ) : (
              <span className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-xs text-slate-500">
                {dict.startNodeGlobalHint}
              </span>
            )}
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-700">
            <input
              type="checkbox"
              checked={directed}
              onChange={(e) => onDirectedChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            <span>{dict.directedLabel}</span>
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-700">
            <input
              type="checkbox"
              checked={weighted}
              onChange={(e) => onWeightedChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
            />
            <span>{dict.weightedLabel}</span>
          </label>
        </div>

        <button
          type="button"
          onClick={onToggleGlossary}
          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
        >
          {showGlossary
            ? isEn
              ? 'Hide Concept Card ▲'
              : '收合名詞白話卡 ▲'
            : isEn
              ? '📖 Concept & Complexity ▼'
              : '📖 演算法名詞與複雜度 ▼'}
        </button>
      </div>

      {showGlossary && (
        <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-slate-700">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-indigo-900">
            <span>{glossaryEntry.title}</span>
            <span className="rounded bg-white px-2 py-0.5 text-[11px] text-indigo-700 ring-1 ring-indigo-200">
              {glossaryEntry.structure}
            </span>
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
              {glossaryEntry.complexity}
            </span>
          </div>
          <p className="mt-1 leading-relaxed text-slate-700">{glossaryEntry.summary}</p>
        </div>
      )}

      {statusMessage ? <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p> : null}

      <GraphNotationForm
        isEn={isEn}
        value={notationInput}
        onChange={onNotationChange}
        onSubmit={onNotationSubmit}
      />
    </div>
  );
}
