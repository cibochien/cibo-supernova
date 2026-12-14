import { useState } from 'react';
import { useLongPressEdit } from './useLongPressEdit';
import { usePreferences } from './preferences';
import { playSoftSnap, playUiClick } from './sound';

interface NodeLabModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onBackToSettings?: () => void;
}

interface DemoNode {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly parentId: string | null;
}

const VIEW_W = 520;
const VIEW_H = 290;
const NODE_RADIUS = 25;

const INITIAL_NODES: readonly DemoNode[] = [
  { id: 'n1', label: '50', x: 260, y: 60, parentId: null },
  { id: 'n2', label: '25', x: 145, y: 144, parentId: 'n1' },
  { id: 'n3', label: '75', x: 375, y: 144, parentId: 'n1' },
  { id: 'n4', label: '12', x: 88, y: 228, parentId: 'n2' },
  { id: 'n5', label: '38', x: 202, y: 228, parentId: 'n2' },
  { id: 'n6', label: '64', x: 318, y: 228, parentId: 'n3' },
  { id: 'n7', label: '90', x: 432, y: 228, parentId: 'n3' },
];

export function NodeLabModal({ open, onClose, onBackToSettings }: NodeLabModalProps) {
  const { locale, theme } = usePreferences();
  const isEn = locale === 'en';
  const isDark = theme === 'dark';

  const [glassMode, setGlassMode] = useState<boolean>(true);
  const [greenRing, setGreenRing] = useState<boolean>(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>('n1');
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);
  const longPress = useLongPressEdit();

  if (!open) return null;

  const nodeMap = new Map(INITIAL_NODES.map((n) => [n.id, n]));
  const ringStroke = greenRing ? (isDark ? '#4ade80' : '#16a34a') : '#6366f1';
  const ringTrack = greenRing
    ? isDark
      ? 'rgba(74, 222, 128, 0.24)'
      : 'rgba(22, 163, 74, 0.2)'
    : 'rgba(99, 102, 241, 0.2)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Node Animation & Liquid Glass Lab' : '節點動畫與液態玻璃測試室'}
      onClick={onClose}
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-3 backdrop-blur-xs sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring liquid-glass flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200/80 shadow-2xl dark:border-zinc-700/80"
      >
        <div className="flex items-center justify-between border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800/80">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              Apple Theme Preview · Real Backdrop Refraction
            </p>
            <h2 className="mt-0.5 text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {isEn
                ? 'Apple Liquid Glass Nodes & Bright Green Ring'
                : '節點動畫測試：Apple 真實折射液態玻璃 × 亮綠讀秒圈'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onBackToSettings ? (
              <button
                type="button"
                onClick={onBackToSettings}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {isEn ? '← Settings' : '← 返回設定'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {isEn ? 'Close' : '關閉'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/60 bg-white/50 px-5 py-2.5 text-xs dark:border-zinc-800/70 dark:bg-zinc-900/40">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setGlassMode((v) => !v);
              }}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                glassMode
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-300 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {glassMode
                ? isEn
                  ? 'Apple Liquid Glass'
                  : 'Apple 液態玻璃（限定蘋果主題）'
                : isEn
                  ? 'Classic Solid'
                  : '現行實心節點（對照）'}
            </button>
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setGreenRing((v) => !v);
              }}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                greenRing
                  ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/60 dark:text-emerald-300'
                  : 'border-indigo-400/60 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {greenRing
                ? isEn
                  ? 'Ring: Bright Green'
                  : '長按讀秒圈：醒目亮綠'
                : isEn
                  ? 'Ring: Indigo'
                  : '長按讀秒圈：現行靛藍'}
            </button>
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Hover for halo bounce · Hold 2s for ring' : '移入看外框跳動・長按 2 秒測讀秒圈'}
          </span>
        </div>

        <div className="p-4">
          {/* 背景具備細格點與柔和色塊，讓 Apple Liquid Glass 的真實背景折射一覽無遺 */}
          <div
            className="relative mx-auto aspect-[520/290] w-full overflow-hidden rounded-2xl border border-zinc-200/80 shadow-inner dark:border-zinc-700/80"
            style={{
              backgroundColor: isDark ? '#0b1120' : '#f4f6fa',
              backgroundImage: isDark
                ? 'radial-gradient(circle at 26% 24%, rgba(56,189,248,0.28), transparent 42%), radial-gradient(circle at 76% 68%, rgba(168,85,247,0.24), transparent 44%), radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)'
                : 'radial-gradient(circle at 24% 26%, rgba(59,130,246,0.20), transparent 44%), radial-gradient(circle at 76% 68%, rgba(244,114,182,0.16), transparent 46%), radial-gradient(rgba(100,116,139,0.24) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 100% 100%, 18px 18px',
            }}
          >
            {/* 底層 SVG：樹枝連線 + 外框光暈跳動 (.node-hover-halo) + 長按讀秒圈 (.node-longpress-ring) */}
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="pointer-events-none absolute inset-0 h-full w-full select-none"
            >
              <defs>
                <filter id="lab-green-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor={ringStroke} floodOpacity="0.85" />
                </filter>
              </defs>

              {INITIAL_NODES.map((node) => {
                if (!node.parentId) return null;
                const parent = nodeMap.get(node.parentId);
                if (!parent) return null;
                return (
                  <line
                    key={`edge-${node.id}`}
                    x1={parent.x}
                    y1={parent.y}
                    x2={node.x}
                    y2={node.y}
                    stroke={isDark ? 'rgba(203, 213, 225, 0.42)' : 'rgba(71, 85, 105, 0.36)'}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                );
              })}

              {INITIAL_NODES.map((node) => {
                const isHovered = hoveredId === node.id;
                const isActive = activeId === node.id;
                const isPressing = longPress.pressingId === node.id;
                const haloColor = isActive
                  ? isDark
                    ? 'rgba(125, 211, 252, 0.32)'
                    : 'rgba(59, 130, 246, 0.28)'
                  : isDark
                    ? 'rgba(226, 232, 240, 0.22)'
                    : 'rgba(71, 85, 105, 0.22)';

                return (
                  <g key={`ring-${node.id}`} transform={`translate(${node.x}, ${node.y})`}>
                    {isHovered ? (
                      <circle
                        r={NODE_RADIUS + 4}
                        fill="none"
                        stroke={haloColor}
                        strokeWidth={1.6}
                        className="node-hover-halo"
                      />
                    ) : null}
                    {isPressing ? (
                      <>
                        <circle r={NODE_RADIUS + 7} fill="none" stroke={ringTrack} strokeWidth={4.5} />
                        <circle
                          r={NODE_RADIUS + 7}
                          fill="none"
                          stroke={ringStroke}
                          strokeWidth={4.5}
                          strokeLinecap="round"
                          transform="rotate(-90)"
                          filter={greenRing ? 'url(#lab-green-glow)' : undefined}
                          className="node-longpress-ring"
                        />
                      </>
                    ) : null}
                  </g>
                );
              })}
            </svg>

            {/* 上層 HTML 真實毛玻璃節點（backdrop-filter 折射底層連線與格點，還原 Apple Liquid Glass） */}
            {INITIAL_NODES.map((node) => {
              const isHovered = hoveredId === node.id;
              const isActive = activeId === node.id;
              const isPopped = longPress.poppedId === node.id;
              const leftPct = (node.x / VIEW_W) * 100;
              const topPct = (node.y / VIEW_H) * 100;

              const activeRingStyle =
                glassMode && isActive
                  ? {
                      borderColor: isDark ? 'rgba(125, 211, 252, 0.78)' : 'rgba(59, 130, 246, 0.68)',
                    }
                  : undefined;

              return (
                <div
                  key={node.id}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  {isHovered ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="node-liquid-ripple border-[1.5px] border-sky-400/55 dark:border-sky-300/45"
                      />
                      <span
                        aria-hidden="true"
                        className="node-liquid-ripple node-liquid-ripple-delay border border-cyan-500/40 dark:border-white/35"
                      />
                    </>
                  ) : null}
                  <button
                    type="button"
                    onPointerEnter={() => setHoveredId(node.id)}
                    onPointerLeave={() => {
                      setHoveredId((cur) => (cur === node.id ? null : cur));
                      longPress.cancelPress();
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setActiveId(node.id);
                      longPress.startPress(node.id, e.clientX, e.clientY, () => {
                        playSoftSnap(0.85);
                        setLastTriggered(node.label);
                      });
                    }}
                    onPointerMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty('--lg-x', `${e.clientX - rect.left}px`);
                      e.currentTarget.style.setProperty('--lg-y', `${e.clientY - rect.top}px`);
                      longPress.movePress(e.clientX, e.clientY);
                    }}
                    onPointerUp={() => longPress.cancelPress()}
                    onPointerCancel={() => longPress.cancelPress()}
                    style={activeRingStyle}
                    className={`relative flex h-12 w-12 select-none items-center justify-center rounded-full text-sm font-bold transition-transform duration-150 touch-none ${
                      isPopped ? 'node-spring-pop' : isHovered ? 'node-hover-breathe' : ''
                    } ${
                      glassMode
                        ? isDark
                          ? 'apple-glass-node text-white'
                          : 'apple-glass-node text-zinc-900'
                        : isActive
                          ? 'border-2 border-indigo-700 bg-indigo-600 text-white shadow-sm'
                          : 'border-2 border-slate-400 bg-white text-slate-900 dark:border-slate-500 dark:bg-slate-800 dark:text-white'
                    }`}
                  >
                    <span className="relative z-10">{node.label}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-zinc-200/70 bg-white/70 px-3.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
            <span className="text-zinc-600 dark:text-zinc-300">
              {lastTriggered
                ? isEn
                  ? `Long-press triggered on node ${lastTriggered}!`
                  : `已觸發節點 ${lastTriggered} 長按回彈動畫！`
                : isEn
                  ? 'Real backdrop-filter glass + original halo bounce. Reserved for Apple theme only.'
                  : '真實背景折射液態玻璃＋還原原本外框跳動；後續僅套用於 Apple 主題。'}
            </span>
            <span className="font-mono text-[10px] text-zinc-400">Apple Glass</span>
          </div>
        </div>
      </div>
    </div>
  );
}
