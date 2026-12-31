import { type RefObject, useEffect, useRef } from 'react';
import type { CanvasViewport } from './useCanvasViewport';

interface UseCanvasTouchGesturesOptions {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly viewport: CanvasViewport;
  readonly setViewport: (
    updater: CanvasViewport | ((prev: CanvasViewport) => CanvasViewport),
  ) => void;
  readonly minScale?: number;
  readonly maxScale?: number;
}

/**
 * 純觸控裝置（手機網頁 / Android APK / 平板觸控）專屬畫布手勢引擎：
 * - 單指流暢平移（rAF 合批避免 120Hz 觸控高頻重繪卡頓）
 * - 雙指捏合縮放（以兩指中心為錨點即時縮放＋平移）
 * - 僅監聽 TouchEvent（電腦滑鼠／觸控板滾輪 100% 不觸發、零影響）
 */
export function useCanvasTouchGestures({
  containerRef,
  viewport,
  setViewport,
  minScale = 0.25,
  maxScale = 2.5,
}: UseCanvasTouchGesturesOptions): void {
  const viewportRef = useRef<CanvasViewport>(viewport);
  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    type GestureState =
      | { readonly kind: 'none' }
      | {
          readonly kind: 'pan';
          readonly startX: number;
          readonly startY: number;
          readonly originVx: number;
          readonly originVy: number;
        }
      | {
          readonly kind: 'pinch';
          readonly startDist: number;
          readonly startScale: number;
          readonly anchorWorldX: number;
          readonly anchorWorldY: number;
        };

    let state: GestureState = { kind: 'none' };
    let pendingViewport: CanvasViewport | null = null;
    let rafId: number | null = null;

    const flushViewport = () => {
      rafId = null;
      if (!pendingViewport) return;
      const next = pendingViewport;
      pendingViewport = null;
      setViewport(next);
    };

    const scheduleViewport = (next: CanvasViewport) => {
      pendingViewport = next;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushViewport);
      }
    };

    const isInteractiveOverlayTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest('button, input, textarea, select, [role="dialog"], [data-touch-passthrough="true"]'),
      );
    };

    const onTouchStart = (event: TouchEvent) => {
      if (isInteractiveOverlayTarget(event.target)) return;
      const touches = event.touches;
      const v = viewportRef.current;

      if (touches.length === 2) {
        const t0 = touches[0]!;
        const t1 = touches[1]!;
        const dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        const rect = container.getBoundingClientRect();
        const midX = (t0.clientX + t1.clientX) / 2 - rect.left;
        const midY = (t0.clientY + t1.clientY) / 2 - rect.top;
        state = {
          kind: 'pinch',
          startDist: dist,
          startScale: v.scale,
          anchorWorldX: (midX - v.x) / v.scale,
          anchorWorldY: (midY - v.y) / v.scale,
        };
        event.preventDefault();
        return;
      }

      if (touches.length === 1) {
        const t0 = touches[0]!;
        state = {
          kind: 'pan',
          startX: t0.clientX,
          startY: t0.clientY,
          originVx: v.x,
          originVy: v.y,
        };
      }
    };

    const onTouchMove = (event: TouchEvent) => {
      if (state.kind === 'none') return;
      const touches = event.touches;

      if (state.kind === 'pinch' && touches.length >= 2) {
        event.preventDefault();
        const t0 = touches[0]!;
        const t1 = touches[1]!;
        const dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        const nextScale = Math.min(
          maxScale,
          Math.max(minScale, state.startScale * (dist / state.startDist)),
        );
        const rect = container.getBoundingClientRect();
        const midX = (t0.clientX + t1.clientX) / 2 - rect.left;
        const midY = (t0.clientY + t1.clientY) / 2 - rect.top;
        scheduleViewport({
          scale: nextScale,
          x: midX - state.anchorWorldX * nextScale,
          y: midY - state.anchorWorldY * nextScale,
        });
        return;
      }

      if (state.kind === 'pan' && touches.length === 1) {
        const t0 = touches[0]!;
        const dx = t0.clientX - state.startX;
        const dy = t0.clientY - state.startY;
        if (Math.hypot(dx, dy) < 4) return;
        event.preventDefault();
        scheduleViewport({
          scale: viewportRef.current.scale,
          x: state.originVx + dx,
          y: state.originVy + dy,
        });
      }
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length === 0) {
        state = { kind: 'none' };
        return;
      }
      if (event.touches.length === 1) {
        const t0 = event.touches[0]!;
        const v = pendingViewport ?? viewportRef.current;
        state = {
          kind: 'pan',
          startX: t0.clientX,
          startY: t0.clientY,
          originVx: v.x,
          originVy: v.y,
        };
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: false });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [containerRef, maxScale, minScale, setViewport]);
}
