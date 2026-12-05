import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { usePreferences } from '../../../shell/preferences';
import { playStepTone, playUiClick } from '../../../shell/sound';
import { usePlaybackShortcuts } from '../../../shell/usePlaybackShortcuts';
import { useStepPlayback } from '../../../shell/useStepPlayback';
import { generateGraphSteps } from '../logic/algorithms';
import { getGraphDictionary } from '../logic/i18n';
import { GRAPH_PRESETS } from '../logic/presets';
import type {
  GraphAlgoError,
  GraphAlgorithmId,
  GraphModel,
  GraphPresetId,
} from '../logic/types';
import { GraphCanvas } from './GraphCanvas';
import type { GraphEditMode } from './GraphCanvas';
import { GraphStructurePanel } from './GraphStructurePanel';

type ControlTab = 'simulate' | 'edit';

const SPEED_OPTIONS = [
  { label: '0.5x', ms: 1200 },
  { label: '1x', ms: 700 },
  { label: '1.5x', ms: 420 },
  { label: '2x', ms: 240 },
] as const;

function nextNodeLabel(existingIds: readonly string[]): string {
  const used = new Set(existingIds);
  for (let code = 65; code <= 90; code += 1) {
    const ch = String.fromCharCode(code);
    if (!used.has(ch)) return ch;
  }
  let n = 1;
  while (used.has(`N${n}`)) n += 1;
  return `N${n}`;
}

