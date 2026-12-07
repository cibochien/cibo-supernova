import { usePreferences } from './preferences';

interface CanvasExportPillProps {
  readonly exportingFormat: 'svg' | 'png' | null;
  readonly disabled?: boolean;
  readonly onExport: (format: 'svg' | 'png') => void;
}

/**
 * 跨工具共用畫布右下角匯出膠囊（左灰 SVG ｜ 右靛藍 PNG，含防連點匯出狀態）。
 */
export function CanvasExportPill({
  exportingFormat,
  disabled = false,
  onExport,
}: CanvasExportPillProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const isBusy = exportingFormat !== null || disabled;

  return (
    <div
      className="liquid-glass absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-full p-1"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        disabled={isBusy}
        onClick={() => onExport('svg')}
        className="liquid-glass-btn rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-900/5 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-200 dark:hover:bg-white/10"
      >
        {exportingFormat === 'svg'
          ? isEn
            ? 'Exporting…'
            : '匯出中…'
          : isEn
            ? 'Export SVG'
            : '匯出 SVG'}
      </button>
      <div className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" />
      <button
        type="button"
        disabled={isBusy}
        onClick={() => onExport('png')}
        className="liquid-glass-btn rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-900 hover:bg-zinc-900/5 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-100 dark:hover:bg-white/10"
      >
        {exportingFormat === 'png'
          ? isEn
            ? 'Exporting…'
            : '匯出中…'
          : isEn
            ? 'Export PNG'
            : '匯出 PNG'}
      </button>
    </div>
  );
}
