import type { CSSProperties, MouseEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeBstDeleteAnimation,
  computeBstInsertAnimation,
} from '../logic/bstMutate';
import { usePreferences } from '../../../shell/preferences';
import { buildBinaryTreeFromLevelOrder } from '../logic/builder';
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
import type { ExportImageFormat, ExportViewKey } from '../logic/svgExport';
import { computeTraversalSteps } from '../logic/traversal';
import type {
  CanvasDisplayOptions,
  RandomTreeShape,
  SearchMode,
  TraversalOrder,
  TreeMutationResult,
} from '../logic/types';
import { ClassifierPanel } from './ClassifierPanel';
import { DisplayOptionsBar } from './DisplayOptionsBar';
import { exportCanvasFromContainer } from './exportSvg';
import { HeapView } from './HeapView';
import { InputPanel } from './InputPanel';
import { type LcrsStage, LcrsView } from './LcrsView';
import { LinkedListView, type LinkedSubMode } from './LinkedListView';
import { MutatePanel, type MutateTargetMode } from './MutatePanel';
import { PlaybackBar } from './PlaybackBar';
import { playStepTone, playUiClick } from './sound';
import { StructureDrawer } from './StructureDrawer';
import { type PlaybackSequenceItem, TraversalPanel } from './TraversalPanel';
import { TreeCanvas } from './TreeCanvas';

const INITIAL_TREE_TEXT = '10, 5, 15, 3, 7, 12, 20';
const LARGE_TREE_THRESHOLD = 150;

type ToolTab = 'build' | 'animate' | 'mutate' | 'inspect';

const TOOL_TABS: ReadonlyArray<{ id: ToolTab; label: string }> = [
  { id: 'build', label: '1. 建立樹' },
  { id: 'animate', label: '2. 走訪與搜尋' },
  { id: 'mutate', label: '3. 插入與刪除' },
  { id: 'inspect', label: '4. 顯示與診斷' },
];

