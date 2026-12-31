import type { CSSProperties } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeBstDeleteAnimation,
  computeBstInsertAnimation,
} from '../logic/bstMutate';
import { HoldToClearButton } from '../../../shell/HoldToClearButton';
import { usePreferences } from '../../../shell/preferences';
import { useGlobalSpeedSync } from '../../../shell/supernovaEvents';
import {
  peekPendingTreeImport,
  TREE_IMPORT_READY_EVENT,
} from '../../../shell/treeClipboard';
import { PaneToolbarSlot, useWorkspacePane } from '../../../shell/workspacePane';
import { buildBinaryTreeFromLevelOrder } from '../logic/builder';
import {
  addChildToNode,
  deleteNodeSubtree,
  editNodeValue,
  validateTreeConstraint,
  type TreeConstraintMode,
} from '../logic/nodeDirectMutate';
import { classifyBinaryTree } from '../logic/classifier';
import { generateRandomTreeTokens } from '../logic/generator';
import {
  analyzeHeap,
  computeBuildHeapAnimation,
  computeHeapPopAnimation,
  computeHeapPushAnimation,
  hasMixedNumericAndText,
} from '../logic/heap';
import { buildNodeInspectorMap } from '../logic/inspector';
import { layoutBinaryTree } from '../logic/layout';
import {
  computeLinkedListDeleteAnimation,
  computeLinkedListInsertAnimation,
  flattenTreeToLinkedList,
  type LinkedListMutationResult,
} from '../logic/linkedList';
import { formatLevelOrderTokens, parseTreeText } from '../logic/parser';
import { computeSearchSteps } from '../logic/search';
import {
  adjustAnimationSpeedMs,
  computeMotionDurationMs,
  resolvePlaybackShortcut,
} from '../logic/shortcuts';
import {
  computeNestedTraversalTokens,
  computeSubtreeRoleMap,
  computeTraversalSteps,
  findNearestSubtreeFocusId,
} from '../logic/traversal';
import type {
  CanvasDisplayOptions,
  NodeClassifyColor,
  RandomTreeShape,
  SearchMode,
  TraversalOrder,
  TraversalRole,
  TreeMutationResult,
} from '../logic/types';
import { ClassifierPanel } from './ClassifierPanel';
import { DisplayOptionsBar } from './DisplayOptionsBar';
import { HeapView } from './HeapView';
import { InputPanel } from './InputPanel';
import { type LcrsStage, LcrsView } from './LcrsView';
import { LinkedListView, type LinkedSubMode } from './LinkedListView';
import { MutatePanel, type MutateTargetMode } from './MutatePanel';
import { FloatingPlayPausePill } from '../../../shell/FloatingPlayPausePill';
import { PlaybackBar } from '../../../shell/PlaybackBar';
import { RuleViolationBanner } from '../../../shell/RuleViolationBanner';
import { PlayStateOverlay } from '../../../shell/PlayStateOverlay';
import { playCompletionChime, playStepTone, playUiClick } from '../../../shell/sound';
import { StructureDrawer } from './StructureDrawer';
import { type PlaybackSequenceItem, TraversalPanel } from './TraversalPanel';
import { TreeCanvas } from './TreeCanvas';
import { usePlaybackMachine, usePlaybackTimer } from './usePlaybackMachine';

const INITIAL_TREE_TEXT = '10, 5, 15, 3, 7, 12, 20';
const LARGE_TREE_THRESHOLD = 150;
let inMemoryTreeClipboard: string | null = null;

type ToolTab = 'build' | 'animate' | 'mutate' | 'inspect';

const TOOL_TABS: ReadonlyArray<{ id: ToolTab; label: string }> = [
  { id: 'build', label: '1. 建立樹' },
  { id: 'animate', label: '2. 走訪與搜尋' },
  { id: 'mutate', label: '3. BST / 堆積' },
  { id: 'inspect', label: '4. 顯示與診斷' },
];

