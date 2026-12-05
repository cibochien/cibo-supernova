import type { PointerEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasZoomBar } from '../../../shell/CanvasZoomBar';
import { usePreferences } from '../../../shell/preferences';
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
}: LcrsViewProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [rawText, setRawText] = useState<string>(LCRS_PRESETS[0]!.text);
  const [appliedText, setAppliedText] = useState<string>(LCRS_PRESETS[0]!.text);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOriginRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const result = useMemo(() => {
    const parsed = parseGeneralTree(appliedText);
    return convertGeneralTreeToLcrs(parsed);
  }, [appliedText]);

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
    if (event.button !== 0) {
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

  const activeStageInfo = STAGES[stage]!;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50">
      {/* 頂部輸入與 4 階段轉換控制列 */}
      <div className="border-b border-slate-200 bg-white px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-slate-800">
              {isEn
                ? 'General Tree → Binary Tree (Left-Child Right-Sibling LCRS)'
                : '一般樹轉二元樹（左子右兄弟 LCRS）'}
            </span>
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
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {isEn ? preset.labelEn : preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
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
        <div className="mt-2 flex flex-wrap items-start gap-3">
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
              className="w-60 resize-none rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setAppliedText(rawText);
                onStopPlaying();
                onStageChange(0);
              }}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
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
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {isEn ? item.titleEn : item.titleZh}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-600">
              {isEn ? activeStageInfo.descEn : activeStageInfo.descZh}
            </p>
          </div>
        </div>
      </div>

      {/* SVG 轉換畫布 */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex-1 overflow-hidden select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <CanvasZoomBar
          scale={viewport.scale}
          onZoomOut={() => zoomBy(0.85)}
          onZoomIn={() => zoomBy(1.15)}
          onFitToView={fitToView}
        />

        <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex max-w-[calc(100%-16rem)] flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/90 px-3 py-1.5 text-xs text-slate-600 shadow-sm">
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
                    const isFirstChild = edge.kind === 'first-child';
                    const isRemoved = stage === 2 && !isFirstChild;
                    return (
                      <line
                        key={edge.id}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={isFirstChild ? '#4f46e5' : '#94a3b8'}
                        strokeWidth={isFirstChild ? 3 : 2}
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
                    return (
                      <line
                        key={edge.id}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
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
                    const isLeft = edge.kind === 'first-child';
                    return (
                      <line
                        key={edge.id}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={isLeft ? '#4f46e5' : '#f59e0b'}
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                    );
                  })
                : null}

              {/* 節點層（純 CSS transform 平滑旋轉滑動過渡） */}
              {activeLayout.nodes.map((node) => (
                <g
                  key={node.id}
                  style={{
                    transform: `translate(${node.x}px, ${node.y}px)`,
                    transition: 'transform var(--anim-duration, 360ms) cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <circle
                    r={NODE_RADIUS}
                    fill={node.isRoot ? '#fef3c7' : '#ffffff'}
                    stroke={node.isRoot ? '#d97706' : '#4f46e5'}
                    strokeWidth={node.isRoot ? 3 : 2.25}
                  />
                  <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={node.value.length > 4 ? 10 : 13}
                    fontWeight={700}
                    fill="#0f172a"
                  >
                    {node.value.length > 6 ? `${node.value.slice(0, 5)}…` : node.value}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
