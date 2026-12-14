import type { PointerEvent as ReactPointerEvent } from 'react';
import { useRef, useState } from 'react';
import { PlayPauseButton } from './PlayPauseButton';
import { usePreferences } from './preferences';

interface FloatingPlayPausePillProps {
  readonly visible: boolean;
  readonly cleanPreview?: boolean;
  readonly isPlaying: boolean;
  readonly currentIndex: number;
  readonly totalSteps: number;
  readonly soundEnabled: boolean;
  readonly soundVolume: number;
  readonly onTogglePlay: () => void;
  readonly onReturnToPlaybackTab?: () => void;
}

const DRAG_THRESHOLD_PX = 5;

/**
 * 畫布懸浮播放／暫停膠囊（支援自由拖曳、暫停保留與純淨預覽縮點動畫過渡）。
 */
export function FloatingPlayPausePill({
  visible,
  cleanPreview = false,
  isPlaying,
  currentIndex,
  totalSteps,
  soundEnabled,
  soundVolume,
  onTogglePlay,
  onReturnToPlaybackTab,
}: FloatingPlayPausePillProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [offset, setOffset] = useState<{ readonly x: number; readonly y: number }>({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  if (!visible) return null;

  const isCollapsedDot = cleanPreview && !hovered && !dragging;

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('button')) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    state.moved = true;
    setDragging(true);
    setOffset({
      x: Math.max(-720, Math.min(24, state.originX + dx)),
      y: Math.max(-520, Math.min(24, state.originY + dy)),
    });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${isCollapsedDot ? 0.88 : 1})`,
        transition: dragging
          ? 'none'
          : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease, padding 260ms ease',
      }}
      className={`liquid-glass animate-modal-spring absolute bottom-4 right-4 z-20 flex select-none items-center rounded-full ${
        dragging ? 'cursor-grabbing shadow-xl' : 'cursor-grab'
      } ${
        isCollapsedDot
          ? 'h-8 w-8 justify-center p-0 opacity-40 hover:opacity-100'
          : 'gap-2 px-2.5 py-1.5 opacity-100'
      }`}
      title={isEn ? 'Drag to move playback capsule' : '可拖曳移動懸浮播放膠囊'}
    >
      {isCollapsedDot ? (
        <span
          aria-label={isEn ? 'Playback active (hover to expand)' : '播放控制（滑鼠靠近展開）'}
          className={`h-2.5 w-2.5 rounded-full transition-colors ${
            isPlaying ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
          }`}
        />
      ) : (
        <>
          <span
            aria-hidden="true"
            className="select-none font-mono text-[10px] leading-none text-zinc-400 dark:text-zinc-500"
          >
            ⋮⋮
          </span>
          <PlayPauseButton
            isPlaying={isPlaying}
            disabled={totalSteps === 0}
            labelPlay={isEn ? 'Play' : '播放'}
            labelPause={isEn ? 'Pause' : '暫停'}
            title={isEn ? 'Spacebar' : '空白鍵 Space'}
            onClick={onTogglePlay}
            soundEnabled={soundEnabled}
            soundVolume={soundVolume}
          />
          <span className="font-mono text-[11px] font-bold tabular-nums text-zinc-700 dark:text-zinc-200">
            {currentIndex >= 0 ? `${currentIndex + 1}/${totalSteps}` : `0/${totalSteps}`}
          </span>
          {onReturnToPlaybackTab && !cleanPreview ? (
            <button
              type="button"
              onClick={onReturnToPlaybackTab}
              className="liquid-glass-btn rounded-full px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-500/10 dark:text-indigo-300"
            >
              {isEn ? 'Controls' : '回走訪'}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