export function TreeVisualizerTool() {
  const { locale } = usePreferences();
  const {
    isActive: isActivePane,
    cleanPreview,
    showCornerLegend,
    syncPlaybackSignal,
    initialPreset,
  } = useWorkspacePane();
  const isEn = locale === 'en';
  const [activeTab, setActiveTab] = useState<ToolTab>('build');
  const [panelCollapsed, setPanelCollapsed] = useState<boolean>(true);
  const preLcrsPanelRef = useRef<{ tab: ToolTab; collapsed: boolean } | null>(null);
  const lcrsAnimatePokeRef = useRef<number>(0);
  const hideChrome = cleanPreview || panelCollapsed;
  const effectiveShowZoomBar = !cleanPreview && showCornerLegend;
  const [inputText, setInputText] = useState<string>(INITIAL_TREE_TEXT);
  const [appliedText, setAppliedText] = useState<string>(INITIAL_TREE_TEXT);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [allowLargeRender, setAllowLargeRender] = useState<boolean>(false);

  // 右側常駐可收合結構抽屜狀態（若由視窗選擇器指定視圖進入，預設收合留最大畫布）
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => {
    if (initialPreset) return false;
    return typeof window === 'undefined' ? true : window.innerWidth >= 1024;
  });
  const [viewMode, setViewMode] = useState<'tree' | 'linked-list' | 'lcrs'>(() => {
    if (peekPendingTreeImport('tree-visualizer')) return 'lcrs';
    if (initialPreset === 'lcrs') return 'lcrs';
    if (initialPreset === 'binary-pointers' || initialPreset === 'singly-flattened') {
      return 'linked-list';
    }
    return 'tree';
  });

  useEffect(() => {
    const onImportReady = () => {
      if (peekPendingTreeImport('tree-visualizer')) {
        setViewMode('lcrs');
      }
    };
    window.addEventListener(TREE_IMPORT_READY_EVENT, onImportReady);
    return () => window.removeEventListener(TREE_IMPORT_READY_EVENT, onImportReady);
  }, []);
  const [linkedSubMode, setLinkedSubMode] = useState<LinkedSubMode>(() =>
    initialPreset === 'singly-flattened' ? 'singly-flattened' : 'binary-pointers',
  );
  const [showHeapStrip, setShowHeapStrip] = useState<boolean>(false);
  const [showClassifier, setShowClassifier] = useState<boolean>(false);

  // 走訪、搜尋、增刪播放狀態
  const [activeMode, setActiveMode] = useState<'traversal' | 'search' | 'mutate'>('traversal');
  const [mutateTarget, setMutateTarget] = useState<MutateTargetMode>('bst');
  const [traversalOrder, setTraversalOrder] = useState<TraversalOrder>('preorder');
  const [classifyColors, setClassifyColors] = useState<boolean>(false);
  const [autoFocusSubtree, setAutoFocusSubtree] = useState<boolean>(false);
  const [bloomSeq, setBloomSeq] = useState<number>(0);
  const [isWipingTree, setIsWipingTree] = useState<boolean>(false);
  const wipeTimerRef = useRef<number | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [appliedSearchQuery, setAppliedSearchQuery] = useState<string>('');
  const [searchMode, setSearchMode] = useState<SearchMode>('bst');
  const [mutationResult, setMutationResult] = useState<TreeMutationResult | null>(null);

  // 單向鏈結串列專屬動畫資料
  const [customFlatValues, setCustomFlatValues] = useState<readonly string[] | null>(null);
  const [listAnim, setListAnim] = useState<LinkedListMutationResult | null>(null);

  const [speedMs, setSpeedMs] = useState<number>(550);
  useGlobalSpeedSync(setSpeedMs);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [soundVolume, setSoundVolume] = useState<number>(0.75);
  const [pinnedNodeId, setPinnedNodeId] = useState<string | null>(null);
  const [copiedTreeFeedback, setCopiedTreeFeedback] = useState<boolean>(false);
  const copyTreeTimerRef = useRef<number | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const [displayOptions, setDisplayOptions] = useState<CanvasDisplayOptions>({
    showRootBadge: true,
    showDegree: true,
    showDepth: false,
    showPathHighlight: true,
    showHoverDefinitions: true,
  });

  // 單一播放狀態機（統一管理 tree / list / lcrs 三個通道與計時器）
  const {
    state: playback,
    dispatch: dispatchPlayback,
    isChannelPlaying,
  } = usePlaybackMachine();
  const currentStep = playback.treeStep;
  const listStep = playback.listStep;
  const lcrsStage: LcrsStage = playback.lcrsStage;
  const playOverlay = playback.overlay;

  const parsedInput = useMemo(() => parseTreeText(appliedText), [appliedText]);

  const baseBuilt = useMemo(
    () => buildBinaryTreeFromLevelOrder(parsedInput.tokens),
    [parsedInput.tokens],
  );

  const activeMutationFrame =
    activeMode === 'mutate' && mutationResult && currentStep >= 0
      ? (mutationResult.frames[currentStep] ?? null)
      : null;

  const built = useMemo(() => {
    if (activeMutationFrame) {
      return buildBinaryTreeFromLevelOrder(activeMutationFrame.tokens);
    }
    return baseBuilt;
  }, [activeMutationFrame, baseBuilt]);

  const isLargeTree = built.nodeCount > LARGE_TREE_THRESHOLD;
  const shouldRenderCanvas = !isLargeTree || allowLargeRender;

  const layout = useMemo(() => {
    if (!shouldRenderCanvas) {
      return layoutBinaryTree(null);
    }
    return layoutBinaryTree(built.root);
  }, [built.root, shouldRenderCanvas]);

  const pointerLayout = useMemo(() => {
    if (!shouldRenderCanvas || viewMode !== 'linked-list' || linkedSubMode !== 'binary-pointers') {
      return layoutBinaryTree(null);
    }
    return layoutBinaryTree(built.root, {
      horizontalGap: 126,
      verticalGap: 112,
      paddingX: 90,
      paddingY: 88,
    });
  }, [built.root, shouldRenderCanvas, viewMode, linkedSubMode]);

  const traversalSteps = useMemo(
    () => computeTraversalSteps(built.root, traversalOrder),
    [built.root, traversalOrder],
  );

  const searchResult = useMemo(
    () => computeSearchSteps(built.root, appliedSearchQuery, searchMode),
    [built.root, appliedSearchQuery, searchMode],
  );

  const activeSteps: readonly PlaybackSequenceItem[] = useMemo(() => {
    if (activeMode === 'search') {
      return searchResult.steps;
    }
    if (activeMode === 'mutate' && mutationResult) {
      return mutationResult.frames.map((frame) => ({
        nodeId: frame.activeNodeId ?? `mutate-${frame.stepIndex}`,
        value: frame.activeValue,
        stepIndex: frame.stepIndex,
        matched: frame.tone === 'found' || frame.tone === 'delete',
        note: frame.note,
      }));
    }
    return traversalSteps;
  }, [activeMode, mutationResult, searchResult.steps, traversalSteps]);

  const activeNodeId =
    currentStep >= 0 && currentStep < activeSteps.length
      ? (activeSteps[currentStep]?.nodeId ?? null)
      : null;

  const effectiveSubtreeFocusId = useMemo(() => {
    if (activeMode !== 'traversal' || !classifyColors || traversalOrder === 'levelorder') {
      return null;
    }
    if (pinnedNodeId) return pinnedNodeId;
    if (autoFocusSubtree && activeNodeId) {
      return findNearestSubtreeFocusId(built.root, activeNodeId);
    }
    return built.root?.id ?? null;
  }, [activeMode, activeNodeId, autoFocusSubtree, built.root, classifyColors, pinnedNodeId, traversalOrder]);

  const focusRoleMap = useMemo(
    () =>
      effectiveSubtreeFocusId
        ? computeSubtreeRoleMap(built.root, effectiveSubtreeFocusId)
        : undefined,
    [built.root, effectiveSubtreeFocusId],
  );

  const isSubtreeFocused = Boolean(
    effectiveSubtreeFocusId && built.root && effectiveSubtreeFocusId !== built.root.id,
  );

  const focusNodeLabel = useMemo(() => {
    if (!effectiveSubtreeFocusId) return null;
    return traversalSteps.find((s) => s.nodeId === effectiveSubtreeFocusId)?.value ?? null;
  }, [effectiveSubtreeFocusId, traversalSteps]);

  const nestedTraversalTokens = useMemo(() => {
    if (activeMode !== 'traversal' || !classifyColors || traversalOrder === 'levelorder') {
      return undefined;
    }
    const visibleCount = currentStep >= 0 ? currentStep + 1 : 0;
    return computeNestedTraversalTokens(built.root, traversalOrder, visibleCount, focusRoleMap);
  }, [activeMode, built.root, classifyColors, currentStep, focusRoleMap, traversalOrder]);

  const nodeClassifyColors = useMemo<ReadonlyMap<string, NodeClassifyColor> | undefined>(() => {
    if (activeMode !== 'traversal' || !classifyColors) return undefined;
    const rolePalette: Record<TraversalRole, NodeClassifyColor> = {
      N: { stroke: '#d97706', fill: '#fef3c7', badge: 'N' },
      L: { stroke: '#0284c7', fill: '#e0f2fe', badge: 'L' },
      R: { stroke: '#7c3aed', fill: '#ede9fe', badge: 'R' },
    };
    const levelPalette: readonly NodeClassifyColor[] = [
      { stroke: '#d97706', fill: '#fef3c7', badge: 'L0' },
      { stroke: '#0284c7', fill: '#e0f2fe', badge: 'L1' },
      { stroke: '#7c3aed', fill: '#ede9fe', badge: 'L2' },
      { stroke: '#059669', fill: '#d1fae5', badge: 'L3' },
      { stroke: '#e11d48', fill: '#ffe4e6', badge: 'L4' },
    ];
    const map = new Map<string, NodeClassifyColor>();
    if (traversalOrder === 'levelorder') {
      for (const step of traversalSteps) {
        const depth = step.depth ?? 0;
        const base = levelPalette[depth % levelPalette.length] ?? rolePalette.N;
        map.set(step.nodeId, { ...base, badge: `L${depth}` });
      }
      return map;
    }
    if (focusRoleMap) {
      for (const [nodeId, role] of focusRoleMap.entries()) {
        map.set(nodeId, rolePalette[role]);
      }
    }
    return map;
  }, [activeMode, classifyColors, focusRoleMap, traversalOrder, traversalSteps]);

  const classification = useMemo(
    () => (showClassifier ? classifyBinaryTree(built.root) : null),
    [built.root, showClassifier],
  );
  const heapAnalysis = useMemo(
    () => (showHeapStrip || activeTab === 'mutate' ? analyzeHeap(built.root) : null),
    [built.root, showHeapStrip, activeTab],
  );
  const hasMixedTypes = useMemo(
    () => hasMixedNumericAndText(parsedInput.tokens),
    [parsedInput.tokens],
  );
  const inspectorMap = useMemo(
    () => (viewMode === 'tree' ? buildNodeInspectorMap(built.root) : new Map()),
    [built.root, viewMode],
  );
  const flattenedList = useMemo(
    () =>
      shouldRenderCanvas && viewMode === 'linked-list' && linkedSubMode === 'singly-flattened'
        ? flattenTreeToLinkedList(built.root, traversalOrder)
        : [],
    [built.root, shouldRenderCanvas, traversalOrder, viewMode, linkedSubMode],
  );

  const baseFlatValues = useMemo(
    () => flattenedList.map((n) => n.value),
    [flattenedList],
  );
  const activeListFrame =
    listAnim && listStep >= 0 ? (listAnim.frames[listStep] ?? null) : null;
  const displayedFlatValues = activeListFrame
    ? activeListFrame.values
    : (customFlatValues ?? baseFlatValues);

  const matchedNodeId =
    activeMode === 'search' &&
    currentStep >= 0 &&
    currentStep < activeSteps.length &&
    activeSteps[currentStep]?.matched
      ? (activeSteps[currentStep]?.nodeId ?? null)
      : activeMode === 'mutate' &&
          activeMutationFrame &&
          activeMutationFrame.tone === 'found'
        ? activeMutationFrame.activeNodeId
        : null;
  const searchNotFound =
    activeMode === 'search' && Boolean(appliedSearchQuery) && !searchResult.found;
  const missedNodeId =
    searchNotFound && currentStep === activeSteps.length - 1 && currentStep >= 0
      ? (activeSteps[currentStep]?.nodeId ?? null)
      : null;

  const incomingNode =
    activeMode === 'mutate' &&
    mutationResult &&
    mutationResult.operation === 'insert' &&
    mutationResult.targetValue &&
    activeMutationFrame &&
    currentStep < mutationResult.frames.length - 1
      ? {
          value: mutationResult.targetValue,
          nearNodeId: activeMutationFrame.activeNodeId,
        }
      : null;

  const visitedNodeIds = useMemo(() => {
    const ids = new Set<string>();
    const limit = Math.min(currentStep, activeSteps.length - 1);
    for (let i = 0; i <= limit; i += 1) {
      const step = activeSteps[i];
      if (step) {
        ids.add(step.nodeId);
      }
    }
    return ids;
  }, [currentStep, activeSteps]);

  // 樹動畫音效
  useEffect(() => {
    if (!soundEnabled || currentStep < 0 || currentStep >= activeSteps.length) {
      return;
    }
    const item = activeSteps[currentStep];
    if (!item) {
      return;
    }
    if (activeMode === 'mutate' && mutationResult) {
      const frame = mutationResult.frames[currentStep];
      if (frame) {
        playStepTone(frame.tone, currentStep, soundVolume);
      }
      return;
    }
    if (activeMode === 'search') {
      if (item.matched) {
        playCompletionChime(soundVolume);
      } else if (currentStep === activeSteps.length - 1 && !searchResult.found) {
        playStepTone('not-found', currentStep, soundVolume);
      } else {
        playStepTone('step', currentStep, soundVolume);
      }
    } else if (currentStep === activeSteps.length - 1) {
      playCompletionChime(soundVolume);
    } else {
      playStepTone('step', currentStep, soundVolume);
    }
  }, [activeMode, activeSteps, currentStep, mutationResult, searchResult.found, soundEnabled, soundVolume]);

  // 單向鏈結串列動畫音效
  useEffect(() => {
    if (!soundEnabled || !activeListFrame) {
      return;
    }
    playStepTone(activeListFrame.tone, activeListFrame.stepIndex, soundVolume);
  }, [activeListFrame, soundEnabled, soundVolume]);

  // 切換視圖時記憶／還原上方控制面板狀態；進入 LCRS 若停在「走訪／搜尋」則自動收合
  const handleSelectViewMode = (nextMode: 'tree' | 'linked-list' | 'lcrs') => {
    if (nextMode === viewMode) {
      return;
    }
    lcrsAnimatePokeRef.current = 0;
    if (nextMode === 'lcrs') {
      preLcrsPanelRef.current = { tab: activeTab, collapsed: panelCollapsed };
      if (activeTab === 'animate' && !panelCollapsed) {
        setPanelCollapsed(true);
      }
    } else if (viewMode === 'lcrs' && preLcrsPanelRef.current) {
      const saved = preLcrsPanelRef.current;
      preLcrsPanelRef.current = null;
      setActiveTab(saved.tab);
      setPanelCollapsed(saved.collapsed);
    }
    setViewMode(nextMode);
  };

  // LCRS 一般樹轉二元樹 4 階段動畫音效
  const prevLcrsStageRef = useRef<LcrsStage>(lcrsStage);
  useEffect(() => {
    if (prevLcrsStageRef.current === lcrsStage) {
      return;
    }
    prevLcrsStageRef.current = lcrsStage;
    if (!soundEnabled || viewMode !== 'lcrs') {
      return;
    }
    if (lcrsStage === 3) {
      playCompletionChime(soundVolume);
    } else {
      playStepTone('step', lcrsStage, soundVolume);
    }
  }, [lcrsStage, soundEnabled, soundVolume, viewMode]);

  // 單一播放計時器（集中驅動 tree / list / lcrs）
  usePlaybackTimer({
    state: playback,
    dispatch: dispatchPlayback,
    speedMs,
    treeTotalSteps: activeSteps.length,
    listTotalSteps: listAnim?.frames.length ?? 0,
  });

  useEffect(() => {
    return () => {
      if (copyTreeTimerRef.current !== null) {
        window.clearTimeout(copyTreeTimerRef.current);
      }
    };
  }, []);

  const resetPlayback = () => {
    dispatchPlayback({ type: 'RESET_ALL' });
    setPinnedNodeId(null);
  };

  const handleApplyText = (text: string) => {
    setAppliedText(text);
    setAllowLargeRender(false);
    setCustomFlatValues(null);
    setMutationResult(null);
    setActiveMode('traversal');
    setBloomSeq((s) => s + 1);
    resetPlayback();
    setStatusMessage(isEn ? 'Tree updated.' : '已更新樹狀圖。');
  };

  const handleGenerateRandom = (nodeCount: number, shape: RandomTreeShape) => {
    let formatted = '';
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const tokens = generateRandomTreeTokens({ nodeCount, shape, randomizeValues: true });
      formatted = formatLevelOrderTokens(tokens);
      if (formatted !== appliedText) {
        break;
      }
    }

    const applyNextTree = () => {
      setInputText(formatted);
      setAppliedText(formatted);
      setAllowLargeRender(false);
      setCustomFlatValues(null);
      setIsWipingTree(false);
      setBloomSeq((s) => s + 1);
      resetPlayback();
      setStatusMessage(
        isEn
          ? `Generated ${nodeCount} random nodes (${shape}).`
          : `已隨機產生 ${nodeCount} 個節點（${shape}）。`,
      );
    };

    if (wipeTimerRef.current !== null) {
      window.clearTimeout(wipeTimerRef.current);
      wipeTimerRef.current = null;
    }

    if (baseBuilt.nodeCount > 0) {
      setIsWipingTree(true);
      wipeTimerRef.current = window.setTimeout(() => {
        wipeTimerRef.current = null;
        applyNextTree();
      }, 140);
    } else {
      applyNextTree();
    }
  };

  const handleCopyTree = async () => {
    const payload = appliedText.trim();
    if (!payload) {
      return;
    }
    inMemoryTreeClipboard = payload;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
      }
    } catch {
      // 瀏覽器未授予剪貼簿權限時仍可透過記憶體剪貼簿跨視窗貼上
    }
    setStatusMessage(
      isEn ? 'Copied tree to clipboard.' : '已複製整棵樹（可在另一視窗按貼上或 Cmd/Ctrl+V）。',
    );
  };

  const applyPastedTreeText = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setStatusMessage(isEn ? 'Clipboard is empty.' : '剪貼簿目前為空，請先複製一棵樹。');
      return;
    }
    const parsedCheck = parseTreeText(trimmed);
    if (parsedCheck.nonNullCount === 0) {
      setStatusMessage(
        isEn ? 'Clipboard text is not a valid tree sequence.' : '剪貼簿內容不是有效的樹序列。',
      );
      return;
    }
    const formatted = formatLevelOrderTokens(parsedCheck.tokens);
    setInputText(formatted);
    setAppliedText(formatted);
    setAllowLargeRender(false);
    setCustomFlatValues(null);
    resetPlayback();
    setStatusMessage(
      isEn
        ? `Pasted tree (${parsedCheck.nonNullCount} nodes).`
        : `已貼上樹狀圖（共 ${parsedCheck.nonNullCount} 個節點）。`,
    );
  };

  const handlePasteTree = async () => {
    let text: string | null = null;
    try {
      if (navigator.clipboard?.readText) {
        const clipText = await navigator.clipboard.readText();
        if (clipText.trim().length > 0) {
          text = clipText;
        }
      }
    } catch {
      // 退回記憶體內跨視窗剪貼簿
    }
    applyPastedTreeText(text ?? inMemoryTreeClipboard ?? '');
  };

  const activeConstraintMode: TreeConstraintMode =
    activeTab === 'mutate' &&
    (mutateTarget === 'bst' || mutateTarget === 'max-heap' || mutateTarget === 'min-heap')
      ? mutateTarget
      : 'free';

  const handleDirectAddChild = (
    nodeId: string,
    side: 'left' | 'right',
    value: string,
  ): string | null => {
    const res = addChildToNode(baseBuilt.root, nodeId, side, value, activeConstraintMode);
    if (!res.changed) {
      return isEn ? res.errorEn : res.errorZh;
    }
    const formatted = formatLevelOrderTokens(res.tokens);
    setInputText(formatted);
    setAppliedText(formatted);
    setCustomFlatValues(null);
    resetPlayback();
    setStatusMessage(
      isEn
        ? `Added ${side} child "${res.addedValue ?? ''}".`
        : `已新增${side === 'left' ? '左' : '右'}子節點「${res.addedValue ?? ''}」。`,
    );
    return null;
  };

  const handleDirectEditNode = (nodeId: string, nextValue: string): string | null => {
    const res = editNodeValue(baseBuilt.root, nodeId, nextValue, activeConstraintMode);
    if (!res.changed) {
      return isEn ? res.errorEn : res.errorZh;
    }
    const formatted = formatLevelOrderTokens(res.tokens);
    setInputText(formatted);
    setAppliedText(formatted);
    setCustomFlatValues(null);
    resetPlayback();
    setStatusMessage(
      isEn
        ? `Updated node value to "${res.updatedValue ?? ''}".`
        : `已將節點資料修改為「${res.updatedValue ?? ''}」。`,
    );
    return null;
  };

  const handleDirectDeleteNode = (nodeId: string) => {
    const res = deleteNodeSubtree(baseBuilt.root, nodeId);
    if (!res.changed) {
      return;
    }
    const formatted = formatLevelOrderTokens(res.tokens);
    setInputText(formatted);
    setAppliedText(formatted);
    setCustomFlatValues(null);
    setPinnedNodeId((prev) => (prev === nodeId ? null : prev));
    resetPlayback();
    setStatusMessage(
      isEn
        ? `Deleted node "${res.deletedValue ?? ''}".`
        : `已刪除節點「${res.deletedValue ?? ''}」。`,
    );
  };

  const handleFileLoaded = (text: string, fileName: string) => {
    setInputText(text);
    setAppliedText(text);
    setAllowLargeRender(false);
    setCustomFlatValues(null);
    setBloomSeq((s) => s + 1);
    resetPlayback();
    setStatusMessage(isEn ? `Imported file: ${fileName}` : `已匯入檔案：${fileName}`);
  };

  const startTreeMutation = (result: TreeMutationResult, message: string) => {
    if (result.frames.length === 0) {
      return;
    }
    setMutationResult(result);
    setActiveMode('mutate');
    dispatchPlayback({
      type: 'PLAY_FROM_START',
      channel: 'tree',
      totalSteps: result.frames.length,
    });
    if (result.changed) {
      const formatted = formatLevelOrderTokens(result.finalTokens);
      setInputText(formatted);
      setAppliedText(formatted);
      setCustomFlatValues(null);
      setStatusMessage(message);
    }
  };

  const handleMutateTargetChange = (nextMode: MutateTargetMode) => {
    setMutateTarget(nextMode);
    if (nextMode === 'linked-list') {
      setViewMode('linked-list');
      setLinkedSubMode('singly-flattened');
    } else if (nextMode === 'max-heap' || nextMode === 'min-heap') {
      setViewMode('tree');
      setShowHeapStrip(true);
    } else {
      setViewMode('tree');
    }
  };

  const handleListEdit = (index: number, nextValue: string) => {
    const trimmed = nextValue.trim();
    if (!trimmed) {
      return;
    }
    const current = customFlatValues ?? baseFlatValues;
    if (index < 0 || index >= current.length) {
      return;
    }
    const nextValues = current.map((v, i) => (i === index ? trimmed : v));
    setCustomFlatValues(nextValues);
    setListAnim(null);
    dispatchPlayback({ type: 'RESET_CHANNEL', channel: 'list' });
    setStatusMessage(
      isEn ? `Updated list node to "${trimmed}".` : `已將鏈結串列節點修改為「${trimmed}」。`,
    );
  };

  const handleListInsert = (value: string, pos?: number) => {
    const current = customFlatValues ?? baseFlatValues;
    const res = computeLinkedListInsertAnimation(current, value, pos);
    if (res.frames.length === 0) {
      return;
    }
    setViewMode('linked-list');
    setLinkedSubMode('singly-flattened');
    setListAnim(res);
    setCustomFlatValues(res.finalValues);
    dispatchPlayback({
      type: 'PLAY_FROM_START',
      channel: 'list',
      totalSteps: res.frames.length,
    });
  };

  const handleListDelete = (value: string) => {
    const current = customFlatValues ?? baseFlatValues;
    const res = computeLinkedListDeleteAnimation(current, value);
    if (res.frames.length === 0) {
      return;
    }
    setViewMode('linked-list');
    setLinkedSubMode('singly-flattened');
    setListAnim(res);
    if (res.changed) {
      setCustomFlatValues(res.finalValues);
    }
    dispatchPlayback({
      type: 'PLAY_FROM_START',
      channel: 'list',
      totalSteps: res.frames.length,
    });
  };

  const handleOrderChange = (nextOrder: TraversalOrder) => {
    setActiveMode('traversal');
    setTraversalOrder(nextOrder);
    resetPlayback();
  };

  const handleStartSearch = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }
    if (viewMode === 'lcrs') {
      setStatusMessage(
        isEn
          ? 'Cannot run tree search in LCRS conversion view. Switch back to Tree or Binary Pointers view first.'
          : '無法在 LCRS 轉換視圖中執行搜尋，請先切回「樹狀圖」或「二元樹指標」視圖。',
      );
      return;
    }
    if (viewMode === 'linked-list' && linkedSubMode === 'singly-flattened' && searchMode === 'bst') {
      setStatusMessage(
        isEn
          ? 'Singly Linked List cannot use BST search (no left/right branches).'
          : '單向鏈結串列無法使用 BST 搜尋（僅有單一 next 指標，無左右分枝）。',
      );
      return;
    }
    if (searchMode === 'bst') {
      const bstCheck = validateTreeConstraint(built.root, 'bst');
      if (!bstCheck.ok) {
        setStatusMessage(
          isEn
            ? `Cannot use BST search: current tree is not a valid BST (${bstCheck.errorEn ?? 'ordering violated'}). Use BFS or DFS instead.`
            : `無法使用 BST 搜尋：目前樹狀圖不符合 BST 規則（${bstCheck.errorZh ?? '排序不合法'}），請改用 BFS 或 DFS 搜尋。`,
        );
        return;
      }
    }
    setStatusMessage(null);
    setActiveMode('search');
    setAppliedSearchQuery(trimmed);
    const previewSteps = computeSearchSteps(built.root, trimmed, searchMode).steps.length;
    dispatchPlayback({
      type: 'PLAY_FROM_START',
      channel: 'tree',
      totalSteps: Math.max(1, previewSteps),
    });
  };

  const searchOutcomeText =
    activeMode === 'search' && appliedSearchQuery
      ? searchResult.found
        ? isEn
          ? `✓ Found "${searchResult.target}" (${searchResult.steps.length} steps)`
          : `✓ 已找到「${searchResult.target}」（共檢查 ${searchResult.steps.length} 步）`
        : isEn
          ? `✕ "${searchResult.target}" not found (${searchResult.steps.length} steps)`
          : `✕ 找不到「${searchResult.target}」（共檢查 ${searchResult.steps.length} 步）`
      : null;

  const isLcrsActive = viewMode === 'lcrs';
  const isListModeActive =
    viewMode === 'linked-list' &&
    linkedSubMode === 'singly-flattened' &&
    listAnim !== null &&
    listAnim.frames.length > 0;

  const activeChannel = isLcrsActive ? 'lcrs' : isListModeActive ? 'list' : 'tree';
  const anyPlaying = playback.status === 'playing';
  const unifiedIsPlaying = isChannelPlaying(activeChannel);
  const unifiedCurrentIndex = isLcrsActive
    ? lcrsStage
    : isListModeActive
      ? listStep
      : currentStep;
  const unifiedTotalSteps = isLcrsActive
    ? 4
    : isListModeActive && listAnim
      ? listAnim.frames.length
      : activeSteps.length;
  const unifiedContextLabel = isLcrsActive
    ? isEn
      ? 'LCRS Conversion'
      : 'LCRS 轉換動畫'
    : isListModeActive
      ? isEn
        ? 'Singly Linked List'
        : '單向鏈結串列動畫'
      : activeMode === 'search'
        ? isEn
          ? 'Node Search'
          : '節點搜尋動畫'
        : activeMode === 'mutate'
          ? isEn
            ? 'Insert / Delete'
            : '增刪調整動畫'
          : isEn
            ? 'Tree Traversal'
            : '樹走訪動畫';

  const unifiedTogglePlay = () => {
    dispatchPlayback({
      type: 'TOGGLE_PLAY',
      channel: activeChannel,
      totalSteps: unifiedTotalSteps,
    });
  };

  const unifiedStepPrev = () => {
    dispatchPlayback({ type: 'STEP_PREV', channel: activeChannel });
  };

  const unifiedStepNext = () => {
    dispatchPlayback({
      type: 'STEP_NEXT',
      channel: activeChannel,
      totalSteps: unifiedTotalSteps,
    });
  };

  const unifiedReset = () => {
    if (isLcrsActive) {
      dispatchPlayback({ type: 'RESET_CHANNEL', channel: 'lcrs' });
      return;
    }
    resetPlayback();
  };

  const unifiedSkipToEnd = () => {
    dispatchPlayback({
      type: 'SKIP_TO_END',
      channel: activeChannel,
      totalSteps: unifiedTotalSteps,
    });
  };

  // 全域鍵盤快捷鍵：以 ref 保存最新回呼，只在掛載時綁定一次，且彈窗開啟時忽略背景快捷鍵
  const keyDownHandlerRef = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyDownHandlerRef.current = (event: KeyboardEvent) => {
      if (!isActivePane) {
        return;
      }
      const eventTarget = event.target as HTMLElement | null;
      const isEditing = Boolean(
        eventTarget &&
          (eventTarget.tagName === 'INPUT' ||
            eventTarget.tagName === 'TEXTAREA' ||
            eventTarget.tagName === 'SELECT' ||
            eventTarget.isContentEditable),
      );
      if (!isEditing && (event.metaKey || event.ctrlKey) && !event.altKey) {
        const lowerKey = event.key.toLowerCase();
        if (lowerKey === 'c') {
          const selection = window.getSelection()?.toString() ?? '';
          if (selection.length === 0) {
            event.preventDefault();
            void handleCopyTree();
            return;
          }
        } else if (lowerKey === 'v') {
          event.preventDefault();
          void handlePasteTree();
          return;
        }
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }
      const target = event.target;
      const targetTagName = target instanceof Element ? target.tagName : null;
      const targetIsContentEditable =
        target instanceof HTMLElement ? target.isContentEditable : false;

      const action = resolvePlaybackShortcut({
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        targetTagName,
        targetIsContentEditable,
      });
      if (!action) {
        return;
      }

      if (action === 'clear-pin') {
        if (pinnedNodeId) {
          event.preventDefault();
          setPinnedNodeId(null);
        }
        return;
      }

      if (action === 'toggle-play') {
        event.preventDefault();
        unifiedTogglePlay();
        if (soundEnabled) {
          playUiClick(soundVolume);
        }
        return;
      }

      if (action === 'step-prev') {
        event.preventDefault();
        unifiedStepPrev();
        return;
      }

      if (action === 'step-next') {
        event.preventDefault();
        unifiedStepNext();
        return;
      }

      if (action === 'speed-up') {
        event.preventDefault();
        setSpeedMs((prev) => adjustAnimationSpeedMs(prev, 'faster'));
        return;
      }

      if (action === 'speed-down') {
        event.preventDefault();
        setSpeedMs((prev) => adjustAnimationSpeedMs(prev, 'slower'));
        return;
      }

      if (action === 'reset') {
        event.preventDefault();
        unifiedReset();
      }
    };
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyDownHandlerRef.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  // 監聽多視窗「同步播放」廣播訊號
  const lastSyncSeqRef = useRef<number>(0);
  useEffect(() => {
    if (!syncPlaybackSignal || syncPlaybackSignal.seq === lastSyncSeqRef.current) {
      return;
    }
    lastSyncSeqRef.current = syncPlaybackSignal.seq;
    if (syncPlaybackSignal.action === 'play') {
      dispatchPlayback({
        type: 'PLAY_FROM_START',
        channel: isLcrsActive
          ? 'lcrs'
          : viewMode === 'linked-list' && linkedSubMode === 'singly-flattened'
            ? 'list'
            : 'tree',
        totalSteps: unifiedTotalSteps,
      });
    } else if (syncPlaybackSignal.action === 'pause') {
      dispatchPlayback({ type: 'PAUSE', showOverlay: true });
    } else if (syncPlaybackSignal.action === 'reset') {
      dispatchPlayback({
        type: 'RESET_CHANNEL',
        channel: isLcrsActive
          ? 'lcrs'
          : viewMode === 'linked-list' && linkedSubMode === 'singly-flattened'
            ? 'list'
            : 'tree',
      });
    }
  }, [syncPlaybackSignal, isLcrsActive, viewMode, linkedSubMode, unifiedTotalSteps, dispatchPlayback]);

  const motionDurationMs = computeMotionDurationMs(speedMs);
  const rootStyle = { '--anim-duration': `${motionDurationMs}ms` } as CSSProperties;
  const currentMutateNote =
    mutateTarget === 'linked-list'
      ? (activeListFrame?.note ?? null)
      : (activeMutationFrame?.note ?? null);

  return (
    <div
      style={rootStyle}
      className="flex h-full w-full min-w-0 max-w-full flex-col overflow-hidden"
    >
      {/* 頂部控制區（1/2 圖原地顯示；3/4 圖自動投射到上方單一共用 Bar 槽位） */}
      <PaneToolbarSlot>
      <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/90 px-3 py-1.5">
        <div className="flex w-full items-center gap-1.5 md:w-auto md:flex-wrap md:gap-2">
          <div
            data-sound-layer="tab"
            className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg bg-slate-200/80 p-0.5 md:flex-initial md:overflow-visible dark:bg-slate-800"
          >
            {TOOL_TABS.map((tab) => {
              const isDisabledInLcrs = isLcrsActive && tab.id === 'animate';
              const isCurrent = !isDisabledInLcrs && activeTab === tab.id && !panelCollapsed;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-demo-id={`tree-tab-${tab.id}`}
                  aria-disabled={isDisabledInLcrs}
                  onClick={() => {
                    if (isDisabledInLcrs) {
                      lcrsAnimatePokeRef.current += 1;
                      setStatusMessage(
                        lcrsAnimatePokeRef.current >= 3
                          ? isEn
                            ? 'Hey! Stop poking it!'
                            : '吼 你皮在癢喔'
                          : isEn
                            ? 'This feature is not available in LCRS view.'
                            : '這裡沒有此功能',
                      );
                      return;
                    }
                    lcrsAnimatePokeRef.current = 0;
                    if (activeTab === tab.id && !panelCollapsed) {
                      setPanelCollapsed(true);
                    } else {
                      setActiveTab(tab.id);
                      setPanelCollapsed(false);
                    }
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-bold transition ${
                    isDisabledInLcrs
                      ? 'cursor-not-allowed text-slate-400 opacity-50 dark:text-slate-500'
                      : isCurrent
                        ? 'bg-white text-indigo-900 shadow-sm dark:bg-slate-700 dark:text-indigo-100'
                        : 'text-slate-900 hover:bg-white/75 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700/80 dark:hover:text-white'
                  }`}
                >
                  {isEn
                    ? tab.id === 'build'
                      ? '1. Build Tree'
                      : tab.id === 'animate'
                        ? '2. Traverse & Search'
                        : tab.id === 'mutate'
                          ? '3. BST & Heap'
                          : '4. Display & Inspect'
                    : tab.label}
                </button>
              );
            })}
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
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition ${
              panelCollapsed
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700 md:border-slate-300 md:bg-white md:text-slate-600 dark:border-indigo-500/50 dark:bg-indigo-950/70 dark:text-indigo-200 dark:md:border-slate-600 dark:md:bg-slate-800 dark:md:text-slate-300'
                : 'border-indigo-500 bg-indigo-600 text-white md:border-slate-300 md:bg-white md:text-slate-600 dark:md:border-slate-600 dark:md:bg-slate-800 dark:md:text-slate-300'
            }`}
          >
            <span className="md:hidden">{panelCollapsed ? (isEn ? 'Open' : '展開') : isEn ? 'Hide' : '收合'}</span>
            <span className="text-base leading-none">{panelCollapsed ? '▾' : '▴'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <HoldToClearButton
            variant="pill"
            isEn={isEn}
            disabled={built.nodeCount === 0}
            onConfirm={() => {
              setInputText('');
              setAppliedText('');
              setAllowLargeRender(false);
              setCustomFlatValues(null);
              setListAnim(null);
              setMutationResult(null);
              resetPlayback();
              setStatusMessage(isEn ? 'Canvas cleared.' : '已安全清空畫布。');
            }}
          />
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600">
            {isEn
              ? `Nodes ${built.nodeCount} · H ${built.height}`
              : `節點 ${built.nodeCount}・樹高 ${built.height}`}
          </span>
          <div className="inline-flex items-center rounded-full bg-white p-0.5 shadow-sm ring-1 ring-zinc-300 dark:bg-zinc-800 dark:ring-zinc-700">
            <button
              type="button"
              onClick={() => {
                void handleCopyTree();
                setCopiedTreeFeedback(true);
                if (copyTreeTimerRef.current !== null) window.clearTimeout(copyTreeTimerRef.current);
                copyTreeTimerRef.current = window.setTimeout(() => setCopiedTreeFeedback(false), 1400);
              }}
              disabled={built.nodeCount === 0}
              title={isEn ? 'Copy tree (Cmd/Ctrl+C)' : '複製整棵樹（Cmd/Ctrl+C）'}
              aria-label={isEn ? 'Copy tree' : '複製樹'}
              className={`inline-flex h-6 w-7 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${
                copiedTreeFeedback
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="play-glyph-layer absolute"
                  style={{
                    opacity: copiedTreeFeedback ? 0 : 1,
                    transform: copiedTreeFeedback ? 'scale(0.4) rotate(-25deg)' : 'scale(1)',
                  }}
                >
                  <rect x="4.5" y="4.5" width="7" height="7" rx="1.4" />
                  <path d="M9.5 4.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5" />
                </svg>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="play-glyph-layer absolute text-emerald-600 dark:text-emerald-400"
                  style={{
                    opacity: copiedTreeFeedback ? 1 : 0,
                    transform: copiedTreeFeedback ? 'scale(1)' : 'scale(0.4) rotate(25deg)',
                  }}
                >
                  <path d="M2.5 7.5 5.5 10.5 11.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handlePasteTree()}
              title={isEn ? 'Paste tree (Cmd/Ctrl+V)' : '貼上樹狀圖（Cmd/Ctrl+V）'}
              aria-label={isEn ? 'Paste tree' : '貼上樹'}
              className="inline-flex h-6 w-7 items-center justify-center rounded-full text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 2.5h4a1 1 0 0 1 1 1V4H4v-.5a1 1 0 0 1 1-1Z" />
                <path d="M4 3.5H3a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1" />
              </svg>
            </button>
          </div>
          {anyPlaying ? (
            <button
              type="button"
              onClick={() => dispatchPlayback({ type: 'PAUSE', showOverlay: true })}
              className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
            >
              {isEn ? '⏸ Playing · Pause' : '⏸ 動畫播放中・點此暫停'}
            </button>
          ) : null}
        </div>
      </div>

      {/* 依頁籤顯示對應單一控制面板（絲滑縮放收合以最大化畫布） */}
      <div className="collapse-grid" data-collapsed={hideChrome}>
        <div className="collapse-inner">
          {activeTab === 'build' ? (
            <InputPanel
              inputText={inputText}
              onInputTextChange={setInputText}
              onApplyText={handleApplyText}
              onGenerateRandom={handleGenerateRandom}
              onFileLoaded={handleFileLoaded}
              statusMessage={statusMessage}
            />
          ) : null}

          {activeTab === 'animate' ? (
        <TraversalPanel
          activeMode={activeMode}
          order={traversalOrder}
          onOrderChange={handleOrderChange}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          searchMode={searchMode}
          onSearchModeChange={(mode) => {
            setSearchMode(mode);
            if (activeMode === 'search') {
              resetPlayback();
            }
          }}
          onStartSearch={handleStartSearch}
          searchOutcomeText={searchOutcomeText}
          searchNotFound={searchNotFound}
          steps={activeSteps}
          currentStep={currentStep}
          classifyColors={classifyColors}
          onToggleClassifyColors={() => setClassifyColors((prev) => !prev)}
          autoFocusSubtree={autoFocusSubtree}
          onToggleAutoFocusSubtree={() => setAutoFocusSubtree((prev) => !prev)}
          nestedTokens={nestedTraversalTokens}
          focusRoleMap={focusRoleMap}
          focusNodeLabel={focusNodeLabel}
          isSubtreeFocused={isSubtreeFocused}
          isPinnedFocus={Boolean(pinnedNodeId)}
          onClearPinnedFocus={() => setPinnedNodeId(null)}
          onSelectFocusNode={(nodeId) =>
            setPinnedNodeId((prev) => (prev === nodeId ? null : nodeId))
          }
        />
      ) : null}

          {activeTab === 'mutate' ? (
        <MutatePanel
          targetMode={mutateTarget}
          onTargetModeChange={handleMutateTargetChange}
          activeNote={currentMutateNote}
          hasMixedTypes={hasMixedTypes}
          nodeCount={built.nodeCount}
          onBstInsert={(val) =>
            startTreeMutation(
              computeBstInsertAnimation(baseBuilt.root, val),
              isEn ? `BST insert "${val}" executed.` : `已執行 BST 插入「${val}」。`,
            )
          }
          onBstDelete={(val) =>
            startTreeMutation(
              computeBstDeleteAnimation(baseBuilt.root, val),
              isEn ? `BST delete "${val}" executed.` : `已執行 BST 刪除「${val}」。`,
            )
          }
          onHeapPush={(val, kind) =>
            startTreeMutation(
              computeHeapPushAnimation(baseBuilt.root, val, kind),
              isEn
                ? `${kind === 'max' ? 'Max' : 'Min'}-Heap push "${val}" executed.`
                : `已執行${kind === 'max' ? '最大' : '最小'}堆積插入「${val}」。`,
            )
          }
          onHeapPop={(kind) =>
            startTreeMutation(
              computeHeapPopAnimation(baseBuilt.root, kind),
              isEn
                ? `${kind === 'max' ? 'Max' : 'Min'}-Heap pop executed.`
                : `已執行${kind === 'max' ? '最大' : '最小'}堆積刪除頂端。`,
            )
          }
          onConvertHeap={(kind) =>
            startTreeMutation(
              computeBuildHeapAnimation(baseBuilt.root, kind),
              isEn
                ? `Animating build ${kind === 'max' ? 'Max' : 'Min'}-Heap.`
                : `正在播放轉為${kind === 'max' ? '最大' : '最小'}堆積動畫。`,
            )
          }
          onListInsert={handleListInsert}
          onListDelete={handleListDelete}
          hasCustomList={customFlatValues !== null}
          onResetCustomList={() => {
            setCustomFlatValues(null);
            setListAnim(null);
            dispatchPlayback({ type: 'RESET_CHANNEL', channel: 'list' });
          }}
        />
      ) : null}

          {activeTab === 'inspect' ? (
        <div>
          <DisplayOptionsBar options={displayOptions} onChange={setDisplayOptions} />
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-1.5 text-xs">
            <span className="text-slate-600">
              {isEn
                ? 'Hover any node to inspect parent/children/siblings, degree, path, and plain-language definitions.'
                : '滑鼠移到樹上任意節點，即可檢視父／子／兄弟、階度、路徑與白話定義。'}
            </span>
            <button
              type="button"
              onClick={() => setShowClassifier((prev) => !prev)}
              className={`rounded-md px-2.5 py-1 font-semibold ${
                showClassifier
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {showClassifier
                ? isEn
                  ? 'Hide Tree Classifier'
                  : '隱藏下方樹型診斷'
                : isEn
                  ? 'Show Tree Classifier'
                  : '顯示下方樹型診斷'}
            </button>
          </div>
        </div>
      ) : null}
        </div>
      </div>

      {/* 僅在「2. 走訪」頁籤顯示完整播放列；播放中離開頁籤時改由右下角液態玻璃懸浮膠囊接手 */}
      {!hideChrome && activeTab === 'animate' ? (
        <PlaybackBar
        contextLabel={unifiedContextLabel}
        isPlaying={unifiedIsPlaying}
        currentIndex={unifiedCurrentIndex}
        totalSteps={unifiedTotalSteps}
        canStepPrev={isLcrsActive ? lcrsStage > 0 : unifiedCurrentIndex > -1}
        canStepNext={unifiedCurrentIndex < unifiedTotalSteps - 1}
        canReset={isLcrsActive ? lcrsStage > 0 || unifiedIsPlaying : unifiedCurrentIndex !== -1 || unifiedIsPlaying}
        isLargeTree={!isLcrsActive && isLargeTree}
        speedMs={speedMs}
        onSpeedChange={setSpeedMs}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        soundVolume={soundVolume}
        onSoundVolumeChange={setSoundVolume}
        onTogglePlay={unifiedTogglePlay}
        onStepPrev={unifiedStepPrev}
        onStepNext={unifiedStepNext}
        onReset={unifiedReset}
        onSkipToEnd={unifiedSkipToEnd}
        />
      ) : null}
      </PaneToolbarSlot>

      {statusMessage &&
      /(BST|Max-Heap|Min-Heap|堆積|二元搜尋樹|無法|違反|不可|沒有此功能|皮在癢|cannot|invalid|violat|not available|stop poking)/i.test(
        statusMessage,
      ) ? (
        <RuleViolationBanner message={statusMessage} onDismiss={() => setStatusMessage(null)} />
      ) : null}

      {/* 中央畫布區 ＋ 右側常駐可收合結構切換抽屜 */}
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <div
          ref={canvasContainerRef}
          className="relative flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          <PlayStateOverlay overlay={playOverlay} />
          <FloatingPlayPausePill
            visible={
              unifiedTotalSteps > 0 &&
              (unifiedIsPlaying || unifiedCurrentIndex >= 0) &&
              (hideChrome || activeTab !== 'animate')
            }
            cleanPreview={cleanPreview}
            isPlaying={unifiedIsPlaying}
            currentIndex={unifiedCurrentIndex}
            totalSteps={unifiedTotalSteps}
            soundEnabled={soundEnabled}
            soundVolume={soundVolume}
            onTogglePlay={unifiedTogglePlay}
            returnLabel={isLcrsActive ? (isEn ? 'LCRS' : '回轉換') : undefined}
            onReturnToPlaybackTab={() => {
              setActiveTab('animate');
              setPanelCollapsed(false);
            }}
          />

          {isLargeTree && !allowLargeRender ? (
            <div className="flex flex-1 items-center justify-center bg-slate-50 p-8">
              <div className="max-w-md rounded-xl border border-amber-300 bg-amber-50 p-6 text-center shadow-sm">
                <h3 className="text-sm font-bold text-amber-900">
                  {isEn
                    ? `Large Tree Guard (${built.nodeCount} nodes)`
                    : `大資料量防呆提示（共 ${built.nodeCount} 個節點）`}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-amber-800">
                  {isEn
                    ? `Node count exceeds ${LARGE_TREE_THRESHOLD}. To keep the browser responsive, you can skip frame-by-frame animation and render statically with O(N) layout.`
                    : `節點數已超過 ${LARGE_TREE_THRESHOLD} 個。為避免瀏覽器卡頓，您可以選擇跳過逐幀動畫、以 O(N) 排版直接靜態渲染整棵樹。`}
                </p>
                <button
                  type="button"
                  onClick={() => setAllowLargeRender(true)}
                  className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  {isEn ? 'Skip Animation & Render' : '跳過動畫，直接渲染'}
                </button>
              </div>
            </div>
          ) : (
            <div
              key={`${viewMode}-${viewMode === 'linked-list' ? linkedSubMode : 'v'}`}
              className="cbs-view-morph-enter flex min-h-0 flex-1 flex-col"
            >
              {viewMode === 'lcrs' ? (
                <LcrsView
                  stage={lcrsStage}
                  isPlaying={unifiedIsPlaying}
                  soundEnabled={soundEnabled}
                  soundVolume={soundVolume}
                  onTogglePlay={unifiedTogglePlay}
                  onStepPrev={unifiedStepPrev}
                  onStepNext={unifiedStepNext}
                  onReset={unifiedReset}
                  showZoomBar={effectiveShowZoomBar}
                  cleanPreview={cleanPreview}
                  onStageChange={(stage) => dispatchPlayback({ type: 'SET_LCRS_STAGE', stage })}
                  onStopPlaying={() => dispatchPlayback({ type: 'PAUSE' })}
                  onApplyBinaryTokens={(tokens) => {
                    const formatted = formatLevelOrderTokens(tokens);
                    setInputText(formatted);
                    setAppliedText(formatted);
                    setAllowLargeRender(false);
                    setCustomFlatValues(null);
                    setBloomSeq((s) => s + 1);
                    resetPlayback();
                    handleSelectViewMode('tree');
                    setStatusMessage(
                      isEn
                        ? 'Applied LCRS binary tree to main visualizer.'
                        : '已將 LCRS 轉換後的二元樹套用到主樹狀圖。',
                    );
                  }}
                />
              ) : viewMode === 'tree' ? (
                <TreeCanvas
                  layout={layout}
                  activeNodeId={activeNodeId}
                  matchedNodeId={matchedNodeId}
                  missedNodeId={missedNodeId}
                  visitedNodeIds={visitedNodeIds}
                  nodeClassifyColors={nodeClassifyColors}
                  dimOutsideClassify={isSubtreeFocused}
                  bloomSeq={bloomSeq}
                  isWipingTree={isWipingTree}
                  completionWaveNodeId={
                    activeMode === 'search' && matchedNodeId
                      ? matchedNodeId
                      : activeMode === 'traversal' &&
                          activeSteps.length > 0 &&
                          currentStep === activeSteps.length - 1
                        ? (activeSteps[currentStep]?.nodeId ?? null)
                        : null
                  }
                  incomingNode={incomingNode}
                  inspectorMap={inspectorMap}
                  displayOptions={displayOptions}
                  pinnedNodeId={pinnedNodeId}
                  onPinnedNodeChange={setPinnedNodeId}
                  showZoomBar={effectiveShowZoomBar}
                  onQuickAddChild={handleDirectAddChild}
                  onQuickEditNode={handleDirectEditNode}
                  onQuickDeleteNode={handleDirectDeleteNode}
                />
              ) : (
                <LinkedListView
                  subMode={linkedSubMode}
                  showZoomBar={effectiveShowZoomBar}
                  onQuickAddChild={handleDirectAddChild}
                  onQuickEditNode={handleDirectEditNode}
                  onQuickDeleteNode={handleDirectDeleteNode}
                  onQuickInsertListNode={handleListInsert}
                  onQuickEditListNode={handleListEdit}
                  onQuickDeleteListNode={handleListDelete}
                  pointerLayout={pointerLayout}
                  flattenedList={flattenedList}
                  displayedFlatValues={displayedFlatValues}
                  activeListFrame={activeListFrame}
                  activeNodeId={activeNodeId}
                  missedNodeId={missedNodeId}
                  visitedNodeIds={visitedNodeIds}
                  nodeClassifyColors={nodeClassifyColors}
                  dimOutsideClassify={isSubtreeFocused}
                />
              )}
            </div>
          )}

          {showHeapStrip && heapAnalysis ? (
            <div className="cbs-slide-up-enter">
              <HeapView analysis={heapAnalysis} hasMixedTypes={hasMixedTypes} />
            </div>
          ) : null}
          {showClassifier && classification ? (
            <div className="cbs-slide-up-enter">
              <ClassifierPanel classification={classification} />
            </div>
          ) : null}
        </div>

        {!cleanPreview ? (
          <StructureDrawer
          open={drawerOpen}
          onToggleOpen={() => setDrawerOpen((prev) => !prev)}
          viewMode={viewMode}
          linkedSubMode={linkedSubMode}
          showHeapStrip={showHeapStrip}
          showClassifier={showClassifier}
          onSelectTree={() => handleSelectViewMode('tree')}
          onSelectLinkedPointers={() => {
            handleSelectViewMode('linked-list');
            setLinkedSubMode('binary-pointers');
          }}
          onSelectSinglyList={() => {
            handleSelectViewMode('linked-list');
            setLinkedSubMode('singly-flattened');
          }}
          onSelectLcrs={() => handleSelectViewMode('lcrs')}
          onToggleHeapStrip={() => setShowHeapStrip((prev) => !prev)}
          onToggleClassifier={() => setShowClassifier((prev) => !prev)}
          />
        ) : null}
      </div>
    </div>
  );
}
