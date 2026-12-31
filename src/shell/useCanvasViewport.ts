import { useCallback, useEffect, useRef, useState } from 'react';
import { useCanvasTouchGestures } from './useCanvasTouchGestures';

export interface CanvasViewport {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export interface UseCanvasViewportOptions {
  readonly initial?: CanvasViewport;
  readonly minScale?: number;
  readonly maxScale?: number;
  readonly wheelZoomInFactor?: number;
  readonly wheelZoomOutFactor?: number;
}

const DEFAULT_VIEWPORT: CanvasViewport = { x: 0, y: 0, scale: 1 };

/**
 * 共用互動畫布視埠 Hook：統一管理 Pan / Zoom / 滾輪縮放（non-passive 防頁面捲動）與反向座標換算。
 */
export function useCanvasViewport(options: UseCanvasViewportOptions = {}) {
  const {
    initial = DEFAULT_VIEWPORT,
    minScale = 0.25,
    maxScale = 2.5,
    wheelZoomInFactor = 1.1,
    wheelZoomOutFactor = 0.9,
  } = options;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<CanvasViewport>(initial);

  useCanvasTouchGestures({
    containerRef,
    viewport,
    setViewport,
    minScale,
    maxScale,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? wheelZoomInFactor : wheelZoomOutFactor;
      setViewport((prev) => ({
        ...prev,
        scale: Math.min(maxScale, Math.max(minScale, prev.scale * factor)),
      }));
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [maxScale, minScale, wheelZoomInFactor, wheelZoomOutFactor]);

  const zoomBy = useCallback(
    (factor: number) => {
      setViewport((prev) => ({
        ...prev,
        scale: Math.min(maxScale, Math.max(minScale, prev.scale * factor)),
      }));
    },
    [maxScale, minScale],
  );

  const clientToWorldPoint = useCallback(
    (
      clientX: number,
      clientY: number,
      fallback: { readonly x: number; readonly y: number } = { x: 400, y: 210 },
    ): { readonly x: number; readonly y: number } => {
      const container = containerRef.current;
      if (!container) return fallback;
      const rect = container.getBoundingClientRect();
      return {
        x: Math.round((clientX - rect.left - viewport.x) / viewport.scale),
        y: Math.round((clientY - rect.top - viewport.y) / viewport.scale),
      };
    },
    [viewport.scale, viewport.x, viewport.y],
  );

  return {
    containerRef,
    viewport,
    setViewport,
    zoomBy,
    clientToWorldPoint,
  };
}
