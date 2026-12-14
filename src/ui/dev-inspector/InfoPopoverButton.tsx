import { useEffect, useRef, useState } from 'react';
import type { PopoverExplanation } from '../../logic/dev-inspector/types';

interface InfoPopoverButtonProps {
  readonly title: string;
  readonly explanation: PopoverExplanation;
  readonly isEn: boolean;
}

/**
 * 隱藏式科普觸發器（ⓘ），點擊展開白話原理解釋與結構取捨；
 * 支援點擊外部與按 ESC 關閉，保持主卡片版面乾淨。
 */
export function InfoPopoverButton({ title, explanation, isEn }: InfoPopoverButtonProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-label={isEn ? `Explain ${title}` : `查看 ${title} 科普說明`}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-zinc-300 bg-white font-mono text-[10px] font-bold text-zinc-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
      >
        i
      </button>
      {open ? (
        <div
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-6 z-30 w-72 rounded-xl border border-zinc-200 bg-white p-3 text-left text-[11px] shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
        >
          <div className="font-bold text-zinc-900 dark:text-zinc-100">{title}</div>
          <p className="mt-1 leading-relaxed text-zinc-700 dark:text-zinc-200">
            {explanation.summary}
          </p>
          <p className="mt-1.5 rounded-md bg-amber-50/90 px-2 py-1 leading-relaxed text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            <strong>{isEn ? 'Trade-off: ' : '取捨：'}</strong>
            {explanation.tradeoff}
          </p>
        </div>
      ) : null}
    </div>
  );
}
