import { useEffect, useState } from 'react';
import type { GlossaryToolId } from './glossaryData';

interface DemoFrame {
  readonly cursorX: number;
  readonly cursorY: number;
  readonly captionZh: string;
  readonly captionEn: string;
  readonly highlightNode?: number;
  readonly showNewNode?: boolean;
  readonly showPulseEdge?: boolean;
}

const DEMO_SCRIPTS: Readonly<Record<GlossaryToolId, readonly DemoFrame[]>> = {
  'tree-visualizer': [
    { cursorX: 160, cursorY: 36, captionZh: '1. 懸停節點顯示 + 快速新增鈕', captionEn: '1. Hover node to reveal + quick add', highlightNode: 0 },
    { cursorX: 194, cursorY: 60, captionZh: '2. 點擊 + 長出新右子節點', captionEn: '2. Click + to sprout a new child', highlightNode: 0, showNewNode: true },
    { cursorX: 112, cursorY: 96, captionZh: '3. 啟動前序走訪高亮路徑', captionEn: '3. Run traversal to highlight path', highlightNode: 1, showNewNode: true, showPulseEdge: true },
  ],
  'free-tree': [
    { cursorX: 100, cursorY: 42, captionZh: '1. 自由建立不限分枝數的多叉樹', captionEn: '1. Build unrestricted multi-branch trees', highlightNode: 0 },
    { cursorX: 210, cursorY: 96, captionZh: '2. 拉線連接父節點（自動防成環）', captionEn: '2. Drag-link parent with cycle guard', highlightNode: 2, showNewNode: true, showPulseEdge: true },
    { cursorX: 160, cursorY: 74, captionZh: '3. 支援一鍵整理排版與複製貼上', captionEn: '3. Auto-tidy layout & cross-tool copy', highlightNode: 1, showNewNode: true },
  ],
  'graph-visualizer': [
    { cursorX: 76, cursorY: 82, captionZh: '1. 拖曳節點或輸入課本記法生圖', captionEn: '1. Drag nodes or type textbook notation', highlightNode: 0 },
    { cursorX: 160, cursorY: 38, captionZh: '2. Dijkstra 挑選最短距離鄰邊', captionEn: '2. Dijkstra relaxes shortest frontier', highlightNode: 1, showPulseEdge: true },
    { cursorX: 244, cursorY: 82, captionZh: '3. 流光脈衝標記最優最短路徑', captionEn: '3. Pulse edge traces optimal path', highlightNode: 2, showNewNode: true, showPulseEdge: true },
  ],
  'app-simulator': [
    { cursorX: 160, cursorY: 36, captionZh: '1. 輸入文字即時建構 Huffman / Trie', captionEn: '1. Type text to build Huffman / Trie live', highlightNode: 0 },
    { cursorX: 112, cursorY: 94, captionZh: '2. 計算省空間比例與前綴命中', captionEn: '2. Compute compression & prefix hits', highlightNode: 1, showNewNode: true, showPulseEdge: true },
    { cursorX: 212, cursorY: 94, captionZh: '3. 一鍵送往二元樹／自由樹自動渲染', captionEn: '3. One-click send to Tree / Free Tree', highlightNode: 2, showNewNode: true },
  ],
};

/**
 * 純 SVG + CSS 驅動的「虛擬游標自動操作模擬舞台」（零影片、O(1) GPU 動畫、< 4 KB）。
 */
export function AutoDemoStage({
  toolId,
  isEn,
}: {
  readonly toolId: GlossaryToolId;
  readonly isEn: boolean;
}) {
  const frames = DEMO_SCRIPTS[toolId];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % frames.length);
    }, 1700);
    return () => window.clearInterval(timer);
  }, [frames.length]);

  const frame = frames[idx % frames.length] ?? frames[0];
  if (!frame) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-indigo-200/80 bg-gradient-to-br from-slate-50 to-indigo-50/50 p-3 dark:border-indigo-500/30 dark:from-zinc-900 dark:to-indigo-950/30">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
        <span>{isEn ? 'Auto Interactive Demo' : '自動操作模擬'}</span>
        <span className="font-mono opacity-80">
          {(idx % frames.length) + 1} / {frames.length}
        </span>
      </div>
      <svg viewBox="0 0 320 132" className="h-32 w-full rounded-lg bg-white/85 dark:bg-zinc-950/75" aria-hidden="true">
        {/* 邊線 */}
        <line
          x1="160"
          y1="36"
          x2="110"
          y2="94"
          stroke={frame.showPulseEdge ? '#f59e0b' : '#cbd5e1'}
          strokeWidth={frame.showPulseEdge ? 3 : 2}
        />
        {frame.showNewNode ? (
          <line
            x1="160"
            y1="36"
            x2="212"
            y2="94"
            stroke={frame.showPulseEdge ? '#10b981' : '#6366f1'}
            strokeWidth={2.5}
          />
        ) : null}

        {/* 節點 0 */}
        <circle
          cx="160"
          cy="36"
          r="16"
          fill={frame.highlightNode === 0 ? '#eef2ff' : '#ffffff'}
          stroke={frame.highlightNode === 0 ? '#4f46e5' : '#94a3b8'}
          strokeWidth={frame.highlightNode === 0 ? 2.8 : 2}
        />
        <text x="160" y="40" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">A</text>

        {/* 節點 1 */}
        <circle
          cx="110"
          cy="94"
          r="15"
          fill={frame.highlightNode === 1 ? '#fef3c7' : '#ffffff'}
          stroke={frame.highlightNode === 1 ? '#f59e0b' : '#94a3b8'}
          strokeWidth={frame.highlightNode === 1 ? 2.8 : 2}
        />
        <text x="110" y="98" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">B</text>

        {/* 動態長出的節點 2 */}
        <g
          style={{
            opacity: frame.showNewNode ? 1 : 0.2,
            transform: frame.showNewNode ? 'scale(1)' : 'scale(0.6)',
            transformOrigin: '212px 94px',
            transition: 'all 360ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle
            cx="212"
            cy="94"
            r="15"
            fill={frame.highlightNode === 2 ? '#d1fae5' : '#eef2ff'}
            stroke={frame.highlightNode === 2 ? '#10b981' : '#6366f1'}
            strokeWidth="2.4"
            strokeDasharray={frame.showNewNode ? undefined : '4 3'}
          />
          <text x="212" y="98" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">C</text>
        </g>

        {/* 發光虛擬游標 */}
        <g
          style={{
            transform: `translate(${frame.cursorX}px, ${frame.cursorY}px)`,
            transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle r="11" fill="#6366f1" fillOpacity="0.22" />
          <path
            d="M0 0 L0 14 L4 10.5 L7.5 16 L9.8 14.8 L6.2 9.4 L11 9.4 Z"
            fill="#4f46e5"
            stroke="#ffffff"
            strokeWidth="1.2"
          />
        </g>
      </svg>
      <p className="mt-2 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
        {isEn ? frame.captionEn : frame.captionZh}
      </p>
    </div>
  );
}
