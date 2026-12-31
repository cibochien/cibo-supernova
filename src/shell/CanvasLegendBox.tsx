import type { ReactNode } from 'react';
import { usePreferences } from './preferences';

interface CanvasLegendBoxProps {
  readonly visible: boolean;
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * 跨工具共用畫布左下角節點／快捷提示卡：
 * 支援一鍵收合；收合時自動點亮右上角 `?` 說明書按鈕並顯示短暫提示，讓使用者隨時知道從哪裡重新開啟。
 */
export function CanvasLegendBox({ visible, children, className }: CanvasLegendBoxProps) {
  const { locale, showCanvasLegend, setShowCanvasLegend, helpButtonPulse, pulseHelpButton } =
    usePreferences();
  const isEn = locale === 'en';

  if (!visible) return null;

  if (!showCanvasLegend) {
    if (!helpButtonPulse) return null;
    return (
      <div
        onPointerDown={(event) => event.stopPropagation()}
        className="liquid-glass animate-modal-spring absolute bottom-3 left-3 z-20 flex max-w-[min(92vw,22rem)] items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 sm:bottom-4 sm:left-4"
      >
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-mono text-xs font-extrabold text-amber-600 dark:text-amber-300">
          ?
        </span>
        <span>
          {isEn
            ? 'Legend hidden. Click the highlighted ? button at top-right anytime to re-enable it.'
            : '已收合畫布提示！忘記操作時，隨時可點右上角亮起的「?」說明書重新開啟。'}
        </span>
      </div>
    );
  }

  return (
    <div
      onPointerDown={(event) => event.stopPropagation()}
      className={
        className
          ? `hidden md:block ${className}`
          : 'liquid-glass-soft absolute bottom-3 left-3 z-10 hidden max-w-[min(90vw,26rem)] rounded-xl px-3 py-2 pr-7 text-[11px] text-slate-600 md:block dark:text-slate-300 sm:bottom-4 sm:left-4'
      }
    >
      <button
        type="button"
        onClick={() => {
          setShowCanvasLegend(false);
          pulseHelpButton();
        }}
        aria-label={isEn ? 'Collapse legend' : '收合節點與快捷提示'}
        title={isEn ? 'Collapse legend (re-open in ? Manual)' : '收合提示（可隨時於右上角 ? 說明書重新開啟）'}
        className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-slate-400 transition hover:bg-slate-200/80 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700/80 dark:hover:text-slate-200"
      >
        ×
      </button>
      {children}
    </div>
  );
}
