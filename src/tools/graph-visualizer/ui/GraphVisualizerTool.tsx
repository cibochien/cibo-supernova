import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { FloatingPlayPausePill } from '../../../shell/FloatingPlayPausePill';
import { HoldToClearButton } from '../../../shell/HoldToClearButton';
import { RuleViolationBanner } from '../../../shell/RuleViolationBanner';
import { PlaybackBar } from '../../../shell/PlaybackBar';
import { PlayStateOverlay } from '../../../shell/PlayStateOverlay';
import type { PlayOverlayBadge } from '../../../shell/PlayStateOverlay';
import { adjustAnimationSpeedMs, computeMotionDurationMs } from '../../../shell/playbackSpeed';
import { usePreferences } from '../../../shell/preferences';
import { useGlobalSpeedSync } from '../../../shell/supernovaEvents';
import { PaneToolbarSlot, useWorkspacePane } from '../../../shell/workspacePane';
import { playStepTone, playUiClick } from '../../../shell/sound';
import { usePlaybackShortcuts } from '../../../shell/usePlaybackShortcuts';
import { useStepPlayback } from '../../../shell/useStepPlayback';
import { generateGraphSteps } from '../logic/algorithms';
import { formatGraphEdge, parseGraphEdgeNotation } from '../logic/edgeNotation';
import { GRAPH_GLOSSARY } from '../logic/glossary';
import { getGraphDictionary } from '../logic/i18n';
import { GRAPH_PRESETS } from '../logic/presets';
import type {
  GraphAlgoError,
  GraphAlgorithmId,
  GraphEdge,
  GraphModel,
  GraphPresetId,
} from '../logic/types';
import { GraphCanvas } from './GraphCanvas';
import type { GraphEditMode } from './GraphCanvas';
import { GraphStructurePanel } from './GraphStructurePanel';

type ControlTab = 'simulate' | 'edit';

interface GraphTopology {
  readonly directed: boolean;
  readonly weighted: boolean;
  readonly nodes: readonly { readonly id: string; readonly label: string }[];
  readonly edges: readonly GraphEdge[];
}

type NodePositions = Readonly<Record<string, { readonly x: number; readonly y: number }>>;

