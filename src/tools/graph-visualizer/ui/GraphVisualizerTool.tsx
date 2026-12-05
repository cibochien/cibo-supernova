import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react';
import { PlaybackBar } from '../../../shell/PlaybackBar';
import { adjustAnimationSpeedMs, computeMotionDurationMs } from '../../../shell/playbackSpeed';
import { usePreferences } from '../../../shell/preferences';
import { playStepTone, playUiClick } from '../../../shell/sound';
import { usePlaybackShortcuts } from '../../../shell/usePlaybackShortcuts';
import { useStepPlayback } from '../../../shell/useStepPlayback';
import { generateGraphSteps } from '../logic/algorithms';
import { GRAPH_GLOSSARY } from '../logic/glossary';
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

  const [speedMs, setSpeedMs] = useState<number>(550);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [soundVolume, setSoundVolume] = useState<number>(0.7);
  const [showGlossary, setShowGlossary] = useState<boolean>(false);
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
      playStepTone('found', clampedStepIndex, soundVolume);
    } else if (
      currentStep.messageKey === 'stepMstPickEdge' ||
      currentStep.messageKey === 'stepRelax'
    ) {
      playStepTone('swap', clampedStepIndex, soundVolume);
    } else {
      playStepTone('step', clampedStepIndex, soundVolume);
    }
  }, [soundEnabled, soundVolume, currentStep, clampedStepIndex, algorithm]);

  usePlaybackShortcuts({
    enabled: activeTab === 'simulate' && algoResult.ok && steps.length > 1,
    onTogglePlay: playback.toggle,
    onNext: playback.next,
    onPrev: playback.prev,
    onReset: () => {
      lastSoundStepRef.current = '';
      playback.reset();
    },
    onSpeedFaster: () => setSpeedMs((prev) => adjustAnimationSpeedMs(prev, 'faster')),
    onSpeedSlower: () => setSpeedMs((prev) => adjustAnimationSpeedMs(prev, 'slower')),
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

  const animDurationMs = computeMotionDurationMs(speedMs);
  const glossaryEntry = GRAPH_GLOSSARY[locale][algorithm];

  const handleWorkspaceClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!soundEnabled) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest('button');
    if (!btn || btn.disabled || btn.dataset.skipUiClick === 'true') return;
    playUiClick(soundVolume);
  };

  return (
    <div
      className="flex h-full flex-col overflow-hidden bg-slate-50"
      style={{ '--anim-duration': `${animDurationMs}ms` } as CSSProperties}
      onClickCapture={handleWorkspaceClickCapture}
    >
      {/* 頂部主頁籤列（完全對齊樹狀圖模擬器結構） */}
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-100/90 px-4 py-2 pr-44">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-0.5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveTab('simulate');
              setEditMode('drag');
              setEdgeSourceNodeId(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'simulate'
                ? 'bg-white text-indigo-900 shadow-sm dark:bg-slate-700 dark:text-indigo-100'
                : 'text-slate-900 hover:bg-white/75 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700/80 dark:hover:text-white'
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
            className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'edit'
                ? 'bg-white text-indigo-900 shadow-sm dark:bg-slate-700 dark:text-indigo-100'
                : 'text-slate-900 hover:bg-white/75 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700/80 dark:hover:text-white'
            }`}
          >
            {dict.tabEdit}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm ring-1 ring-slate-300">
            {locale === 'en'
              ? `Nodes ${graph.nodes.length} · Edges ${graph.edges.length}`
              : `節點 ${graph.nodes.length}・邊數 ${graph.edges.length}`}
          </span>
          {isPlaying ? (
            <button
              type="button"
              onClick={playback.pause}
              className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
            >
              {locale === 'en' ? '⏸ Playing · Pause' : '⏸ 動畫播放中・點此暫停'}
            </button>
          ) : null}
        </div>
      </div>

      {/* 依頁籤顯示對應單一滿版控制面板 */}
      {activeTab === 'simulate' ? (
        <div className="border-b border-slate-200 bg-white px-5 py-3">
          <h2 className="mb-2 text-base font-bold text-slate-900">{dict.toolName}</h2>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 font-medium text-slate-700">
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

              <label className="flex cursor-pointer items-center gap-1.5 text-slate-700">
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

              <label className="flex cursor-pointer items-center gap-1.5 text-slate-700">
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

            <button
              type="button"
              onClick={() => setShowGlossary((prev) => !prev)}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              {showGlossary
                ? locale === 'en'
                  ? 'Hide Concept Card'
                  : '收合名詞白話卡'
                : locale === 'en'
                  ? '📖 Concept & Complexity'
                  : '📖 演算法名詞與複雜度'}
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
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs">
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

      {/* 滿版共用播放控制列（對齊樹狀圖模擬器） */}
      <PlaybackBar
        contextLabel={glossaryEntry.title}
        isPlaying={isPlaying}
        currentIndex={algoResult.ok ? clampedStepIndex : -1}
        totalSteps={steps.length}
        canStepPrev={algoResult.ok && clampedStepIndex > 0}
        canStepNext={algoResult.ok && clampedStepIndex < steps.length - 1}
        canReset={algoResult.ok && (clampedStepIndex > 0 || isPlaying)}
        speedMs={speedMs}
        onSpeedChange={setSpeedMs}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        soundVolume={soundVolume}
        onSoundVolumeChange={setSoundVolume}
        onTogglePlay={() => {
          if (soundEnabled) playUiClick(soundVolume);
          playback.toggle();
        }}
        onStepPrev={() => {
          if (soundEnabled) playUiClick(soundVolume);
          playback.prev();
        }}
        onStepNext={() => {
          if (soundEnabled) playUiClick(soundVolume);
          playback.next();
        }}
        onReset={() => {
          if (soundEnabled) playUiClick(soundVolume);
          stopAndResetPlayback();
        }}
        onSkipToEnd={() => {
          if (soundEnabled) playUiClick(soundVolume);
          playback.seek(steps.length - 1);
        }}
        extraAction={{
          label: locale === 'en' ? 'Reset Graph' : '重設圖形',
          onClick: () => handlePresetChange(presetId),
        }}
      />

      {/* 錯誤或編輯提示條 */}
      {!algoResult.ok && (
        <div className="mx-3 mt-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800">
          {formatError(algoResult.error)}
        </div>
      )}
      {activeTab === 'edit' && edgeSourceNodeId && (
        <div className="mx-3 mt-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {dict.selectEdgeTargetHint} ({edgeSourceNodeId})
        </div>
      )}

      {/* 主工作區：左側 SVG 畫布 ＋ 右側資料結構教學面板 */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-12">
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