export function GraphVisualizerTool() {
  const { locale } = usePreferences();
  const dict = getGraphDictionary(locale);

  const [activeTab, setActiveTab] = useState<ControlTab>('simulate');
  const [presetId, setPresetId] = useState<GraphPresetId>('undirected-connected');
  const [graph, setGraph] = useState<GraphModel>(() => GRAPH_PRESETS['undirected-connected'].graph);
  const [algorithm, setAlgorithm] = useState<GraphAlgorithmId>('bfs');
  const [startNodeId, setStartNodeId] = useState<string>(
    GRAPH_PRESETS['undirected-connected'].defaultStartNodeId,
  );

  const [speedMs, setSpeedMs] = useState<number>(700);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const lastSoundStepRef = useRef<string>('');

  const [editMode, setEditMode] = useState<GraphEditMode>('drag');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [edgeSourceNodeId, setEdgeSourceNodeId] = useState<string | null>(null);
  const [newEdgeWeight, setNewEdgeWeight] = useState<number>(3);

  const effectiveStartId = useMemo(() => {
    if (graph.nodes.some((n) => n.id === startNodeId)) return startNodeId;
    return graph.nodes[0]?.id ?? '';
  }, [graph.nodes, startNodeId]);

  const algoResult = useMemo(
    () => generateGraphSteps(graph, algorithm, effectiveStartId),
    [graph, algorithm, effectiveStartId],
  );

  const steps = algoResult.ok ? algoResult.value : [];
  const playback = useStepPlayback({ totalSteps: steps.length, speedMs });
  const clampedStepIndex = playback.stepIndex;
  const isPlaying = playback.isPlaying;
  const currentStep = steps[clampedStepIndex] ?? null;

  useEffect(() => {
    if (!soundEnabled || !currentStep || clampedStepIndex === 0) {
      return;
    }
    const signature = `${algorithm}:${clampedStepIndex}:${currentStep.messageKey}`;
    if (lastSoundStepRef.current === signature) {
      return;
    }
    lastSoundStepRef.current = signature;
    if (currentStep.messageKey === 'stepDone') {
      playStepTone('found', clampedStepIndex);
    } else if (
      currentStep.messageKey === 'stepMstPickEdge' ||
      currentStep.messageKey === 'stepRelax'
    ) {
      playStepTone('swap', clampedStepIndex);
    } else {
      playStepTone('step', clampedStepIndex);
    }
  }, [soundEnabled, currentStep, clampedStepIndex, algorithm]);

  usePlaybackShortcuts({
    enabled: activeTab === 'simulate' && algoResult.ok && steps.length > 1,
    onTogglePlay: playback.toggle,
    onNext: playback.next,
    onPrev: playback.prev,
    onReset: playback.reset,
  });

  const stopAndResetPlayback = () => {
    lastSoundStepRef.current = '';
    playback.reset();
  };

  const handlePresetChange = (nextPresetId: GraphPresetId) => {
    const preset = GRAPH_PRESETS[nextPresetId];
    setPresetId(nextPresetId);
    setGraph(preset.graph);
    setStartNodeId(preset.defaultStartNodeId);
    setSelectedNodeId(null);
    setEdgeSourceNodeId(null);
    stopAndResetPlayback();
  };

  const handleMoveNode = (nodeId: string, x: number, y: number) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((node) => (node.id === nodeId ? { ...node, x, y } : node)),
    }));
  };

  const handleCanvasAddNode = (x: number, y: number) => {
    setGraph((prev) => {
      const label = nextNodeLabel(prev.nodes.map((n) => n.id));
      return {
        ...prev,
        nodes: [...prev.nodes, { id: label, label, x, y }],
      };
    });
    stopAndResetPlayback();
  };

  const handleSelectNode = (nodeId: string) => {
    if (activeTab === 'edit' && editMode === 'add-edge') {
      if (!edgeSourceNodeId) {
        setEdgeSourceNodeId(nodeId);
        setSelectedNodeId(nodeId);
        return;
      }
      const source = edgeSourceNodeId;
      const edgeId = `e-${source}-${nodeId}-${Date.now()}`;
      setGraph((prev) => ({
        ...prev,
        edges: [
          ...prev.edges,
          { id: edgeId, from: source, to: nodeId, weight: Number.isFinite(newEdgeWeight) ? newEdgeWeight : 1 },
        ],
      }));
      setEdgeSourceNodeId(null);
      setSelectedNodeId(nodeId);
      stopAndResetPlayback();
      return;
    }

    setSelectedNodeId(nodeId);
    if (activeTab === 'simulate') {
      setStartNodeId(nodeId);
      stopAndResetPlayback();
    }
  };

  const handleDeleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== selectedNodeId),
      edges: prev.edges.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId),
    }));
    setSelectedNodeId(null);
    setEdgeSourceNodeId(null);
    stopAndResetPlayback();
  };

  const handleClearGraph = () => {
    setGraph((prev) => ({ ...prev, nodes: [], edges: [] }));
    setSelectedNodeId(null);
    setEdgeSourceNodeId(null);
    stopAndResetPlayback();
  };

  const formatError = (error: GraphAlgoError): string => {
    switch (error.code) {
      case 'EMPTY_GRAPH':
        return dict.errEmptyGraph;
      case 'START_NODE_NOT_FOUND':
        return dict.errStartNodeNotFound;
      case 'NEGATIVE_WEIGHT_NOT_SUPPORTED':
        return error.detail ? `${dict.errNegativeWeight} (${error.detail})` : dict.errNegativeWeight;
      case 'DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST':
        return dict.errDirectedMst;
    }
  };

  const animDurationMs = Math.max(120, Math.round(speedMs * 0.45));

  return (
    <div
      className="mx-auto flex h-full max-w-7xl flex-col gap-3 p-4"
      style={{ '--anim-duration': `${animDurationMs}ms` } as CSSProperties}
    >
      {/* 頂部主頁籤與精簡控制列 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 pr-36">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('simulate');
                setEditMode('drag');
                setEdgeSourceNodeId(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'simulate'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {dict.tabSimulate}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('edit');
                playback.pause();
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'edit'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {dict.tabEdit}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
            <label className="flex items-center gap-1.5 font-medium">
              <span>{dict.presetLabel}</span>
              <select
                value={presetId}
                onChange={(e) => handlePresetChange(e.target.value as GraphPresetId)}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
              >
                <option value="undirected-connected">{dict.presetUndirected}</option>
                <option value="directed-weighted">{dict.presetDirectedWeighted}</option>
                <option value="disconnected">{dict.presetDisconnected}</option>
                <option value="negative-weight">{dict.presetNegativeWeight}</option>
              </select>
            </label>

            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={graph.directed}
                onChange={(e) => {
                  setGraph((prev) => ({ ...prev, directed: e.target.checked }));
                  stopAndResetPlayback();
                }}
              />
              <span>{dict.directedLabel}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={graph.weighted}
                onChange={(e) => {
                  setGraph((prev) => ({ ...prev, weighted: e.target.checked }));
                  stopAndResetPlayback();
                }}
              />
              <span>{dict.weightedLabel}</span>
            </label>
          </div>
        </div>

        {/* 頁籤內容列 */}
        {activeTab === 'simulate' ? (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 font-medium text-slate-700">
                <span>{dict.algorithmLabel}</span>
                <select
                  value={algorithm}
                  onChange={(e) => {
                    setAlgorithm(e.target.value as GraphAlgorithmId);
                    stopAndResetPlayback();
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                >
                  <option value="bfs">{dict.algoBfs}</option>
                  <option value="dfs">{dict.algoDfs}</option>
                  <option value="dijkstra">{dict.algoDijkstra}</option>
                  <option value="prim">{dict.algoPrim}</option>
                  <option value="kruskal">{dict.algoKruskal}</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5 font-medium text-slate-700">
                <span>{dict.startNodeLabel}</span>
                <select
                  value={effectiveStartId}
                  onChange={(e) => {
                    setStartNodeId(e.target.value);
                    stopAndResetPlayback();
                  }}
                  disabled={graph.nodes.length === 0}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                >
                  {graph.nodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* 播放控制 */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                disabled={!algoResult.ok || steps.length <= 1}
                onClick={() => {
                  if (soundEnabled) playUiClick();
                  playback.toggle();
                }}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                {isPlaying ? dict.pause : dict.play}
              </button>
              <button
                type="button"
                disabled={!algoResult.ok || clampedStepIndex <= 0}
                onClick={() => {
                  if (soundEnabled) playUiClick();
                  playback.prev();
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {dict.prevStep}
              </button>
              <button
                type="button"
                disabled={!algoResult.ok || clampedStepIndex >= steps.length - 1}
                onClick={() => {
                  if (soundEnabled) playUiClick();
                  playback.next();
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {dict.nextStep}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (soundEnabled) playUiClick();
                  stopAndResetPlayback();
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                {dict.reset}
              </button>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                {soundEnabled ? dict.soundOn : dict.soundMuted}
              </button>
              <label className="ml-1 flex items-center gap-1 text-slate-600">
                <span>{dict.speedLabel}</span>
                <select
                  value={speedMs}
                  onChange={(e) => setSpeedMs(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs text-slate-800"
                >
                  {SPEED_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.ms}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              {algoResult.ok && (
                <span className="ml-1 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700">
                  {dict.stepCounter} {clampedStepIndex + 1}/{steps.length}
                </span>
              )}
              <span className="hidden text-[11px] text-slate-500 xl:inline">
                {dict.shortcutsHint}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['drag', dict.modeSelectDrag],
                  ['add-node', dict.modeAddNode],
                  ['add-edge', dict.modeAddEdge],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setEditMode(mode);
                    setEdgeSourceNodeId(null);
                  }}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold ${
                    editMode === mode
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}

              {editMode === 'add-edge' && (
                <label className="ml-1 flex items-center gap-1.5 text-slate-700">
                  <span>{dict.edgeWeightLabel}</span>
                  <input
                    type="number"
                    value={newEdgeWeight}
                    onChange={(e) => setNewEdgeWeight(Number(e.target.value))}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                  />
                </label>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!selectedNodeId}
                onClick={handleDeleteSelectedNode}
                className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                {dict.deleteSelectedNode}
              </button>
              <button
                type="button"
                onClick={handleClearGraph}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                {dict.clearGraph}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 錯誤或編輯提示條 */}
      {!algoResult.ok && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
          {formatError(algoResult.error)}
        </div>
      )}
      {activeTab === 'edit' && edgeSourceNodeId && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {dict.selectEdgeTargetHint} ({edgeSourceNodeId})
        </div>
      )}

      {/* 主工作區：左側 SVG 畫布 ＋ 右側資料結構教學面板 */}
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-2 lg:col-span-8">
          <GraphCanvas
            graph={graph}
            step={currentStep}
            startNodeId={effectiveStartId}
            editMode={activeTab === 'edit' ? editMode : 'drag'}
            selectedNodeId={selectedNodeId}
            edgeSourceNodeId={edgeSourceNodeId}
            onMoveNode={handleMoveNode}
            onSelectNode={handleSelectNode}
            onCanvasAddNode={handleCanvasAddNode}
          />
          {/* 圖例 */}
          <div className="flex flex-wrap items-center gap-4 px-1 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border-2 border-indigo-500 bg-indigo-50" />
              {dict.legendStart}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border-2 border-amber-600 bg-amber-400" />
              {dict.legendCurrent}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border-2 border-emerald-700 bg-emerald-500" />
              {dict.legendVisited}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-4 rounded bg-emerald-500" />
              {dict.legendTreeEdge}
            </span>
          </div>
        </div>

        <div className="lg:col-span-4">
          <GraphStructurePanel graph={graph} step={currentStep} dict={dict} />
        </div>
      </div>
    </div>
  );
}
