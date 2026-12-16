import { usePreferences } from './preferences';

interface CanvasZoomBarProps {
  readonly scale: number;
  readonly onZoomOut: () => void;
  readonly onZoomIn: () => void;
  readonly onFitToView: () => void;
}

/**
 * 跨工具共用畫布右上角縮放與置中適應控制膠囊（支援中英雙語與深色模式）。
 */
export function CanvasZoomBar({
  scale,
  onZoomOut,
  onZoomIn,
  onFitToView,
}: CanvasZoomBarProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';

  return (
    <div
      data-sound-layer="tab"
      className="liquid-glass absolute right-2 top-2 z-10 flex items-center gap-0.5 rounded-full p-0.5 sm:right-4 sm:top-4 sm:gap-1 sm:p-1"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={onZoomOut}
        aria-label={isEn ? 'Zoom out' : '縮小'}
        title={isEn ? 'Zoom out' : '縮小'}
        className="liquid-glass-btn rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
      >
        −
      </button>
      <span className="min-w-[44px] text-center font-mono text-xs font-medium text-zinc-600 dark:text-zinc-300">
        {Math.round(scale * 100)}%
      </span>
      <button
        type="button"
        onClick={onZoomIn}
        aria-label={isEn ? 'Zoom in' : '放大'}
        title={isEn ? 'Zoom in' : '放大'}
        className="liquid-glass-btn rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/10"
      >
        +
      </button>
      <div className="mx-0.5 h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" />
      <button
        type="button"
        data-demo-id="canvas-fit-view-btn"
        onClick={onFitToView}
        className="liquid-glass-btn rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-900 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
      >
        {isEn ? 'Fit View' : '置中適應'}
      </button>
    </div>
  );
}
