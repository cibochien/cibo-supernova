import { PlayPauseButton } from './PlayPauseButton';
import { usePreferences } from './preferences';
import { DEFAULT_SPEED_MS, formatSpeedMultiplier, MAX_SPEED_MS, MIN_SPEED_MS } from './playbackSpeed';

export interface PlaybackBarProps {
  readonly contextLabel: string;
  readonly isPlaying: boolean;
  readonly currentIndex: number;
  readonly totalSteps: number;
  readonly canStepPrev: boolean;
  readonly canStepNext: boolean;
  readonly canReset: boolean;
  readonly isLargeTree?: boolean;
  readonly speedMs: number;
  readonly onSpeedChange: (speedMs: number) => void;
  readonly soundEnabled: boolean;
  readonly onToggleSound: () => void;
  readonly soundVolume: number;
  readonly onSoundVolumeChange: (volume: number) => void;
  readonly onTogglePlay: () => void;
  readonly onStepPrev: () => void;
  readonly onStepNext: () => void;
  readonly onReset: () => void;
  readonly onSkipToEnd: () => void;
  readonly extraAction?: {
    readonly label: string;
    readonly onClick: () => void;
  };
}

/**
 * 跨工具共用播放控制列（樹狀圖模擬器與圖論模擬器統一使用）。
 * 提供一致的播放／暫停鍵動畫、單步、重設、跳至結尾、連續音量拉條與連續速度拉條。
 */
