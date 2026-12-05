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
      className="absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        disabled={isBusy}
        onClick={() => onExport('svg')}
        className="rounded px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {exportingFormat === 'svg'
          ? isEn
            ? 'Exporting…'
            : '匯出中…'
          : isEn
            ? 'Export SVG'
            : '匯出 SVG'}
      </button>
      <div className="h-4 w-px bg-slate-200" />
      <button
        type="button"
        disabled={isBusy}
        onClick={() => onExport('png')}
        className="rounded px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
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
