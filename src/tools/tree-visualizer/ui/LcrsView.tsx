import type { PointerEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasLegendBox } from '../../../shell/CanvasLegendBox';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import { PlayPauseButton } from '../../../shell/PlayPauseButton';
import {
  consumePendingTreeImport,
  getGeneralTreeClipboard,
  serializeGeneralTreeToLcrsText,
  TREE_IMPORT_READY_EVENT,
} from '../../../shell/treeClipboard';
import {
  AppleGlassNodeOrb,
  AppleLiquidRipple,
  clipLineToCircleBoundary,
  NodeHoldHintPill,
  NodeLongPressRing,
  SwissHoverGearRing,
  GeistHoverDodecagonRing,
} from '../../../shell/AppleGlassNodeEffects';
import { usePreferences } from '../../../shell/preferences';
import { useSupernovaFitListener } from '../../../shell/supernovaEvents';
import { useCanvasTouchGestures } from '../../../shell/useCanvasTouchGestures';
import { useLongPressEdit } from '../../../shell/useLongPressEdit';
import {
  convertGeneralTreeToLcrs,
  LCRS_PRESETS,
  parseGeneralTree,
} from '../logic/generalTree';

export type LcrsStage = 0 | 1 | 2 | 3;

interface LcrsViewProps {
  readonly stage: LcrsStage;
  readonly onStageChange: (stage: LcrsStage) => void;
  readonly onStopPlaying: () => void;
  readonly onApplyBinaryTokens: (tokens: readonly (string | null)[]) => void;
  readonly isPlaying?: boolean;
  readonly soundEnabled?: boolean;
  readonly soundVolume?: number;
  readonly onTogglePlay?: () => void;
  readonly onStepPrev?: () => void;
  readonly onStepNext?: () => void;
  readonly onReset?: () => void;
  readonly showZoomBar?: boolean;
  readonly cleanPreview?: boolean;
}

const STAGES: ReadonlyArray<{
  readonly stage: LcrsStage;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly descZh: string;
  readonly descEn: string;
}> = [
  {
    stage: 0,
    titleZh: '1. 原始一般樹',
    titleEn: '1. General Tree',
    descZh: '每個父節點可以有任意多個子節點（多叉樹）。',
    descEn: 'Each parent node can have any number of children (multi-way tree).',
  },
  {
    stage: 1,
    titleZh: '2. 加兄弟連線',
    titleEn: '2. Link Siblings',
    descZh: '將同一個父節點底下「相鄰的兄弟節點」用橘線串接起來（未來的右指標）。',
    descEn: 'Connect adjacent siblings under the same parent with orange links (future right pointers).',
  },
  {
    stage: 2,
    titleZh: '3. 去多餘父子線',
    titleEn: '3. Prune Parent Links',
    descZh: '每個父節點只保留指向「長子（第一個小孩）」的藍線，其餘父子連線移除。',
    descEn: 'Keep only the blue link to the leftmost child; remove extra parent-to-child links.',
  },
  {
    stage: 3,
    titleZh: '4. 旋轉為二元樹',
    titleEn: '4. Rotate Binary Tree',
    descZh: '順時針旋轉 45° 整理為標準二元樹：左指標＝長子，右指標＝下一個兄弟。',
    descEn: 'Rotate 45° into a standard binary tree: Left = First Child, Right = Next Sibling.',
  },
];

const NODE_RADIUS = 22;