function splitPresetGraph(model: GraphModel): {
  readonly topology: GraphTopology;
  readonly positions: NodePositions;
} {
  const positions: Record<string, { x: number; y: number }> = {};
  const nodes = model.nodes.map((n) => {
    positions[n.id] = { x: n.x, y: n.y };
    return { id: n.id, label: n.label };
  });
  return {
    topology: {
      directed: model.directed,
      weighted: model.weighted,
      nodes,
      edges: model.edges,
    },
    positions,
  };
}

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
  const { cleanPreview, showCornerLegend, syncPlaybackSignal, initialPreset } = useWorkspacePane();
  const isEn = locale === 'en';
  const dict = getGraphDictionary(locale);

  const initialSplit = useMemo(
    () => splitPresetGraph(GRAPH_PRESETS['undirected-connected'].graph),
    [],
  );

  const [activeTab, setActiveTab] = useState<ControlTab>('simulate');
  const [panelCollapsed, setPanelCollapsed] = useState<boolean>(true);
  const hideChrome = cleanPreview || panelCollapsed;
  const effectiveShowZoomBar = !cleanPreview && showCornerLegend;
  const [presetId, setPresetId] = useState<GraphPresetId>(() =>
    initialPreset === 'dijkstra' ? 'directed-weighted' : 'undirected-connected',
  );
  // 將「拓撲結構」與「節點畫布座標」分離：拖曳節點（120Hz）時僅 O(1) 更新座標，完全不重算演算法步驟
  const [topology, setTopology] = useState<GraphTopology>(initialSplit.topology);
  const [positions, setPositions] = useState<NodePositions>(initialSplit.positions);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  const [algorithm, setAlgorithm] = useState<GraphAlgorithmId>(() =>
    initialPreset === 'dijkstra'
      ? 'dijkstra'
      : initialPreset === 'prim'
        ? 'prim'
        : 'bfs',
  );
  const [startNodeId, setStartNodeId] = useState<string>(
    GRAPH_PRESETS['undirected-connected'].defaultStartNodeId,
  );

  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => {
    if (initialPreset) return false;
    return typeof window === 'undefined' ? true : window.innerWidth >= 1024;
  });
  const [speedMs, setSpeedMs] = useState<number>(550);
  useGlobalSpeedSync(setSpeedMs);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [soundVolume, setSoundVolume] = useState<number>(0.75);
  const [showGlossary, setShowGlossary] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [notationInput, setNotationInput] = useState<string>('');
  const [playOverlay, setPlayOverlay] = useState<PlayOverlayBadge | null>(null);
  const overlaySeqRef = useRef<number>(0);
  const lastSoundStepRef = useRef<string>('');

  const [editMode, setEditMode] = useState<GraphEditMode>('drag');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [edgeSourceNodeId, setEdgeSourceNodeId] = useState<string | null>(null);
  const [newEdgeWeight, setNewEdgeWeight] = useState<number>(3);

  const effectiveStartId = useMemo(() => {
    if (topology.nodes.some((n) => n.id === startNodeId)) return startNodeId;
    return topology.nodes[0]?.id ?? '';
  }, [topology.nodes, startNodeId]);

  // 演算法僅依賴拓撲結構（不依賴 positions），拖曳節點時重算次數為 0
  const topologyModel: GraphModel = useMemo(
    () => ({
      directed: topology.directed,
      weighted: topology.weighted,
      nodes: topology.nodes.map((n) => ({ id: n.id, label: n.label, x: 0, y: 0 })),
      edges: topology.edges,
    }),
    [topology],
  );

  const algoResult = useMemo(
    () => generateGraphSteps(topologyModel, algorithm, effectiveStartId),
    [topologyModel, algorithm, effectiveStartId],
  );

  // 合成供畫布渲染的模型（O(V) 輕量合成）
  const renderedGraph: GraphModel = useMemo(
    () => ({
      directed: topology.directed,
      weighted: topology.weighted,
      nodes: topology.nodes.map((n) => {
        const pt = positions[n.id];
        return {
          id: n.id,
          label: n.label,
          x: pt?.x ?? 400,
          y: pt?.y ?? 210,
        };
      }),
      edges: topology.edges,
    }),
    [topology, positions],
  );

  const steps = algoResult.ok ? algoResult.value : [];
  const playback = useStepPlayback({ totalSteps: steps.length, speedMs });
  const clampedStepIndex = playback.stepIndex;
  const isPlaying = playback.isPlaying;
  const currentStep = steps[clampedStepIndex] ?? null;

  const triggerPlayOverlay = (kind: 'play' | 'pause') => {
    overlaySeqRef.current += 1;
    setPlayOverlay({ kind, seq: overlaySeqRef.current });
  };

  const handleTogglePlayWithOverlay = () => {
    if (steps.length <= 1) return;
    triggerPlayOverlay(isPlaying ? 'pause' : 'play');
    playback.toggle();
  };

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
    enabled: algoResult.ok && steps.length > 1,
    onTogglePlay: () => {
      if (soundEnabled) playUiClick(soundVolume);
      handleTogglePlayWithOverlay();
    },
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
    const split = splitPresetGraph(preset.graph);
    setPresetId(nextPresetId);
    setTopology(split.topology);
    setPositions(split.positions);
    setStartNodeId(preset.defaultStartNodeId);
    setSelectedNodeId(null);
    setEdgeSourceNodeId(null);
    setStatusMessage(null);
    setFitTrigger((n) => n + 1);
    stopAndResetPlayback();
  };

  // O(1) 單鍵更新座標雜湊表，完全不觸發演算法重算
  const handleMoveNode = (nodeId: string, x: number, y: number) => {
    setPositions((prev) => ({
      ...prev,
      [nodeId]: { x, y },
    }));
  };

  const handleCanvasAddNode = (x: number, y: number) => {
    const label = nextNodeLabel(topology.nodes.map((n) => n.id));
    setPositions((prev) => ({ ...prev, [label]: { x, y } }));
    setTopology((prev) => ({
      ...prev,
      nodes: [...prev.nodes, { id: label, label }],
    }));
    setSelectedNodeId(label);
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
      setTopology((prev) => ({
        ...prev,
        edges: [
          ...prev.edges,
          {
            id: edgeId,
            from: source,
            to: nodeId,
            weight: Number.isFinite(newEdgeWeight) ? newEdgeWeight : 1,
          },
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

  const handleQuickAddNeighbor = (sourceNodeId: string) => {
    const sourcePos = positions[sourceNodeId] ?? { x: 200, y: 200 };
    const label = nextNodeLabel(topology.nodes.map((n) => n.id));
    const angle = ((topology.nodes.length * 1.15) % (Math.PI * 2));
    const nextX = Math.round(sourcePos.x + Math.cos(angle) * 110);
    const nextY = Math.round(sourcePos.y + Math.sin(angle) * 110);
    const edgeId = `e-${sourceNodeId}-${label}-${Date.now()}`;
    setPositions((prev) => ({ ...prev, [label]: { x: nextX, y: nextY } }));
    setTopology((prev) => ({
      ...prev,
      nodes: [...prev.nodes, { id: label, label }],
      edges: [
        ...prev.edges,
        {
          id: edgeId,
          from: sourceNodeId,
          to: label,
          weight: Number.isFinite(newEdgeWeight) ? newEdgeWeight : 1,
        },
      ],
    }));
    setSelectedNodeId(label);
    stopAndResetPlayback();
  };

  const handleConnectNodes = (fromId: string, toId: string) => {
    if (fromId === toId) {
      setStatusMessage(
        isEn ? 'Cannot connect a node to itself.' : '不支援自環（無法將節點連回自己）。',
      );
      return;
    }
    const exists = topology.edges.some((e) =>
      topology.directed
        ? e.from === fromId && e.to === toId
        : (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId),
    );
    if (exists) {
      setStatusMessage(
        isEn
          ? `Edge ${fromId} — ${toId} already exists.`
          : `邊 ${fromId} — ${toId} 已存在，不重複建立。`,
      );
      return;
    }
    const weight = Number.isFinite(newEdgeWeight) ? newEdgeWeight : 1;
    setTopology((prev) => ({
      ...prev,
      edges: [
        ...prev.edges,
        { id: `e-${fromId}-${toId}-${Date.now()}`, from: fromId, to: toId, weight },
      ],
    }));
    stopAndResetPlayback();
    const edgeText = formatGraphEdge(fromId, toId, topology.directed, weight);
    setStatusMessage(
      isEn ? `Connected ${edgeText}.` : `已連線 ${edgeText}。`,
    );
  };

  const handleQuickRenameNode = (nodeId: string, nextLabel: string) => {
    const trimmed = nextLabel.trim();
    if (!trimmed) return;
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, label: trimmed } : n)),
    }));
  };

  const handleQuickDeleteNode = (nodeId: string) => {
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      edges: prev.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
    }));
    setPositions((prev) => {
      const copy = { ...prev };
      delete copy[nodeId];
      return copy;
    });
    setSelectedNodeId((prev) => (prev === nodeId ? null : prev));
    setEdgeSourceNodeId((prev) => (prev === nodeId ? null : prev));
    stopAndResetPlayback();
  };

  const handleDeleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== selectedNodeId),
      edges: prev.edges.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId),
    }));
    setPositions((prev) => {
      const copy = { ...prev };
      delete copy[selectedNodeId];
      return copy;
    });
    setSelectedNodeId(null);
    setEdgeSourceNodeId(null);
    stopAndResetPlayback();
  };

  const handleClearGraph = () => {
    setTopology((prev) => ({ ...prev, nodes: [], edges: [] }));
    setPositions({});
    setSelectedNodeId(null);
    setEdgeSourceNodeId(null);
    stopAndResetPlayback();
  };

  // 監聽多視窗「同步播放」廣播訊號
  const lastSyncSeqRef = useRef<number>(0);
  useEffect(() => {
    if (!syncPlaybackSignal || syncPlaybackSignal.seq === lastSyncSeqRef.current) {
      return;
    }
    lastSyncSeqRef.current = syncPlaybackSignal.seq;
    if (syncPlaybackSignal.action === 'play') {
      if (steps.length > 0) {
        playback.reset();
        playback.play();
      }
    } else if (syncPlaybackSignal.action === 'pause') {
      playback.pause();
    } else if (syncPlaybackSignal.action === 'reset') {
      stopAndResetPlayback();
    }
  });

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

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ '--anim-duration': `${animDurationMs}ms` } as CSSProperties}
    >
      <PaneToolbarSlot>
      {/* 頂部主頁籤列（完全對齊樹狀圖模擬器結構） */}
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-100/90 px-4 py-2">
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
            onClick={() => {
              if (activeTab === 'simulate' && !panelCollapsed) {
                setPanelCollapsed(true);
              } else {
                setActiveTab('simulate');
                setPanelCollapsed(false);
                setEditMode('drag');
                setEdgeSourceNodeId(null);
              }
            }}
            className={`relative z-10 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'simulate' && !panelCollapsed
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {dict.tabSimulate}
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'edit' && !panelCollapsed) {
                setPanelCollapsed(true);
              } else {
                setActiveTab('edit');
                setPanelCollapsed(false);
                if (isPlaying) {
                  triggerPlayOverlay('pause');
                }
                playback.pause();
              }
            }}
            className={`relative z-10 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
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
          onClick={() => setPanelCollapsed((prev) => !prev)}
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
          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          {panelCollapsed ? '▾' : '▴'}
        </button>

        <div className="flex items-center gap-2 text-xs">
          <HoldToClearButton
            variant="pill"
            onConfirm={handleClearGraph}
            isEn={isEn}
            disabled={topology.nodes.length === 0 && topology.edges.length === 0}
          />
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm ring-1 ring-slate-300">
            {isEn
              ? `Nodes ${topology.nodes.length} · Edges ${topology.edges.length}`
              : `節點 ${topology.nodes.length}・邊數 ${topology.edges.length}`}
          </span>
          {isPlaying ? (
            <button
              type="button"
              onClick={() => {
                triggerPlayOverlay('pause');
                playback.pause();
              }}
              className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
            >
              {isEn ? '⏸ Playing · Pause' : '⏸ 動畫播放中・點此暫停'}
            </button>
          ) : null}
        </div>
      </div>

      {/* 依頁籤顯示對應單一滿版控制面板（標題與高度統一對齊樹狀圖，可收合以最大化畫布） */}
      {!hideChrome && activeTab === 'simulate' ? (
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
                  disabled={topology.nodes.length === 0}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                >
                  {topology.nodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-700">
                <input
                  type="checkbox"
                  checked={topology.directed}
                  onChange={(e) => {
                    setTopology((prev) => ({ ...prev, directed: e.target.checked }));
                    stopAndResetPlayback();
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                />
                <span>{dict.directedLabel}</span>
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-700">
                <input
                  type="checkbox"
                  checked={topology.weighted}
                  onChange={(e) => {
                    setTopology((prev) => ({ ...prev, weighted: e.target.checked }));
                    stopAndResetPlayback();
                  }}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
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

          {statusMessage ? (
            <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p>
          ) : null}

          <form
            className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseGraphEdgeNotation(notationInput);
              if (!parsed.ok) {
                setStatusMessage(parsed.error);
                return;
              }
              const nextNodes = parsed.value.nodes.map((n) => ({ id: n.id, label: n.label }));
              const nextPositions: Record<string, { readonly x: number; readonly y: number }> = {};
              for (const n of parsed.value.nodes) {
                nextPositions[n.id] = { x: n.x, y: n.y };
              }
              setTopology({
                directed: parsed.value.directed,
                weighted: parsed.value.edges.some((edge) => edge.weight !== 1),
                nodes: nextNodes,
                edges: [...parsed.value.edges],
              });
              setPositions(nextPositions);
              setStartNodeId(nextNodes[0]?.id ?? '');
              setSelectedNodeId(null);
              stopAndResetPlayback();
              setFitTrigger((n) => n + 1);
              setStatusMessage(
                isEn
                  ? `Built ${parsed.value.directed ? 'directed' : 'undirected'} graph (${nextNodes.length} vertices, ${parsed.value.edges.length} edges).`
                  : `已依記法建立${parsed.value.directed ? '有向圖' : '無向圖'}（${nextNodes.length} 頂點、${parsed.value.edges.length} 邊）。`,
              );
            }}
          >
            <input
              type="text"
              value={notationInput}
              onChange={(e) => setNotationInput(e.target.value)}
              placeholder={
                isEn
                  ? 'Textbook notation: (v, a), (a, b) or <v, a>, <a, b, 5>'
                  : '課本記法生圖：(v, a), (a, b) 或 <v, a>, <a, b, 5>'
              }
              className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isEn ? 'Build' : '記法生圖'}
            </button>
          </form>
        </div>
      ) : !hideChrome ? (
        <div className="border-b border-slate-200 bg-white px-5 py-3 text-xs">
          <h2 className="mb-2 text-base font-bold text-slate-900">{dict.toolName}</h2>
          <div className="flex flex-wrap items-center justify-between gap-2">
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
                  className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    editMode === mode
                      ? 'bg-indigo-600 text-white shadow-sm'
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

              <span className="ml-1 text-slate-500">{dict.editModeHint}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!selectedNodeId}
                onClick={handleDeleteSelectedNode}
                className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {dict.deleteSelectedNode}
              </button>
            </div>
          </div>

          {statusMessage ? (
            <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p>
          ) : null}

          <form
            className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseGraphEdgeNotation(notationInput);
              if (!parsed.ok) {
                setStatusMessage(parsed.error);
                return;
              }
              const nextNodes = parsed.value.nodes.map((n) => ({ id: n.id, label: n.label }));
              const nextPositions: Record<string, { readonly x: number; readonly y: number }> = {};
              for (const n of parsed.value.nodes) {
                nextPositions[n.id] = { x: n.x, y: n.y };
              }
              setTopology({
                directed: parsed.value.directed,
                weighted: parsed.value.edges.some((edge) => edge.weight !== 1),
                nodes: nextNodes,
                edges: [...parsed.value.edges],
              });
              setPositions(nextPositions);
              setStartNodeId(nextNodes[0]?.id ?? '');
              setSelectedNodeId(null);
              stopAndResetPlayback();
              setFitTrigger((n) => n + 1);
              setStatusMessage(
                isEn
                  ? `Built ${parsed.value.directed ? 'directed' : 'undirected'} graph (${nextNodes.length} vertices, ${parsed.value.edges.length} edges).`
                  : `已依記法建立${parsed.value.directed ? '有向圖' : '無向圖'}（${nextNodes.length} 頂點、${parsed.value.edges.length} 邊）。`,
              );
            }}
          >
            <input
              type="text"
              value={notationInput}
              onChange={(e) => setNotationInput(e.target.value)}
              placeholder={
                isEn
                  ? 'Textbook notation: (v, a), (a, b) or <v, a>, <a, b, 5>'
                  : '課本記法生圖：(v, a), (a, b) 或 <v, a>, <a, b, 5>'
              }
              className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isEn ? 'Build' : '記法生圖'}
            </button>
          </form>
        </div>
      ) : null}

      {/* 僅在「模擬與演算法」頁籤顯示完整播放列；播放中離開頁籤時改由右下角液態玻璃懸浮膠囊接手 */}
      {!hideChrome && activeTab === 'simulate' ? (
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
          handleTogglePlayWithOverlay();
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
          label: isEn ? 'Reset Graph' : '重設圖形',
          onClick: () => handlePresetChange(presetId),
        }}
        />
      ) : null}
      </PaneToolbarSlot>

      {/* 錯誤或編輯提示條（含規則定義展開） */}
      {!algoResult.ok ? <RuleViolationBanner message={formatError(algoResult.error)} tone="error" /> : null}
      {statusMessage && /(無法|不支援|已存在|cannot|already exists|self|cycle)/i.test(statusMessage) ? (
        <RuleViolationBanner message={statusMessage} onDismiss={() => setStatusMessage(null)} />
      ) : null}
      {activeTab === 'edit' && edgeSourceNodeId && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-medium text-emerald-800">
          {dict.selectEdgeTargetHint} ({edgeSourceNodeId})
        </div>
      )}

      {/* 中央滿版畫布區 ＋ 右側常駐可收合資料結構抽屜（與樹狀圖 100% 同構） */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <PlayStateOverlay overlay={playOverlay} />
          <FloatingPlayPausePill
            visible={
              steps.length > 0 &&
              (isPlaying || playback.stepIndex >= 0) &&
              (hideChrome || activeTab !== 'simulate')
            }
            cleanPreview={cleanPreview}
            isPlaying={isPlaying}
            currentIndex={playback.stepIndex}
            totalSteps={steps.length}
            soundEnabled={soundEnabled}
            soundVolume={soundVolume}
            onTogglePlay={() => {
              if (!algoResult.ok || steps.length === 0) return;
              if (isPlaying) {
                triggerPlayOverlay('pause');
                playback.pause();
              } else {
                triggerPlayOverlay('play');
                playback.play();
              }
            }}
            onReturnToPlaybackTab={() => {
              setActiveTab('simulate');
              setPanelCollapsed(false);
            }}
          />
          <GraphCanvas
            graph={renderedGraph}
            dict={dict}
            step={currentStep}
            startNodeId={effectiveStartId}
            editMode={activeTab === 'edit' ? editMode : 'drag'}
            selectedNodeId={selectedNodeId}
            edgeSourceNodeId={edgeSourceNodeId}
            fitTrigger={fitTrigger}
            onMoveNode={handleMoveNode}
            onSelectNode={handleSelectNode}
            onCanvasAddNode={handleCanvasAddNode}
            onStatusMessage={setStatusMessage}
            showZoomBar={effectiveShowZoomBar}
            onQuickAddNeighbor={handleQuickAddNeighbor}
            onQuickRenameNode={handleQuickRenameNode}
            onQuickDeleteNode={handleQuickDeleteNode}
            onConnectNodes={handleConnectNodes}
          />
        </div>

        {!cleanPreview ? (
          <GraphStructurePanel
            open={drawerOpen}
            onToggleOpen={() => setDrawerOpen((prev) => !prev)}
            nodes={topology.nodes}
            edges={topology.edges}
            directed={topology.directed}
            step={currentStep}
            dict={dict}
          />
        ) : null}
      </div>
    </div>
  );
}