export function PlaybackBar({
  contextLabel,
  isPlaying,
  currentIndex,
  totalSteps,
  canStepPrev,
  canStepNext,
  canReset,
  isLargeTree = false,
  speedMs,
  onSpeedChange,
  soundEnabled,
  onToggleSound,
  soundVolume,
  onSoundVolumeChange,
  onTogglePlay,
  onStepPrev,
  onStepNext,
  onReset,
  onSkipToEnd,
  extraAction,
}: PlaybackBarProps) {
  const { locale, uiSkin } = usePreferences();
  const isEn = locale === 'en';
  const isClassic = uiSkin === 'default';
  const hasSteps = totalSteps > 0;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-slate-200 bg-slate-50/90 px-2.5 py-1.5 text-xs sm:px-4">
      <span className="rounded-md border border-zinc-300/80 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
        {contextLabel}
      </span>

      <div className="flex flex-wrap items-center gap-1">
        <PlayPauseButton
          isPlaying={isPlaying}
          disabled={!hasSteps}
          labelPlay={isEn ? 'Play' : '播放'}
          labelPause={isEn ? 'Pause' : '暫停'}
          title={isEn ? 'Spacebar' : '空白鍵 Space'}
          onClick={onTogglePlay}
          soundEnabled={soundEnabled}
          soundVolume={soundVolume}
        />
        <button
          type="button"
          data-skip-ui-click="true"
          disabled={!hasSteps || !canStepPrev}
          onClick={onStepPrev}
          title={isEn ? 'Left Arrow ←' : '左方向鍵 ←'}
          className="btn-craft-linear rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
        >
          {isEn ? 'Prev' : '上一步'}
        </button>
        <button
          type="button"
          data-skip-ui-click="true"
          disabled={!hasSteps || !canStepNext}
          onClick={onStepNext}
          title={isEn ? 'Right Arrow →' : '右方向鍵 →'}
          className="btn-craft-linear rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
        >
          {isEn ? 'Next' : '下一步'}
        </button>
        <button
          type="button"
          disabled={!hasSteps || !canReset}
          onClick={onReset}
          className="btn-craft-linear rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
        >
          {isEn ? 'Reset' : '重設'}
        </button>
        <button
          type="button"
          disabled={!hasSteps || !canStepNext}
          onClick={onSkipToEnd}
          className={`btn-craft-linear rounded-lg px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
            isLargeTree
              ? 'border border-amber-600 bg-amber-600 text-white hover:bg-amber-700'
              : 'border border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
          }`}
        >
          {isLargeTree
            ? isEn
              ? 'Skip to Result'
              : '跳過動畫看結果'
            : isEn
              ? 'Skip to End'
              : '跳至結尾'}
        </button>
        {extraAction ? (
          <button
            type="button"
            onClick={extraAction.onClick}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {extraAction.label}
          </button>
        ) : null}
      </div>

      {/* 音效音量拉條與動態速度拉條（同時連動步驟間隔與 CSS 動作時長） */}
      <div className="flex flex-wrap items-center gap-1.5 text-slate-600 sm:ml-auto">
        <div
          className={`liquid-glass-soft inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition ${
            soundEnabled
              ? 'ring-1 ring-emerald-500/35 text-emerald-700 dark:text-emerald-300'
              : 'ring-1 ring-rose-400/40 text-rose-600 dark:text-rose-400'
          }`}
        >
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1 rounded-full px-1 py-0.5 text-[11px] font-bold transition hover:opacity-85"
          >
            {isClassic ? (
              <span aria-hidden="true">{soundEnabled ? '🔊' : '🔇'}</span>
            ) : soundEnabled ? (
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 6.2h2.8L9 3v10L5.3 9.8H2.5z" />
                <path d="M11.6 5.5a3.5 3.5 0 0 1 0 5" />
                <path d="M13.5 3.8a6 6 0 0 1 0 8.4" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 6.2h2.8L9 3v10L5.3 9.8H2.5z" />
                <path d="M11.5 6l3 4M14.5 6l-3 4" />
              </svg>
            )}
            <span>{soundEnabled ? (isEn ? 'Sound' : '音效') : isEn ? 'Muted' : '靜音'}</span>
          </button>
          {soundEnabled ? (
            <input
              type="range"
              aria-label={isEn ? 'Sound volume' : '音效音量'}
              min={0.1}
              max={1}
              step={0.1}
              value={soundVolume}
              onChange={(event) => onSoundVolumeChange(Number(event.target.value))}
              className="h-1.5 w-14 cursor-pointer accent-emerald-600"
              title={
                isEn
                  ? `Volume ${Math.round(soundVolume * 100)}%`
                  : `音量 ${Math.round(soundVolume * 100)}%`
              }
            />
          ) : null}
        </div>

        <div
          className="liquid-glass-soft inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5"
          title={
            isEn
              ? 'Drag or press ↑ / ↓ anytime to adjust animation speed'
              : '播放中可隨時拖曳或按 ↑ / ↓ 動態調整動畫速度與動作快慢'
          }
        >
          {isClassic ? (
            <span aria-hidden="true" className="text-[11px]">⚡</span>
          ) : (
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-500 dark:text-indigo-400" aria-hidden="true">
              <path d="M3 11.5a5.5 5.5 0 1 1 10 0" />
              <path d="M8 10.5l2.6-3.2" />
            </svg>
          )}
          <span className="hidden text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 sm:inline">
            {isEn ? 'Speed' : '速度'}
          </span>
          <input
            type="range"
            aria-label={isEn ? 'Adjust animation speed' : '動態調整動畫速度'}
            min={MIN_SPEED_MS}
            max={MAX_SPEED_MS}
            step={20}
            value={MAX_SPEED_MS + MIN_SPEED_MS - speedMs}
            onChange={(event) =>
              onSpeedChange(MAX_SPEED_MS + MIN_SPEED_MS - Number(event.target.value))
            }
            className="h-1.5 w-20 cursor-pointer accent-indigo-600 sm:w-24"
          />
          <button
            type="button"
            onClick={() => onSpeedChange(DEFAULT_SPEED_MS)}
            title={isEn ? 'Click to reset speed to 1x' : '點擊重設速度為 1x'}
            className={`min-w-[38px] rounded-full px-1 text-right font-mono text-[11px] font-bold tabular-nums transition ${
              speedMs === DEFAULT_SPEED_MS
                ? 'text-indigo-700 dark:text-indigo-300'
                : 'bg-indigo-100/80 text-indigo-700 hover:bg-indigo-200/80 dark:bg-indigo-900/50 dark:text-indigo-200 dark:hover:bg-indigo-800/70'
            }`}
          >
            {formatSpeedMultiplier(speedMs)}
          </button>
        </div>

        <span className="min-w-[46px] text-right font-mono text-xs font-semibold tabular-nums text-slate-500">
          {currentIndex >= 0 ? `${currentIndex + 1}/${totalSteps}` : `0/${totalSteps}`}
        </span>
      </div>
    </div>
  );
}
