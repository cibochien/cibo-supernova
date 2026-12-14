import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface LocateFeatureDetail {
  readonly selector: string;
  readonly title: string;
  readonly tip: string;
}

const LOCATE_EVENT = 'cbs:locate-feature';
const DISPLAY_DURATION_MS = 3000;

/** 派發功能定位事件（純視覺高亮提示，不修改任何工具或畫布資料） */
export function dispatchLocateFeature(detail: LocateFeatureDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<LocateFeatureDetail>(LOCATE_EVENT, { detail }));
}

interface LocatorBox {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly tip: string;
  readonly fading: boolean;
}

/**
 * 零資料污染功能定位高亮層：
 * 跳轉至目標工具後高亮顯示對應位置並附小貼士，精準停留 3 秒自動淡出消失。
 */
export function FeatureLocatorOverlay() {
  const [box, setBox] = useState<LocatorBox | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const measureTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearAll = () => {
      if (measureTimerRef.current !== null) window.clearTimeout(measureTimerRef.current);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };

    const onLocate = (event: Event) => {
      const detail = (event as CustomEvent<LocateFeatureDetail>).detail;
      if (!detail) return;
      clearAll();

      measureTimerRef.current = window.setTimeout(() => {
        const el =
          document.querySelector(detail.selector) ??
          document.querySelector('[data-tour="workspace-canvas"]');
        if (!(el instanceof HTMLElement)) return;
        const rect = el.getBoundingClientRect();
        const pad = 6;
        setBox({
          top: Math.max(4, rect.top - pad),
          left: Math.max(4, rect.left - pad),
          width: Math.min(window.innerWidth - 8, rect.width + pad * 2),
          height: Math.min(window.innerHeight - 8, rect.height + pad * 2),
          title: detail.title,
          tip: detail.tip,
          fading: false,
        });

        fadeTimerRef.current = window.setTimeout(() => {
          setBox((prev) => (prev ? { ...prev, fading: true } : null));
        }, DISPLAY_DURATION_MS - 320);

        hideTimerRef.current = window.setTimeout(() => {
          setBox(null);
        }, DISPLAY_DURATION_MS);
      }, 90);
    };

    window.addEventListener(LOCATE_EVENT, onLocate);
    return () => {
      clearAll();
      window.removeEventListener(LOCATE_EVENT, onLocate);
    };
  }, []);

  if (!box || typeof document === 'undefined') return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const tipWidth = Math.min(340, vw - 24);
  const preferBelow = box.top + box.height + 92 < vh;
  const tipTop = preferBelow
    ? Math.min(vh - 96, box.top + box.height + 12)
    : Math.max(12, Math.min(vh - 96, box.top + 16));
  const tipLeft = Math.max(12, Math.min(vw - tipWidth - 12, box.left + box.width / 2 - tipWidth / 2));

  return createPortal(
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-0 z-[75] transition-opacity duration-300 ${
        box.fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* 目標區域高亮外框（不擋互動） */}
      <div
        style={{
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
        }}
        className="fixed rounded-2xl border-2 border-amber-400 bg-amber-400/10 shadow-[0_0_0_4px_rgba(251,191,36,0.22),0_0_24px_rgba(99,102,241,0.45)]"
      />

      {/* 3 秒自動消失小貼士氣泡 */}
      <div
        style={{
          top: tipTop,
          left: tipLeft,
          width: tipWidth,
        }}
        className="fixed rounded-2xl border border-indigo-400/80 bg-slate-900/92 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-amber-300">📍 {box.title}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
            3s
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-100">{box.tip}</p>
      </div>
    </div>,
    document.body,
  );
}
