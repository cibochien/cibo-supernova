import type { ReactNode } from 'react';
import { usePreferences } from './preferences';

interface BeginnerTipProps {
  readonly titleZh: string;
  readonly titleEn: string;
  readonly descZh: string;
  readonly descEn: string;
  readonly shortcut?: string;
  readonly align?: 'left' | 'center' | 'right';
  readonly children: ReactNode;
}

/**
 * 因材施教新手微提示氣泡：
 * - 關閉新手模式時直接回傳 children（零額外 DOM、O(1) 零負擔）
 * - 僅掛載於精選的「非直覺／高價值」工具列按鍵，絕不干擾畫布節點微互動
 */
export function BeginnerTip({
  titleZh,
  titleEn,
  descZh,
  descEn,
  shortcut,
  align = 'center',
  children,
}: BeginnerTipProps) {
  const { locale, beginnerHints } = usePreferences();

  if (!beginnerHints) {
    return <>{children}</>;
  }

  const isEn = locale === 'en';
  const alignClass =
    align === 'right'
      ? 'right-0'
      : align === 'left'
        ? 'left-0'
        : 'left-1/2 -translate-x-1/2';

  return (
    <span className="group/tip relative inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute top-full z-[60] mt-2 w-56 rounded-xl border border-indigo-200/80 bg-slate-900/95 p-2.5 text-left text-[11px] leading-relaxed text-slate-100 opacity-0 shadow-xl backdrop-blur transition-opacity duration-150 group-hover/tip:opacity-100 dark:border-indigo-500/40 dark:bg-slate-800/95 ${alignClass}`}
      >
        <span className="flex items-center justify-between gap-2 font-bold text-indigo-300">
          <span>{isEn ? titleEn : titleZh}</span>
          {shortcut ? (
            <kbd className="rounded bg-slate-700/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-200">
              {shortcut}
            </kbd>
          ) : null}
        </span>
        <span className="mt-1 block text-slate-200/90">{isEn ? descEn : descZh}</span>
      </span>
    </span>
  );
}
