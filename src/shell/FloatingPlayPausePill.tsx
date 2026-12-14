import { PlayPauseButton } from './PlayPauseButton';
import { usePreferences } from './preferences';

interface FloatingPlayPausePillProps {
  readonly visible: boolean;
  readonly isPlaying: boolean;
  readonly currentIndex: number;
  readonly totalSteps: number;
  readonly soundEnabled: boolean;
  readonly soundVolume: number;
  readonly onTogglePlay: () => void;
  readonly onReturnToPlaybackTab?: () => void;
}

/**
 * 離開走訪／播放頁籤但動畫仍在播放時，於畫布顯示的 macOS 27 風格液態玻璃懸浮播放／暫停膠囊。
 */
export function FloatingPlayPausePill({
  visible,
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

  if (!visible) return null;

  return (
    <div
      onPointerDown={(event) => event.stopPropagation()}
      className="liquid-glass animate-modal-spring absolute bottom-4 right-4 z-20 flex items-center gap-2 rounded-full px-2.5 py-1.5"
    >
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
      {onReturnToPlaybackTab ? (
        <button
          type="button"
          onClick={onReturnToPlaybackTab}
          className="liquid-glass-btn rounded-full px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-500/10 dark:text-indigo-300"
        >
          {isEn ? 'Controls' : '回走訪'}
        </button>
      ) : null}
    </div>
  );
}
