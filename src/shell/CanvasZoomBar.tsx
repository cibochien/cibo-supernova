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
      className="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={onZoomOut}
        aria-label={isEn ? 'Zoom out' : '縮小'}
        title={isEn ? 'Zoom out' : '縮小'}
        className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        −
      </button>
      <span className="min-w-[44px] text-center text-xs font-medium text-slate-600">
        {Math.round(scale * 100)}%
      </span>
      <button
        type="button"
        onClick={onZoomIn}
        aria-label={isEn ? 'Zoom in' : '放大'}
        title={isEn ? 'Zoom in' : '放大'}
        className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        +
      </button>
      <div className="mx-1 h-4 w-px bg-slate-200" />
      <button
        type="button"
        onClick={onFitToView}
        className="rounded px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
      >
        {isEn ? 'Fit View' : '置中適應'}
      </button>
    </div>
  );
}
