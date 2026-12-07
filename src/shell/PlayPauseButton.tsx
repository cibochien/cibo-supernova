import { useState } from 'react';
import { playSoftSnap } from './sound';

interface PlayPauseButtonProps {
  readonly isPlaying: boolean;
  readonly disabled?: boolean;
  readonly labelPlay: string;
  readonly labelPause: string;
  readonly title?: string;
  readonly onClick: () => void;
  readonly soundEnabled?: boolean;
  readonly soundVolume?: number;
  readonly compact?: boolean;
}

/**
 * 精美去 AI 感 Play ↔ Pause 幾何形變切換鍵：
 * - 純幾何圓角三角形與雙豎條以物理彈簧（--ease-spring）交叉旋轉形變
 * - 點擊時釋放一層低調微光環 + Soft Snap 觸覺音效（純 GPU transform/opacity，嚴格 O(1)）
 */
export function PlayPauseButton({
  isPlaying,
  disabled = false,
  labelPlay,
  labelPause,
  title,
  onClick,
  soundEnabled = true,
  soundVolume = 0.75,
  compact = false,
}: PlayPauseButtonProps) {
  const [pulseSeq, setPulseSeq] = useState<number>(0);

  const handleClick = () => {
    if (disabled) return;
    if (soundEnabled) {
      playSoftSnap(soundVolume);
    }
    setPulseSeq((s) => s + 1);
    onClick();
  };

  return (
    <button
      type="button"
      data-skip-ui-click="true"
      disabled={disabled}
      onClick={handleClick}
      title={title}
      aria-pressed={isPlaying}
      className={`btn-craft-linear relative inline-flex items-center overflow-visible border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        compact ? 'gap-1.5 rounded-full px-2.5 py-0.5 text-[11px]' : 'gap-2 rounded-lg px-3 py-1 text-xs'
      } border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white`}
    >
      {/* 圓形幾何形變徽章 + 點擊擴散微光環 */}
      <span className="relative flex h-4 w-4 items-center justify-center">
        {pulseSeq > 0 ? (
          <span
            key={pulseSeq}
            aria-hidden="true"
            className={`play-ring-pulse pointer-events-none absolute inset-0 rounded-full border ${
              isPlaying ? 'border-amber-400' : 'border-emerald-400'
            }`}
          />
        ) : null}

        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
          className="relative z-10"
        >
          {/* Play 圓角三角形層 */}
          <g
            className="play-glyph-layer"
            style={{
              opacity: isPlaying ? 0 : 1,
              transform: isPlaying
                ? 'scale(0.45) rotate(-35deg)'
                : 'scale(1) rotate(0deg)',
            }}
          >
            <path
              d="M4.1 2.75C4.1 2.18 4.72 1.83 5.21 2.13L11.05 5.63C11.52 5.91 11.52 6.59 11.05 6.87L5.21 10.37C4.72 10.67 4.1 10.32 4.1 9.75V2.75Z"
              fill="currentColor"
              className="text-emerald-400 dark:text-emerald-600"
            />
          </g>

          {/* Pause 圓角雙豎條層 */}
          <g
            className="play-glyph-layer"
            style={{
              opacity: isPlaying ? 1 : 0,
              transform: isPlaying
                ? 'scale(1) rotate(0deg)'
                : 'scale(0.45) rotate(35deg)',
            }}
          >
            <rect
              x="3.2"
              y="2.4"
              width="2.6"
              height="9.2"
              rx="1.1"
              fill="currentColor"
              className="text-amber-400 dark:text-amber-600"
            />
            <rect
              x="8.2"
              y="2.4"
              width="2.6"
              height="9.2"
              rx="1.1"
              fill="currentColor"
              className="text-amber-400 dark:text-amber-600"
            />
          </g>
        </svg>
      </span>

      {/* 平滑切換文字 */}
      <span className="min-w-[2.2rem] text-left tracking-wide">
        {isPlaying ? labelPause : labelPlay}
      </span>
    </button>
  );
}
