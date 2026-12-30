import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlayOverlayBadge } from '../../../shell/PlayStateOverlay';
import { adjustAnimationSpeedMs, computeMotionDurationMs } from '../../../shell/playbackSpeed';
import { usePreferences } from '../../../shell/preferences';
import { playStepTone, playUiClick } from '../../../shell/sound';
import { useGlobalSpeedSync } from '../../../shell/supernovaEvents';
import { usePlaybackShortcuts } from '../../../shell/usePlaybackShortcuts';
import { useStepPlayback } from '../../../shell/useStepPlayback';
import { useWorkspacePane } from '../../../shell/workspacePane';
import { algorithmRequiresStartNode, generateGraphSteps } from '../logic/algorithms';
import { GRAPH_GLOSSARY } from '../logic/glossary';
import { getGraphDictionary } from '../logic/i18n';
import type { GraphDictionary } from '../logic/i18n';
import { GRAPH_PRESETS } from '../logic/presets';
import type { GraphAlgoError, GraphAlgorithmId, GraphModel, GraphPresetId } from '../logic/types';
import type { GraphEditMode } from './GraphCanvas';
import { createGraphMutations, splitPresetGraph } from './graphMutations';
import type { ControlTab, GraphTopology, NodePositions } from './graphMutations';

export type { ControlTab };

function formatGraphAlgoError(error: GraphAlgoError, dict: GraphDictionary): string {
  switch (error.code) {
    case 'EMPTY_GRAPH':
      return dict.errEmptyGraph;
    case 'START_NODE_NOT_FOUND':
      return dict.errStartNodeNotFound;
    case 'NEGATIVE_WEIGHT_NOT_SUPPORTED':
      return error.detail ? `${dict.errNegativeWeight} (${error.detail})` : dict.errNegativeWeight;
    case 'DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST':
      return dict.errDirectedMst;
    case 'UNDIRECTED_GRAPH_NOT_SUPPORTED_FOR_DAG':
      return dict.errUndirectedDag;
  }
}