export function LcrsView({
  stage,
  onStageChange,
  onStopPlaying,
  onApplyBinaryTokens,
  isPlaying = false,
  soundEnabled = true,
  soundVolume = 0.6,
  onTogglePlay,
  onStepPrev,
  onStepNext,
  onReset,
  showZoomBar = true,
  cleanPreview = false,
}: LcrsViewProps) {
  const { locale, uiSkin, theme } = usePreferences();
  const isAppleSkin = uiSkin === 'apple';
  const isDark = theme === 'dark';
  const isEn = locale === 'en';
  const [rawText, setRawText] = useState<string>(LCRS_PRESETS[0]!.text);
  const [appliedText, setAppliedText] = useState<string>(LCRS_PRESETS[0]!.text);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [isBarExpanded, setIsBarExpanded] = useState<boolean>(false);

  useEffect(() => {
    const applyPendingImport = () => {
      const pending = consumePendingTreeImport('tree-visualizer');
      if (!pending || pending.nodes.length === 0) return;
      const { text } = serializeGeneralTreeToLcrsText(pending.nodes);
      if (!text) return;
      setRawText(text);
      setAppliedText(text);
      onStopPlaying();
      onStageChange(0);
      setPasteNotice(
        isEn
          ? `✨ Auto-rendered from ${pending.sourceLabelEn}!`
          : `✨ 已從「${pending.sourceLabelZh}」一鍵匯入並自動渲染！`,
      );
    };
    applyPendingImport();
    window.addEventListener(TREE_IMPORT_READY_EVENT, applyPendingImport);
    return () => window.removeEventListener(TREE_IMPORT_READY_EVENT, applyPendingImport);
  }, [isEn, onStageChange, onStopPlaying]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [editingNodeValue, setEditingNodeValue] = useState<string | null>(null);
  const [editInput, setEditInput] = useState<string>('');
  const longPress = useLongPressEdit();
  const dragOriginRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const result = useMemo(() => {
    const parsed = parseGeneralTree(appliedText);
    return convertGeneralTreeToLcrs(parsed);
  }, [appliedText]);

  const handleQuickAddLcrsChild = (parentValue: string) => {
    const existing = new Set(activeLayout.nodes.map((n) => n.value));
    let nextLabel = '';
    for (let code = 65; code <= 90; code += 1) {
      const ch = String.fromCharCode(code);
      if (!existing.has(ch)) {
        nextLabel = ch;
        break;
      }
    }
    if (!nextLabel) {
      let n = 1;
      while (existing.has(`N${n}`)) n += 1;
      nextLabel = `N${n}`;
    }

    const lines = appliedText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    let updated = false;
    const nextLines = lines.map((line) => {
      const sepIdx = line.indexOf(':');
      if (sepIdx === -1) {
        return line;
      }
      const key = line.slice(0, sepIdx).trim();
      if (key === parentValue) {
        updated = true;
        const rest = line.slice(sepIdx + 1).trim();
        return rest.length > 0 ? `${key}: ${rest}, ${nextLabel}` : `${key}: ${nextLabel}`;
      }
      return line;
    });
    if (!updated) {
      nextLines.push(`${parentValue}: ${nextLabel}`);
    }
    const nextText = nextLines.join('\n');
    setRawText(nextText);
    setAppliedText(nextText);
  };

  const handleQuickRenameLcrsNode = (oldValue: string, nextValue: string) => {
    const trimmed = nextValue.trim();
    if (!trimmed || trimmed === oldValue) {
      return;
    }
    const lines = appliedText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const nextLines = lines.map((line) => {
      const sepIdx = line.indexOf(':');
      if (sepIdx === -1) {
        return line.trim() === oldValue ? trimmed : line;
      }
      const key = line.slice(0, sepIdx).trim();
      const nextKey = key === oldValue ? trimmed : key;
      const children = line
        .slice(sepIdx + 1)
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .map((s) => (s === oldValue ? trimmed : s));
      return children.length > 0 ? `${nextKey}: ${children.join(', ')}` : nextKey;
    });
    const nextText = nextLines.join('\n');
    setRawText(nextText);
    setAppliedText(nextText);
  };

  const handleQuickDeleteLcrsNode = (targetValue: string) => {
    const lines = appliedText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const nextLines: string[] = [];
    for (const line of lines) {
      const sepIdx = line.indexOf(':');
      if (sepIdx === -1) {
        if (line.trim() !== targetValue) {
          nextLines.push(line);
        }
        continue;
      }
      const key = line.slice(0, sepIdx).trim();
      if (key === targetValue) {
        continue;
      }
      const children = line
        .slice(sepIdx + 1)
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s !== targetValue);
      if (children.length > 0) {
        nextLines.push(`${key}: ${children.join(', ')}`);
      }
    }
    const nextText = nextLines.join('\n');
    setRawText(nextText);
    setAppliedText(nextText);
  };

  const lcrsHoverPath = useMemo(() => {
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    if (!hoveredNodeId) {
      return { nodeIds, edgeIds };
    }
    const edges = stage < 3 ? result.generalEdges : result.binaryEdges;
    const parentByChild = new Map<string, { readonly fromId: string; readonly edgeId: string }>();
    for (const edge of edges) {
      parentByChild.set(edge.toId, { fromId: edge.fromId, edgeId: edge.id });
    }
    let current: string | null = hoveredNodeId;
    while (current) {
      if (nodeIds.has(current)) {
        break;
      }
      nodeIds.add(current);
      const parent = parentByChild.get(current);
      if (!parent) {
        break;
      }
      edgeIds.add(parent.edgeId);
      current = parent.fromId;
    }
    return { nodeIds, edgeIds };
  }, [hoveredNodeId, result.binaryEdges, result.generalEdges, stage]);

  const activeLayout = stage === 3 ? result.binaryLayout : result.generalLayout;

  const nodePosMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const node of activeLayout.nodes) {
      map.set(node.id, { x: node.x, y: node.y });
    }
    return map;
  }, [activeLayout.nodes]);

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || result.nodeCount === 0) {
      setViewport({ x: 0, y: 0, scale: 1 });
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const scaleX = (rect.width - 64) / Math.max(activeLayout.width, 1);
    const scaleY = (rect.height - 64) / Math.max(activeLayout.height, 1);
    const nextScale = Math.min(1.15, Math.max(0.25, Math.min(scaleX, scaleY)));
    const nextX = (rect.width - activeLayout.width * nextScale) / 2;
    const nextY = (rect.height - activeLayout.height * nextScale) / 2;
    setViewport({ x: nextX, y: nextY, scale: nextScale });
  }, [activeLayout.height, activeLayout.width, result.nodeCount]);

  useEffect(() => {
    fitToView();
  }, [fitToView]);

  useSupernovaFitListener(fitToView);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const handleWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.1 : 0.9;
      setViewport((prev) => ({
        ...prev,
        scale: Math.min(2.5, Math.max(0.25, prev.scale * factor)),
      }));
    };
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  const zoomBy = (factor: number) => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.min(2.5, Math.max(0.25, prev.scale * factor)),
    }));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      vx: viewport.x,
      vy: viewport.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!isDragging || !origin) {
      return;
    }
    setViewport((prev) => ({
      ...prev,
      x: origin.vx + (event.clientX - origin.x),
      y: origin.vy + (event.clientY - origin.y),
    }));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  useCanvasTouchGestures({
    containerRef,
    viewport,
    setViewport,
    minScale: 0.35,
    maxScale: 2.2,
  });

  const activeStageInfo = STAGES[stage]!;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50">
      {/* 頂部輸入與 4 階段轉換控制列（可收合且預設收合，純淨預覽模式隱藏） */}
      {!cleanPreview ? (
      <div className="border-b border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700/80 dark:bg-slate-900/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsBarExpanded((prev) => !prev)}
              aria-expanded={isBarExpanded}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/60"
            >
              <span className="text-sm leading-none" aria-hidden="true">
                {isBarExpanded ? '▾' : '▸'}
              </span>
              <span>
                {isEn
                  ? 'General Tree → Binary Tree (LCRS)'
                  : '一般樹轉二元樹（LCRS）'}
              </span>
              <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                {isBarExpanded
                  ? isEn
                    ? 'Collapse'
                    : '收合'
                  : isEn
                    ? 'Expand'
                    : '展開'}
              </span>
            </button>
            {!isBarExpanded ? (
              <span className="hidden text-[11px] font-medium text-slate-500 sm:inline dark:text-slate-400">
                {isEn ? activeStageInfo.titleEn : activeStageInfo.titleZh}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {pasteNotice ? (
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                {pasteNotice}
              </span>
            ) : null}
            {onTogglePlay ? (
              <div className="liquid-glass-soft inline-flex items-center gap-1 rounded-full border border-slate-200/80 px-1.5 py-0.5 dark:border-slate-700/80">
                <PlayPauseButton
                  isPlaying={isPlaying}
                  disabled={false}
                  labelPlay={isEn ? 'Play' : '播放'}
                  labelPause={isEn ? 'Pause' : '暫停'}
                  title={isEn ? 'Spacebar' : '空白鍵 Space'}
                  onClick={onTogglePlay}
                  soundEnabled={soundEnabled}
                  soundVolume={soundVolume}
                />
                {onStepPrev ? (
                  <button
                    type="button"
                    disabled={stage <= 0}
                    onClick={onStepPrev}
                    title={isEn ? 'Previous stage' : '上一階段'}
                    className="rounded-full px-1.5 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-200/70 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700/70"
                  >
                    ◀
                  </button>
                ) : null}
                {onStepNext ? (
                  <button
                    type="button"
                    data-demo-id="lcrs-step-next-btn"
                    disabled={stage >= 3}
                    onClick={onStepNext}
                    title={isEn ? 'Next stage' : '下一階段'}
                    className="rounded-full px-1.5 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-200/70 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700/70"
                  >
                    ▶
                  </button>
                ) : null}
                {onReset ? (
                  <button
                    type="button"
                    disabled={stage === 0 && !isPlaying}
                    onClick={onReset}
                    title={isEn ? 'Reset to stage 1' : '重設回第 1 階段'}
                    className="rounded-full px-1.5 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-200/70 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700/70"
                  >
                    ↺
                  </button>
                ) : null}
                <span className="px-1 font-mono text-[10px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                  {stage + 1}/4
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {isBarExpanded ? (
        <div className="mt-2 space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {LCRS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setRawText(preset.text);
                  setAppliedText(preset.text);
                  onStopPlaying();
                  onStageChange(0);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {isEn ? preset.labelEn : preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const clip = getGeneralTreeClipboard();
                if (!clip || clip.length === 0) {
                  setPasteNotice(
                    isEn
                      ? 'Free Tree clipboard is empty — copy nodes in Free Tree first.'
                      : '自由樹剪貼簿為空，請先在「自由一般樹」按複製。',
                  );
                  return;
                }
                const { text, rootCount } = serializeGeneralTreeToLcrsText(clip);
                if (!text) return;
                setRawText(text);
                setAppliedText(text);
                onStopPlaying();
                onStageChange(0);
                setPasteNotice(
                  rootCount > 1
                    ? isEn
                      ? `Clipboard has ${rootCount} trees — imported the 1st tree.`
                      : `剪貼簿含 ${rootCount} 棵樹，已自動匯入第 1 棵樹至 LCRS。`
                    : isEn
                      ? 'Pasted from Free Tree!'
                      : '已從自由一般樹貼上並建立！',
                );
              }}
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              {isEn ? 'Paste Free Tree' : '貼上自由樹'}
            </button>
            <button
              type="button"
              disabled={result.nodeCount === 0}
              onClick={() => onApplyBinaryTokens(result.levelOrderTokens)}
              title={
                isEn
                  ? 'Apply converted binary tree to main visualizer'
                  : '將轉換後的二元樹以精簡層序套用到主樹狀圖進行走訪與搜尋'
              }
              className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isEn ? 'Apply to Main Tree' : '套用到主樹狀圖'}
            </button>
          </div>
        </div>

        {/* 輸入與步驟頁籤 */}
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex items-center gap-1.5">
            <textarea
              rows={2}
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              placeholder={
                isEn
                  ? 'A: B, C, D\nB: E, F or A(B(E,F), C, D)'
                  : 'A: B, C, D\nB: E, F 或 A(B(E,F), C, D)'
              }
              className="w-60 resize-none rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => {
                setAppliedText(rawText);
                onStopPlaying();
                onStageChange(0);
              }}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
            >
              {isEn ? 'Build Tree' : '建立一般樹'}
            </button>
          </div>

          <div className="flex flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1">
              {STAGES.map((item) => {
                const active = stage === item.stage;
                return (
                  <button
                    key={item.stage}
                    type="button"
                    onClick={() => {
                      onStopPlaying();
                      onStageChange(item.stage);
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {isEn ? item.titleEn : item.titleZh}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {isEn ? activeStageInfo.descEn : activeStageInfo.descZh}
            </p>
          </div>
        </div>
        </div>
        ) : null}
      </div>
      ) : null}

      {/* SVG 轉換畫布 */}
      <div
        ref={containerRef}
        data-interactive-canvas="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex-1 touch-none overflow-hidden select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {showZoomBar ? (
          <CanvasZoomBar
            scale={viewport.scale}
            onZoomOut={() => zoomBy(0.85)}
            onZoomIn={() => zoomBy(1.15)}
            onFitToView={fitToView}
          />
        ) : null}

        <CanvasLegendBox visible={showZoomBar}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-indigo-600" />
              {isEn ? 'Left (First Child)' : '左指標（長子）'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-amber-500" />
              {isEn ? 'Right (Next Sibling)' : '右指標（兄弟）'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
              {isEn ? 'Parent Links (Removed in Step 3)' : '一般父子線（步驟 3 移除）'}
            </span>
          </div>
        </CanvasLegendBox>

        {result.nodeCount === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            {isEn
              ? 'Enter general tree text above or select a preset.'
              : '請在上方輸入一般樹資料或點選範例。'}
          </div>
        ) : (
          <svg
            data-export-canvas="true"
            className="h-full w-full"
            role="img"
            aria-label={`一般樹轉二元樹 LCRS 視覺化，共 ${result.nodeCount} 個節點`}
          >
            <g
              data-export-content="true"
              transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.scale})`}
            >
              {/* 原始一般樹父子線（步驟 0~2；步驟 2 起非長子線淡出） */}
              {stage < 3
                ? result.generalEdges.map((edge) => {
                    const from = nodePosMap.get(edge.fromId);
                    const to = nodePosMap.get(edge.toId);
                    if (!from || !to) {
                      return null;
                    }
                    const clipped = clipLineToCircleBoundary(
                      from.x,
                      from.y,
                      to.x,
                      to.y,
                      NODE_RADIUS,
                    );
                    if (!clipped) return null;
                    const isFirstChild = edge.kind === 'first-child';
                    const isRemoved = stage === 2 && !isFirstChild;
                    const isPathEdge = lcrsHoverPath.edgeIds.has(edge.id);
                    return (
                      <line
                        key={edge.id}
                        x1={clipped.x1}
                        y1={clipped.y1}
                        x2={clipped.x2}
                        y2={clipped.y2}
                        stroke={isPathEdge ? '#f59e0b' : isFirstChild ? '#4f46e5' : '#94a3b8'}
                        strokeWidth={isPathEdge ? 4 : isFirstChild ? 3 : 2}
                        strokeDasharray={isRemoved ? '5 5' : undefined}
                        strokeOpacity={isRemoved ? 0.2 : 1}
                        style={{ transition: 'stroke-opacity var(--anim-duration, 360ms) ease' }}
                      />
                    );
                  })
                : null}

              {/* 兄弟連線（步驟 1~2 顯示） */}
              {stage === 1 || stage === 2
                ? result.siblingEdges.map((edge) => {
                    const from = nodePosMap.get(edge.fromId);
                    const to = nodePosMap.get(edge.toId);
                    if (!from || !to) {
                      return null;
                    }
                    const clipped = clipLineToCircleBoundary(
                      from.x,
                      from.y,
                      to.x,
                      to.y,
                      NODE_RADIUS,
                    );
                    if (!clipped) return null;
                    return (
                      <line
                        key={edge.id}
                        x1={clipped.x1}
                        y1={clipped.y1}
                        x2={clipped.x2}
                        y2={clipped.y2}
                        stroke="#f59e0b"
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                    );
                  })
                : null}

              {/* 步驟 3：標準二元樹邊線（左子＝長子，右子＝兄弟） */}
              {stage === 3
                ? result.binaryEdges.map((edge) => {
                    const from = nodePosMap.get(edge.fromId);
                    const to = nodePosMap.get(edge.toId);
                    if (!from || !to) {
                      return null;
                    }
                    const clipped = clipLineToCircleBoundary(
                      from.x,
                      from.y,
                      to.x,
                      to.y,
                      NODE_RADIUS,
                    );
                    if (!clipped) return null;
                    const isLeft = edge.kind === 'first-child';
                    const isPathEdge = lcrsHoverPath.edgeIds.has(edge.id);
                    return (
                      <line
                        key={edge.id}
                        x1={clipped.x1}
                        y1={clipped.y1}
                        x2={clipped.x2}
                        y2={clipped.y2}
                        stroke={isPathEdge ? '#f59e0b' : isLeft ? '#4f46e5' : '#f59e0b'}
                        strokeWidth={isPathEdge ? 4.5 : 3}
                        strokeLinecap="round"
                      />
                    );
                  })
                : null}

              {/* 節點層（純 CSS transform 平滑旋轉滑動過渡 + Hover 呼吸跳動與外擴光暈） */}
              {activeLayout.nodes.map((node) => {
                const isHovered = hoveredNodeId === node.id;
                const isOnHoverPath = lcrsHoverPath.nodeIds.has(node.id);
                const strokeColor = isOnHoverPath
                  ? '#f59e0b'
                  : node.isRoot
                    ? '#d97706'
                    : '#4f46e5';
                return (
                  <g
                    key={node.id}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => {
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev));
                      longPress.cancelPress();
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      event.stopPropagation();
                      longPress.startPress(node.id, event.clientX, event.clientY, () => {
                        setEditingNodeValue(node.value);
                        setEditInput(node.value);
                      });
                    }}
                    onPointerMove={(event) => longPress.movePress(event.clientX, event.clientY)}
                    onPointerUp={() => longPress.cancelPress()}
                    onPointerCancel={() => longPress.cancelPress()}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      setEditingNodeValue(node.value);
                      setEditInput(node.value);
                    }}
                    className="cursor-pointer"
                    style={{
                      transform: `translate(${node.x}px, ${node.y}px)`,
                      transition: 'transform var(--anim-duration, 360ms) cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {isHovered ? (
                      <circle r={NODE_RADIUS + 26} fill="transparent" />
                    ) : null}
                    <g
                      className={
                        longPress.poppedId === node.id
                          ? 'node-spring-pop'
                          : isHovered
                            ? 'node-hover-breathe'
                            : ''
                      }
                    >
                      {longPress.pressingId === node.id ? (
                        <NodeLongPressRing
                          radius={NODE_RADIUS}
                          isAppleSkin={isAppleSkin}
                          isDark={isDark}
                        />
                      ) : isHovered ? (
                        isAppleSkin ? (
                          <AppleLiquidRipple />
                        ) : uiSkin === 'swiss' ? (
                          <SwissHoverGearRing radius={NODE_RADIUS} />
                        ) : uiSkin === 'geist' ? (
                          <GeistHoverDodecagonRing radius={NODE_RADIUS} />
                        ) : (
                          <>
                            <circle
                              r={NODE_RADIUS + 3}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={3}
                              className="node-hover-halo"
                            />
                            <circle
                              r={NODE_RADIUS + 3}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={2}
                              className="node-hover-halo"
                              style={{ animationDelay: '0.55s' }}
                            />
                          </>
                        )
                      ) : null}
                      <circle
                        r={NODE_RADIUS}
                        fill={isAppleSkin ? 'transparent' : node.isRoot ? '#fef3c7' : '#ffffff'}
                        stroke={isAppleSkin ? 'none' : strokeColor}
                        strokeWidth={node.isRoot ? 3 : 2.25}
                      />
                      {isAppleSkin ? (
                        <AppleGlassNodeOrb
                          radius={NODE_RADIUS}
                          accentColor={isHovered ? '#f59e0b' : node.isRoot ? strokeColor : undefined}
                        />
                      ) : null}
                      {isHovered && longPress.pressingId !== node.id ? (
                        <NodeHoldHintPill y={NODE_RADIUS + 20} isEn={isEn} />
                      ) : null}
                      <text
                        x={0}
                        y={0}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={node.value.length > 4 ? 10 : 13}
                        fontWeight={700}
                        fill={isAppleSkin ? (isDark ? '#f8fafc' : '#0f172a') : '#0f172a'}
                        className="pointer-events-none select-none"
                      >
                        {node.value.length > 6 ? `${node.value.slice(0, 5)}…` : node.value}
                      </text>

                      {/* 低飽和 Canva 風格浮動快捷按鈕：刪除（右上）與新增子節點（右下） */}
                      {isHovered ? (
                        <>
                          <g
                            transform={`translate(${NODE_RADIUS + 6}, ${-NODE_RADIUS - 4})`}
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleQuickDeleteLcrsNode(node.value);
                            }}
                            className="cursor-pointer"
                          >
                            <g className="node-quick-btn node-quick-btn-delete">
                              <title>{isEn ? 'Delete node' : '刪除此節點'}</title>
                              <circle r={9.5} fill="#f8fafc" stroke="#e2a8b0" strokeWidth={1.6} />
                              <text
                                x={0}
                                y={0.5}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={12}
                                fontWeight={700}
                                fill="#b45363"
                              >
                                ×
                              </text>
                            </g>
                          </g>
                          <g
                            transform={`translate(${NODE_RADIUS + 6}, ${NODE_RADIUS + 6})`}
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleQuickAddLcrsChild(node.value);
                            }}
                            className="cursor-pointer"
                          >
                            <g className="node-quick-btn">
                              <title>{isEn ? 'Add child node' : '新增子節點'}</title>
                              <circle r={9.5} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.6} />
                              <text
                                x={0}
                                y={0.5}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={13}
                                fontWeight={700}
                                fill="#475569"
                              >
                                +
                              </text>
                            </g>
                          </g>
                        </>
                      ) : null}
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
        )}

        {editingNodeValue !== null ? (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute left-1/2 top-3 z-30 w-[min(92%,20rem)] -translate-x-1/2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
              <span>
                {isEn
                  ? `Rename node "${editingNodeValue}"`
                  : `修改節點「${editingNodeValue}」資料`}
              </span>
              <button
                type="button"
                onClick={() => setEditingNodeValue(null)}
                className="rounded-md px-1.5 py-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form
              className="mt-2 flex items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickRenameLcrsNode(editingNodeValue, editInput);
                setEditingNodeValue(null);
              }}
            >
              <input
                type="text"
                autoFocus
                value={editInput}
                onChange={(e) => setEditInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setEditingNodeValue(null);
                  }
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {isEn ? 'Apply' : '確定'}
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}
