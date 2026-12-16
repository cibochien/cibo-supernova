import { useEffect, useState } from 'react';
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
  readonly returnLabel?: string;
}

const RETRACT_DURATION_MS = 190;

/**
 * 離開播放頁籤時顯示的定點懸浮播放／暫停膠囊：
 * - 切回播放頁籤時以水滴動畫朝上方播放列縮回
 * - 純淨預覽模式縮為低透明小圓點，滑鼠靠近平滑展開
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
  returnLabel,
}: FloatingPlayPausePillProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [hovered, setHovered] = useState(false);
  const [prevVisible, setPrevVisible] = useState(visible);
  const [retracting, setRetracting] = useState(false);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    setRetracting(!visible);
  }

  useEffect(() => {
    if (!retracting) return undefined;
    const timer = window.setTimeout(() => setRetracting(false), RETRACT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [retracting]);

  if (!visible && !retracting) return null;

  const isRetracting = !visible && retracting;
  const isCollapsedDot = !isRetracting && cleanPreview && !hovered;

  return (
    <div
      data-demo-id="floating-play-pill"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={`liquid-glass absolute bottom-4 right-4 z-20 flex select-none items-center rounded-full ${
        isRetracting
          ? 'cbs-pill-droplet-retract'
          : 'animate-modal-spring transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
      } ${
        isCollapsedDot
          ? 'h-8 w-8 justify-center p-0 opacity-40 hover:opacity-100'
          : 'gap-2 px-2.5 py-1.5 opacity-100'
      }`}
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
              {returnLabel ?? (isEn ? 'Controls' : '回走訪')}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
