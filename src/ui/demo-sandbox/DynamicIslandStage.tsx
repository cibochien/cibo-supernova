import { useId } from 'react';
import type { DemoStep } from './demoScripts';

interface DynamicIslandStageProps {
  readonly step: DemoStep;
  readonly isEn: boolean;
  readonly interactiveHover: boolean;
  readonly onInteractiveHoverChange: (hovered: boolean) => void;
  readonly manualCommitted: boolean;
  readonly onManualCommit: () => void;
}

/**
 * 隔離沙盒專用：靈動島（Dynamic Island）液態分離＋虛化模擬新增節點舞台。
 * 使用 SVG Gooey 濾鏡（feGaussianBlur + feColorMatrix）呈現拉絲分離，完全不碰主畫布程式碼。
 */
export function DynamicIslandStage({
  step,
  isEn,
  interactiveHover,
  onInteractiveHoverChange,
  manualCommitted,
  onManualCommit,
}: DynamicIslandStageProps) {
  const gooId = useId();
  const effectivePhase = manualCommitted
    ? 'commit'
    : interactiveHover
      ? 'ghost'
      : step.phase;

  const isStretching = effectivePhase === 'stretch';
  const isGhost = effectivePhase === 'ghost';
  const isCommitted = effectivePhase === 'commit';
  const showBubble = effectivePhase !== 'idle';

  // 目標右子節點座標（模擬真實排版預估座標）
  const parentX = 160;
  const parentY = 44;
  const childX = 224;
  const childY = 104;

  // 液滴位置：stretch 階段在中途拉絲，ghost/commit 到達目標座標
  const dropX = isStretching ? 190 : isGhost || isCommitted ? childX : parentX + 20;
  const dropY = isStretching ? 70 : isGhost || isCommitted ? childY : parentY + 14;

  return (
    <svg
      viewBox="0 0 320 148"
      className="h-40 w-full select-none rounded-xl bg-white/90 dark:bg-zinc-950/80"
      aria-label={isEn ? 'Dynamic Island Node Add Sandbox' : '靈動島液態分離新增節點沙盒'}
    >
      <defs>
        <filter id={gooId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>

      {/* 既有左子邊與左子節點 */}
      <line x1={parentX} y1={parentY} x2={98} y2={104} stroke="#cbd5e1" strokeWidth="2.2" />
      <circle cx={98} cy={104} r="15" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
      <text x={98} y={108} textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
        24
      </text>

      {/* 虛化模擬預覽邊（ghost 階段出現，commit 轉實線） */}
      {isGhost || isCommitted ? (
        <line
          x1={parentX}
          y1={parentY}
          x2={childX}
          y2={childY}
          stroke={isCommitted ? '#4f46e5' : '#818cf8'}
          strokeWidth={isCommitted ? 2.5 : 2}
          strokeDasharray={isCommitted ? undefined : '5 4'}
          strokeOpacity={isCommitted ? 1 : 0.72}
          style={{ transition: 'all 280ms ease-out' }}
        />
      ) : null}

      {/* 靈動島液態融合層（拉絲分離效果：只在 hover / stretch 啟用 gooey 橋接） */}
      <g filter={isStretching ? `url(#${gooId})` : undefined}>
        <circle cx={parentX} cy={parentY} r="17" fill="#4f46e5" fillOpacity={isStretching ? 0.92 : 0} />
        {isStretching ? (
          <circle
            cx={dropX}
            cy={dropY}
            r="12"
            fill="#6366f1"
            fillOpacity={0.85}
            style={{ transition: 'all 340ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        ) : null}
      </g>

      {/* 父節點本體 */}
      <circle
        cx={parentX}
        cy={parentY}
        r="17"
        fill="#eef2ff"
        stroke="#4f46e5"
        strokeWidth="2.4"
      />
      <text x={parentX} y={parentY + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#312e81">
        50
      </text>

      {/* 虛化模擬子節點（ghost）或實體化新節點（commit） */}
      {isGhost || isCommitted ? (
        <g
          style={{
            opacity: isCommitted ? 1 : 0.62,
            transform: isCommitted ? 'scale(1)' : 'scale(0.96)',
            transformOrigin: `${childX}px ${childY}px`,
            transition: 'all 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle
            cx={childX}
            cy={childY}
            r="16"
            fill={isCommitted ? '#d1fae5' : '#eef2ff'}
            stroke={isCommitted ? '#10b981' : '#6366f1'}
            strokeWidth={isCommitted ? 2.5 : 2}
            strokeDasharray={isCommitted ? undefined : '4 3'}
          />
          <text
            x={childX}
            y={childY + 4}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill={isCommitted ? '#065f46' : '#4338ca'}
          >
            {isCommitted ? '72' : isEn ? 'New' : '預覽'}
          </text>
        </g>
      ) : null}

      {/* 可親自懸停試手感的穩定「+」熱區（外層固定座標，杜絕 hover leave 死亡迴圈） */}
      {showBubble && !isCommitted ? (
        <g
          transform={`translate(${parentX + 22}, ${parentY + 15})`}
          className="cursor-pointer"
          onPointerEnter={() => onInteractiveHoverChange(true)}
          onPointerLeave={() => onInteractiveHoverChange(false)}
          onClick={onManualCommit}
        >
          <circle r="13" fill="transparent" />
          <circle
            r="8.5"
            fill={isStretching || isGhost ? '#4f46e5' : '#ffffff'}
            stroke="#4f46e5"
            strokeWidth="1.8"
          />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill={isStretching || isGhost ? '#ffffff' : '#4f46e5'}
          >
            +
          </text>
        </g>
      ) : null}

      {/* 虛擬滑鼠游標（手動試玩懸停時自動隱藏，不干擾真實滑鼠） */}
      {!interactiveHover ? (
        <g
          style={{
            transform: `translate(${step.cursorX}px, ${step.cursorY}px)`,
            transition: 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="pointer-events-none"
        >
          <circle
            r={step.clicking ? 14 : 10}
            fill="#6366f1"
            fillOpacity={step.clicking ? 0.34 : 0.18}
            style={{ transition: 'all 220ms ease-out' }}
          />
          <path
            d="M0 0 L0 14 L4 10.5 L7.5 16 L9.8 14.8 L6.2 9.4 L11 9.4 Z"
            fill="#4f46e5"
            stroke="#ffffff"
            strokeWidth="1.2"
          />
        </g>
      ) : null}
    </svg>
  );
}