export function useGraphController() {
  const { locale } = usePreferences();
  const { cleanPreview, showCornerLegend, syncPlaybackSignal, initialPreset } = useWorkspacePane();
  const isEn = locale === 'en';
  const dict = getGraphDictionary(locale);

  const initialSplit = useMemo(() => splitPresetGraph(GRAPH_PRESETS['undirected-connected'].graph), []);

  const [activeTab, setActiveTab] = useState<ControlTab>('simulate');
  const [panelCollapsed, setPanelCollapsed] = useState<boolean>(true);
  const [presetId, setPresetId] = useState<GraphPresetId>(() =>
    initialPreset === 'dijkstra' ? 'directed-weighted' : 'undirected-connected',
  );
  // 將「拓撲結構」與「節點畫布座標」分離：拖曳節點（120Hz）時僅 O(1) 更新座標，完全不重算演算法步驟
  const [topology, setTopology] = useState<GraphTopology>(initialSplit.topology);
  const [positions, setPositions] = useState<NodePositions>(initialSplit.positions);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  const [algorithm, setAlgorithm] = useState<GraphAlgorithmId>(() =>
    initialPreset === 'dijkstra' ? 'dijkstra' : initialPreset === 'prim' ? 'prim' : 'bfs',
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
  const lastSyncSeqRef = useRef<number>(0);

  const [editMode, setEditMode] = useState<GraphEditMode>('drag');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [edgeSourceNodeId, setEdgeSourceNodeId] = useState<string | null>(null);
  const [newEdgeWeight, setNewEdgeWeight] = useState<number>(3);

  const effectiveStartId = useMemo(
    () => (topology.nodes.some((n) => n.id === startNodeId) ? startNodeId : (topology.nodes[0]?.id ?? '')),
    [topology.nodes, startNodeId],
  );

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

  const renderedGraph: GraphModel = useMemo(
    () => ({
      directed: topology.directed,
      weighted: topology.weighted,
      nodes: topology.nodes.map((n) => {
        const pt = positions[n.id];
        return { id: n.id, label: n.label, x: pt?.x ?? 400, y: pt?.y ?? 210 };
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

  const stopAndResetPlayback = () => {
    playback.reset();
  };

  useEffect(() => {
    if (clampedStepIndex === 0) {
      lastSoundStepRef.current = '';
      return;
    }
    if (!soundEnabled || !currentStep) return;
    const signature = `${algorithm}:${clampedStepIndex}:${currentStep.messageKey}`;
    if (lastSoundStepRef.current === signature) return;
    lastSoundStepRef.current = signature;
    if (currentStep.messageKey === 'stepDone' || currentStep.messageKey === 'stepAoeCritical') {
      playStepTone('found', clampedStepIndex, soundVolume);
    } else if (
      currentStep.messageKey === 'stepMstPickEdge' ||
      currentStep.messageKey === 'stepRelax' ||
      currentStep.messageKey === 'stepSollinRound'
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
    onReset: stopAndResetPlayback,
    onSpeedFaster: () => setSpeedMs((prev) => adjustAnimationSpeedMs(prev, 'faster')),
    onSpeedSlower: () => setSpeedMs((prev) => adjustAnimationSpeedMs(prev, 'slower')),
  });

  useEffect(() => {
    if (!syncPlaybackSignal || syncPlaybackSignal.seq === lastSyncSeqRef.current) return;
    lastSyncSeqRef.current = syncPlaybackSignal.seq;
    if (syncPlaybackSignal.action === 'play') {
      if (steps.length > 0) {
        playback.reset();
        playback.play();
      }
    } else if (syncPlaybackSignal.action === 'pause') {
      playback.pause();
    } else if (syncPlaybackSignal.action === 'reset') {
      playback.reset();
    }
  });

  const mutations = createGraphMutations({
    isEn,
    activeTab,
    editMode,
    topology,
    positions,
    selectedNodeId,
    edgeSourceNodeId,
    newEdgeWeight,
    notationInput,
    setPresetId,
    setTopology,
    setPositions,
    setStartNodeId,
    setSelectedNodeId,
    setEdgeSourceNodeId,
    setStatusMessage,
    setFitTrigger,
    stopAndResetPlayback,
  });

  return {
    isEn,
    dict,
    cleanPreview,
    hideChrome: cleanPreview || panelCollapsed,
    effectiveShowZoomBar: !cleanPreview && showCornerLegend,
    activeTab,
    setActiveTab,
    panelCollapsed,
    setPanelCollapsed,
    presetId,
    topology,
    setTopology,
    fitTrigger,
    algorithm,
    setAlgorithm,
    effectiveStartId,
    setStartNodeId,
    drawerOpen,
    setDrawerOpen,
    speedMs,
    setSpeedMs,
    soundEnabled,
    setSoundEnabled,
    soundVolume,
    setSoundVolume,
    showGlossary,
    setShowGlossary,
    statusMessage,
    setStatusMessage,
    notationInput,
    setNotationInput,
    playOverlay,
    editMode,
    setEditMode,
    selectedNodeId,
    edgeSourceNodeId,
    setEdgeSourceNodeId,
    newEdgeWeight,
    setNewEdgeWeight,
    algoResult,
    renderedGraph,
    steps,
    playback,
    clampedStepIndex,
    isPlaying,
    currentStep,
    animDurationMs: computeMotionDurationMs(speedMs),
    glossaryEntry: GRAPH_GLOSSARY[locale][algorithm],
    requiresStartNode: algorithmRequiresStartNode(algorithm),
    errorMessage: algoResult.ok ? null : formatGraphAlgoError(algoResult.error, dict),
    cycleWarningMessage:
      currentStep?.dagMeta?.cycleDetected || currentStep?.aoeMetrics?.cycleDetected
        ? dict.stepAovCycle
        : null,
    triggerPlayOverlay,
    handleTogglePlayWithOverlay,
    stopAndResetPlayback,
    ...mutations,
  };
}