export function TreeVisualizerTool() {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [activeTab, setActiveTab] = useState<ToolTab>('build');
  const [inputText, setInputText] = useState<string>(INITIAL_TREE_TEXT);
  const [appliedText, setAppliedText] = useState<string>(INITIAL_TREE_TEXT);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [allowLargeRender, setAllowLargeRender] = useState<boolean>(false);

  // 右側常駐可收合結構抽屜狀態
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'tree' | 'linked-list' | 'lcrs'>('tree');
  const [linkedSubMode, setLinkedSubMode] = useState<LinkedSubMode>('binary-pointers');
  const [showHeapStrip, setShowHeapStrip] = useState<boolean>(false);
  const [showClassifier, setShowClassifier] = useState<boolean>(false);

  // 走訪、搜尋、增刪播放狀態
  const [activeMode, setActiveMode] = useState<'traversal' | 'search' | 'mutate'>('traversal');
  const [mutateTarget, setMutateTarget] = useState<MutateTargetMode>('bst');
  const [traversalOrder, setTraversalOrder] = useState<TraversalOrder>('preorder');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [appliedSearchQuery, setAppliedSearchQuery] = useState<string>('');
  const [searchMode, setSearchMode] = useState<SearchMode>('bst');
  const [mutationResult, setMutationResult] = useState<TreeMutationResult | null>(null);

  // 單向鏈結串列專屬動畫狀態
  const [customFlatValues, setCustomFlatValues] = useState<readonly string[] | null>(null);
  const [listAnim, setListAnim] = useState<LinkedListMutationResult | null>(null);
  const [listStep, setListStep] = useState<number>(-1);
  const [listPlaying, setListPlaying] = useState<boolean>(false);

  // 一般樹轉二元樹 (LCRS) 4 步驟動畫狀態
  const [lcrsStage, setLcrsStage] = useState<LcrsStage>(0);
  const [lcrsPlaying, setLcrsPlaying] = useState<boolean>(false);

  const [currentStep, setCurrentStep] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playOverlay, setPlayOverlay] = useState<{ kind: 'play' | 'pause'; seq: number } | null>(
    null,
  );
  const [speedMs, setSpeedMs] = useState<number>(550);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [soundVolume, setSoundVolume] = useState<number>(0.75);
  const [pinnedNodeId, setPinnedNodeId] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<ExportImageFormat | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const [displayOptions, setDisplayOptions] = useState<CanvasDisplayOptions>({
    showRootBadge: true,
    showDegree: true,
    showDepth: false,
    showPathHighlight: true,
    showHoverDefinitions: true,
  });

  const baseBuilt = useMemo(() => {
    const parsed = parseTreeText(appliedText);
    return buildBinaryTreeFromLevelOrder(parsed.tokens);
  }, [appliedText]);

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
    if (!shouldRenderCanvas) {
      return layoutBinaryTree(null);
    }
    return layoutBinaryTree(built.root, {
      horizontalGap: 126,
      verticalGap: 112,
      paddingX: 90,
      paddingY: 88,
    });
  }, [built.root, shouldRenderCanvas]);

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

  const classification = useMemo(() => classifyBinaryTree(built.root), [built.root]);
  const heapAnalysis = useMemo(() => analyzeHeap(built.root), [built.root]);
  const hasMixedTypes = useMemo(
    () => hasMixedNumericAndText(parseTreeText(appliedText).tokens),
    [appliedText],
  );
  const inspectorMap = useMemo(() => buildNodeInspectorMap(built.root), [built.root]);
  const flattenedList = useMemo(
    () => (shouldRenderCanvas ? flattenTreeToLinkedList(built.root, traversalOrder) : []),
    [built.root, shouldRenderCanvas, traversalOrder],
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

  const activeNodeId =
    currentStep >= 0 && currentStep < activeSteps.length
      ? (activeSteps[currentStep]?.nodeId ?? null)
      : null;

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
        playStepTone('found', currentStep, soundVolume);
      } else if (currentStep === activeSteps.length - 1 && !searchResult.found) {
        playStepTone('not-found', currentStep, soundVolume);
      } else {
        playStepTone('step', currentStep, soundVolume);
      }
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

  // 樹動畫計時器（透過 setTimeout 推進單步並於末幀停止，避免同步 setState 與 updater 副作用）
  useEffect(() => {
    if (!isPlaying || activeSteps.length === 0) {
      return;
    }
    const maxStep = activeSteps.length - 1;
    const timerId = window.setTimeout(() => {
      if (currentStep >= maxStep) {
        setIsPlaying(false);
        return;
      }
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      if (nextStep >= maxStep) {
        setIsPlaying(false);
      }
    }, speedMs);
    return () => window.clearTimeout(timerId);
  }, [isPlaying, currentStep, speedMs, activeSteps.length]);

  // 單向鏈結串列動畫計時器
  useEffect(() => {
    if (!listPlaying || !listAnim || listAnim.frames.length === 0) {
      return;
    }
    const maxStep = listAnim.frames.length - 1;
    const timerId = window.setTimeout(() => {
      if (listStep >= maxStep) {
        setListPlaying(false);
        return;
      }
      const nextStep = listStep + 1;
      setListStep(nextStep);
      if (nextStep >= maxStep) {
        setListPlaying(false);
      }
    }, speedMs);
    return () => window.clearTimeout(timerId);
  }, [listAnim, listPlaying, listStep, speedMs]);

  // LCRS 4 步驟動畫計時器（與全域速度連動）
  useEffect(() => {
    if (!lcrsPlaying) {
      return;
    }
    const timerId = window.setTimeout(() => {
      if (lcrsStage >= 3) {
        setLcrsPlaying(false);
        return;
      }
      const nextStage = (lcrsStage + 1) as LcrsStage;
      setLcrsStage(nextStage);
      if (nextStage >= 3) {
        setLcrsPlaying(false);
      }
    }, Math.max(450, Math.round(speedMs * 1.4)));
    return () => window.clearTimeout(timerId);
  }, [lcrsPlaying, lcrsStage, speedMs]);

  const resetPlayback = () => {
    setIsPlaying(false);
    setCurrentStep(-1);
    setListPlaying(false);
    setListStep(-1);
    setLcrsPlaying(false);
    setPinnedNodeId(null);
  };

  const handleApplyText = (text: string) => {
    setAppliedText(text);
    setAllowLargeRender(false);
    setCustomFlatValues(null);
    resetPlayback();
    setStatusMessage('已更新樹狀圖。');
  };

  const handleGenerateRandom = (nodeCount: number, shape: RandomTreeShape) => {
    const tokens = generateRandomTreeTokens({ nodeCount, shape });
    const formatted = formatLevelOrderTokens(tokens);
    setInputText(formatted);
    setAppliedText(formatted);
    setAllowLargeRender(false);
    setCustomFlatValues(null);
    resetPlayback();
    setStatusMessage(`已隨機產生 ${nodeCount} 個節點（${shape}）。`);
  };

  const handleFileLoaded = (text: string, fileName: string) => {
    setInputText(text);
    setAppliedText(text);
    setAllowLargeRender(false);
    setCustomFlatValues(null);
    resetPlayback();
    setStatusMessage(`已匯入檔案：${fileName}`);
  };

  const startTreeMutation = (result: TreeMutationResult, message: string) => {
    if (result.frames.length === 0) {
      return;
    }
    setMutationResult(result);
    setActiveMode('mutate');
    setCurrentStep(0);
    setIsPlaying(true);
    setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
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

  const handleListInsert = (value: string, pos?: number) => {
    const current = customFlatValues ?? baseFlatValues;
    const res = computeLinkedListInsertAnimation(current, value, pos);
    if (res.frames.length === 0) {
      return;
    }
    setViewMode('linked-list');
    setLinkedSubMode('singly-flattened');
    setListAnim(res);
    setListStep(0);
    setListPlaying(true);
    setCustomFlatValues(res.finalValues);
    setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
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
    setListStep(0);
    setListPlaying(true);
    if (res.changed) {
      setCustomFlatValues(res.finalValues);
    }
    setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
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
    setActiveMode('search');
    setAppliedSearchQuery(trimmed);
    setCurrentStep(0);
    setIsPlaying(true);
    setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleTogglePlay = () => {
    if (activeSteps.length === 0) {
      return;
    }
    if (isPlaying) {
      setIsPlaying(false);
      setPlayOverlay((prev) => ({ kind: 'pause', seq: (prev?.seq ?? 0) + 1 }));
      return;
    }
    if (currentStep >= activeSteps.length - 1 || currentStep < 0) {
      setCurrentStep(0);
    }
    setIsPlaying(true);
    setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleStepPrev = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(-1, prev - 1));
  };

  const handleStepNext = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.min(activeSteps.length - 1, prev + 1));
  };

  const handleSkipToEnd = () => {
    setIsPlaying(false);
    if (activeSteps.length > 0) {
      setCurrentStep(activeSteps.length - 1);
    }
  };

  const searchOutcomeText =
    activeMode === 'search' && appliedSearchQuery
      ? searchResult.found
        ? `✓ 已找到「${searchResult.target}」（共檢查 ${searchResult.steps.length} 步）`
        : `✕ 找不到「${searchResult.target}」（共檢查 ${searchResult.steps.length} 步）`
      : null;

  const handleWorkspaceClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!soundEnabled) {
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const interactive = target.closest('button, input[type="checkbox"]');
    if (!interactive) {
      return;
    }
    if (interactive.getAttribute('data-skip-ui-click') === 'true') {
      return;
    }
    if (interactive instanceof HTMLButtonElement && interactive.disabled) {
      return;
    }
    playUiClick(soundVolume);
  };

  const isLcrsActive = viewMode === 'lcrs';
  const isListModeActive =
    viewMode === 'linked-list' &&
    linkedSubMode === 'singly-flattened' &&
    listAnim !== null &&
    listAnim.frames.length > 0;

  const anyPlaying = isPlaying || listPlaying || lcrsPlaying;

  const unifiedIsPlaying = isLcrsActive
    ? lcrsPlaying
    : isListModeActive
      ? listPlaying
      : isPlaying;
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
    ? 'LCRS 轉換動畫'
    : isListModeActive
      ? '單向鏈結串列動畫'
      : activeMode === 'search'
        ? '節點搜尋動畫'
        : activeMode === 'mutate'
          ? '增刪調整動畫'
          : '樹走訪動畫';

  const unifiedTogglePlay = () => {
    if (isLcrsActive) {
      if (lcrsPlaying) {
        setLcrsPlaying(false);
        setPlayOverlay((prev) => ({ kind: 'pause', seq: (prev?.seq ?? 0) + 1 }));
      } else {
        if (lcrsStage >= 3) {
          setLcrsStage(0);
        }
        setLcrsPlaying(true);
        setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
      }
      return;
    }
    if (isListModeActive && listAnim) {
      if (listPlaying) {
        setListPlaying(false);
        setPlayOverlay((prev) => ({ kind: 'pause', seq: (prev?.seq ?? 0) + 1 }));
      } else {
        if (listStep >= listAnim.frames.length - 1 || listStep < 0) {
          setListStep(0);
        }
        setListPlaying(true);
        setPlayOverlay((prev) => ({ kind: 'play', seq: (prev?.seq ?? 0) + 1 }));
      }
      return;
    }
    handleTogglePlay();
  };

  const unifiedStepPrev = () => {
    if (isLcrsActive) {
      setLcrsPlaying(false);
      setLcrsStage((prev) => Math.max(0, prev - 1) as LcrsStage);
      return;
    }
    if (isListModeActive) {
      setListPlaying(false);
      setListStep((prev) => Math.max(-1, prev - 1));
      return;
    }
    handleStepPrev();
  };

  const unifiedStepNext = () => {
    if (isLcrsActive) {
      setLcrsPlaying(false);
      setLcrsStage((prev) => Math.min(3, prev + 1) as LcrsStage);
      return;
    }
    if (isListModeActive && listAnim) {
      setListPlaying(false);
      setListStep((prev) => Math.min(listAnim.frames.length - 1, prev + 1));
      return;
    }
    handleStepNext();
  };

  const unifiedReset = () => {
    if (isLcrsActive) {
      setLcrsPlaying(false);
      setLcrsStage(0);
      return;
    }
    resetPlayback();
  };

  const unifiedSkipToEnd = () => {
    if (isLcrsActive) {
      setLcrsPlaying(false);
      setLcrsStage(3);
      return;
    }
    if (isListModeActive && listAnim) {
      setListPlaying(false);
      setListStep(listAnim.frames.length - 1);
      return;
    }
    handleSkipToEnd();
  };

  // 全域鍵盤快捷鍵：以 ref 保存最新回呼，只在掛載時綁定一次，且彈窗開啟時忽略背景快捷鍵
  const keyDownHandlerRef = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyDownHandlerRef.current = (event: KeyboardEvent) => {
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
      }
    };
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyDownHandlerRef.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const motionDurationMs = computeMotionDurationMs(speedMs);
  const rootStyle = { '--anim-duration': `${motionDurationMs}ms` } as CSSProperties;
  const currentMutateNote =
    mutateTarget === 'linked-list'
      ? (activeListFrame?.note ?? null)
      : (activeMutationFrame?.note ?? null);

  return (
    <div
      style={rootStyle}
      className="flex h-full flex-col overflow-hidden"
      onClickCapture={handleWorkspaceClickCapture}
    >
      {/* 頂部 4 大精簡動作頁籤列 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/90 px-4 py-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
          {TOOL_TABS.map((tab) => {
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  isCurrent
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isEn
                  ? tab.id === 'build'
                    ? '1. Build Tree'
                    : tab.id === 'animate'
                      ? '2. Traverse & Search'
                      : tab.id === 'mutate'
                        ? '3. Insert & Delete'
                        : '4. Display & Inspect'
                  : tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {anyPlaying ? (
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setListPlaying(false);
                setLcrsPlaying(false);
                setPlayOverlay((prev) => ({ kind: 'pause', seq: (prev?.seq ?? 0) + 1 }));
              }}
              className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
            >
              {isEn ? '⏸ Playing · Pause' : '⏸ 動畫播放中・點此暫停'}
            </button>
          ) : null}
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
            {isEn
              ? `Nodes ${built.nodeCount} · Height ${built.height}`
              : `節點 ${built.nodeCount}・樹高 ${built.height}`}
          </span>
        </div>
      </div>

      {/* 依頁籤顯示對應單一控制面板 */}
      {activeTab === 'build' ? (
        <InputPanel
          inputText={inputText}
          onInputTextChange={setInputText}
          onApplyText={handleApplyText}
          onGenerateRandom={handleGenerateRandom}
          onFileLoaded={handleFileLoaded}
          nodeCount={built.nodeCount}
          treeHeight={built.height}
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
          steps={activeSteps}
          currentStep={currentStep}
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
              `已執行 BST 插入「${val}」。`,
            )
          }
          onBstDelete={(val) =>
            startTreeMutation(
              computeBstDeleteAnimation(baseBuilt.root, val),
              `已執行 BST 刪除「${val}」。`,
            )
          }
          onHeapPush={(val, kind) =>
            startTreeMutation(
              computeHeapPushAnimation(baseBuilt.root, val, kind),
              `已執行${kind === 'max' ? '最大' : '最小'}堆積插入「${val}」。`,
            )
          }
          onHeapPop={(kind) =>
            startTreeMutation(
              computeHeapPopAnimation(baseBuilt.root, kind),
              `已執行${kind === 'max' ? '最大' : '最小'}堆積刪除頂端。`,
            )
          }
          onConvertHeap={(kind) =>
            startTreeMutation(
              computeBuildHeapAnimation(baseBuilt.root, kind),
              `正在播放轉為${kind === 'max' ? '最大' : '最小'}堆積動畫。`,
            )
          }
          onListInsert={handleListInsert}
          onListDelete={handleListDelete}
          hasCustomList={customFlatValues !== null}
          onResetCustomList={() => {
            setCustomFlatValues(null);
            setListAnim(null);
            setListStep(-1);
            setListPlaying(false);
          }}
        />
      ) : null}

      {activeTab === 'inspect' ? (
        <div>
          <DisplayOptionsBar options={displayOptions} onChange={setDisplayOptions} />
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-1.5 text-xs">
            <span className="text-slate-600">
              滑鼠移到樹上任意節點，即可檢視父／子／兄弟、階度、路徑與白話定義。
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
              {showClassifier ? '隱藏下方樹型診斷' : '顯示下方樹型診斷'}
            </button>
          </div>
        </div>
      ) : null}

      {/* 常駐共用動畫播放控制列（統一控制樹走訪／搜尋／增刪、單向鏈結串列與 LCRS 4 步驟） */}
      <PlaybackBar
        contextLabel={unifiedContextLabel}
        isPlaying={unifiedIsPlaying}
        currentIndex={unifiedCurrentIndex}
        totalSteps={unifiedTotalSteps}
        canStepPrev={isLcrsActive ? lcrsStage > 0 : unifiedCurrentIndex > -1}
        canStepNext={unifiedCurrentIndex < unifiedTotalSteps - 1}
        canReset={isLcrsActive ? lcrsStage > 0 || lcrsPlaying : unifiedCurrentIndex !== -1 || unifiedIsPlaying}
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

      {/* 中央畫布區 ＋ 右側常駐可收合結構切換抽屜 */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          ref={canvasContainerRef}
          className="relative flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          {/* 右下角：全視圖一鍵匯出 SVG / PNG */}
          <div
            className="absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => {
                const exportKey: ExportViewKey =
                  viewMode === 'tree'
                    ? 'tree'
                    : viewMode === 'lcrs'
                      ? 'lcrs'
                      : linkedSubMode;
                setExportingFormat('svg');
                void exportCanvasFromContainer(canvasContainerRef.current, exportKey, 'svg')
                  .then((res) => {
                    setStatusMessage(res.message);
                  })
                  .finally(() => {
                    setExportingFormat(null);
                  });
              }}
              className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exportingFormat === 'svg' ? '匯出中…' : '匯出 SVG'}
            </button>
            <div className="h-4 w-px bg-slate-200" />
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => {
                const exportKey: ExportViewKey =
                  viewMode === 'tree'
                    ? 'tree'
                    : viewMode === 'lcrs'
                      ? 'lcrs'
                      : linkedSubMode;
                setExportingFormat('png');
                void exportCanvasFromContainer(canvasContainerRef.current, exportKey, 'png')
                  .then((res) => {
                    setStatusMessage(res.message);
                  })
                  .finally(() => {
                    setExportingFormat(null);
                  });
              }}
              className="rounded px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exportingFormat === 'png' ? '匯出中…' : '匯出 PNG'}
            </button>
          </div>
          {playOverlay ? (
            <div
              key={playOverlay.seq}
              className="animate-yt-badge pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            >
              <div
                className={`flex h-20 w-20 items-center justify-center rounded-full shadow-lg ${
                  playOverlay.kind === 'pause'
                    ? 'bg-rose-600/85 text-white'
                    : 'bg-slate-900/75 text-white'
                }`}
              >
                {playOverlay.kind === 'play' ? (
                  <svg viewBox="0 0 24 24" className="ml-1 h-9 w-9 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-9 w-9 fill-current" aria-hidden="true">
                    <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                  </svg>
                )}
              </div>
            </div>
          ) : null}

          {isLargeTree && !allowLargeRender ? (
            <div className="flex flex-1 items-center justify-center bg-slate-50 p-8">
              <div className="max-w-md rounded-xl border border-amber-300 bg-amber-50 p-6 text-center shadow-sm">
                <h3 className="text-sm font-bold text-amber-900">
                  大資料量防呆提示（共 {built.nodeCount} 個節點）
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-amber-800">
                  節點數已超過 {LARGE_TREE_THRESHOLD} 個。為避免瀏覽器卡頓，您可以選擇跳過逐幀動畫、以 O(N) 排版直接靜態渲染整棵樹。
                </p>
                <button
                  type="button"
                  onClick={() => setAllowLargeRender(true)}
                  className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  跳過動畫，直接渲染
                </button>
              </div>
            </div>
          ) : viewMode === 'lcrs' ? (
            <LcrsView
              stage={lcrsStage}
              onStageChange={setLcrsStage}
              onStopPlaying={() => setLcrsPlaying(false)}
              onApplyBinaryTokens={(tokens) => {
                const formatted = formatLevelOrderTokens(tokens);
                setInputText(formatted);
                setAppliedText(formatted);
                setAllowLargeRender(false);
                setCustomFlatValues(null);
                resetPlayback();
                setViewMode('tree');
                setStatusMessage('已將 LCRS 轉換後的二元樹套用到主樹狀圖。');
              }}
            />
          ) : viewMode === 'tree' ? (
            <TreeCanvas
              layout={layout}
              activeNodeId={activeNodeId}
              matchedNodeId={matchedNodeId}
              visitedNodeIds={visitedNodeIds}
              incomingNode={incomingNode}
              inspectorMap={inspectorMap}
              displayOptions={displayOptions}
              pinnedNodeId={pinnedNodeId}
              onPinnedNodeChange={setPinnedNodeId}
            />
          ) : (
            <LinkedListView
              subMode={linkedSubMode}
              pointerLayout={pointerLayout}
              flattenedList={flattenedList}
              displayedFlatValues={displayedFlatValues}
              activeListFrame={activeListFrame}
              activeNodeId={activeNodeId}
              visitedNodeIds={visitedNodeIds}
            />
          )}

          {showHeapStrip ? (
            <HeapView analysis={heapAnalysis} hasMixedTypes={hasMixedTypes} />
          ) : null}
          {showClassifier ? <ClassifierPanel classification={classification} /> : null}
        </div>

        <StructureDrawer
          open={drawerOpen}
          onToggleOpen={() => setDrawerOpen((prev) => !prev)}
          viewMode={viewMode}
          linkedSubMode={linkedSubMode}
          showHeapStrip={showHeapStrip}
          showClassifier={showClassifier}
          onSelectTree={() => setViewMode('tree')}
          onSelectLinkedPointers={() => {
            setViewMode('linked-list');
            setLinkedSubMode('binary-pointers');
          }}
          onSelectSinglyList={() => {
            setViewMode('linked-list');
            setLinkedSubMode('singly-flattened');
          }}
          onSelectLcrs={() => setViewMode('lcrs')}
          onToggleHeapStrip={() => setShowHeapStrip((prev) => !prev)}
          onToggleClassifier={() => setShowClassifier((prev) => !prev)}
        />
      </div>
    </div>
  );
}
