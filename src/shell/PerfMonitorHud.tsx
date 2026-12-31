import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { usePreferences } from './preferences';

interface PerfSnapshot {
  readonly fps: number;
  readonly frameMs: number;
  readonly cpuLoadPct: number;
  readonly gpuLoadPct: number;
  readonly pressure: 'LOW' | 'MED' | 'HIGH';
  readonly heapText: string;
  readonly netText: string;
  readonly dragEasing: boolean;
}

interface NetworkInfoLike {
  readonly downlink?: number;
  readonly effectiveType?: string;
  readonly rtt?: number;
}

interface MemoryLike {
  readonly usedJSHeapSize: number;
  readonly jsHeapSizeLimit: number;
}

function readNetworkText(): string {
  if (typeof navigator === 'undefined') return 'N/A';
  if (!navigator.onLine) return 'OFFLINE';
  const conn = (navigator as Navigator & { readonly connection?: NetworkInfoLike }).connection;
  if (!conn) return 'ONLINE';
  const parts: string[] = [];
  if (typeof conn.downlink === 'number' && conn.downlink > 0) {
    parts.push(`${conn.downlink.toFixed(1)} Mbps`);
  }
  if (typeof conn.rtt === 'number' && conn.rtt > 0) {
    parts.push(`${conn.rtt}ms`);
  } else if (conn.effectiveType) {
    parts.push(conn.effectiveType.toUpperCase());
  }
  return parts.length > 0 ? parts.join(' · ') : 'ONLINE';
}

function readHeapText(): string {
  if (typeof performance === 'undefined') return 'N/A';
  const mem = (performance as Performance & { readonly memory?: MemoryLike }).memory;
  if (!mem || !mem.usedJSHeapSize) return 'N/A';
  const usedMb = Math.round(mem.usedJSHeapSize / (1024 * 1024));
  const limitMb = Math.round(mem.jsHeapSizeLimit / (1024 * 1024));
  return `${usedMb} / ${limitMb} MB`;
}

/**
 * 開發者專屬可拖移即時數據監測 HUD（預設關閉，關閉時零計時器、零 rAF 開銷）。
 * 顯示瀏覽器實測可得之 FPS、幀時間／壓力、JS CPU 估算、GPU 合成負載估算、記憶體與網速。
 */
export function PerfMonitorHud() {
  const { showPerfHud, setShowPerfHud, effectivePerfTier, locale } = usePreferences();
  const isEn = locale === 'en';
  const [pos, setPos] = useState<{ readonly x: number; readonly y: number }>({ x: 16, y: 76 });
  const dragRef = useRef<{
    readonly startX: number;
    readonly startY: number;
    readonly ox: number;
    readonly oy: number;
  } | null>(null);
  const [snap, setSnap] = useState<PerfSnapshot>({
    fps: 60,
    frameMs: 16.7,
    cpuLoadPct: 8,
    gpuLoadPct: 12,
    pressure: 'LOW',
    heapText: 'N/A',
    netText: 'ONLINE',
    dragEasing: false,
  });

  useEffect(() => {
    if (!showPerfHud) return;
    let rafId = 0;
    let frames = 0;
    let longFrames = 0;
    let windowStart = performance.now();
    let lastFrameTs = windowStart;

    const tick = (now: number) => {
      const dt = now - lastFrameTs;
      lastFrameTs = now;
      frames += 1;
      if (dt > 24) longFrames += 1;

      const elapsed = now - windowStart;
      if (elapsed >= 350) {
        const fps = Math.min(240, Math.max(1, Math.round((frames * 1000) / elapsed)));
        const frameMs = Number((elapsed / Math.max(1, frames)).toFixed(1));
        const jitterRatio = longFrames / Math.max(1, frames);
        const cpuLoadPct = Math.min(99, Math.max(4, Math.round(jitterRatio * 65 + Math.max(0, frameMs - 14) * 2.2)));
        const svgCount = document.querySelectorAll('svg circle, svg path, svg rect').length;
        const gpuLoadPct = Math.min(
          99,
          Math.max(6, Math.round(Math.min(45, svgCount / 14) + Math.max(0, 60 - fps) * 1.1)),
        );
        const pressure: PerfSnapshot['pressure'] =
          fps < 35 || frameMs > 28 ? 'HIGH' : fps < 52 || frameMs > 20 ? 'MED' : 'LOW';
        const dragEasing = document.documentElement.dataset.canvasInteracting === 'true';

        setSnap({
          fps,
          frameMs,
          cpuLoadPct,
          gpuLoadPct,
          pressure,
          heapText: readHeapText(),
          netText: readNetworkText(),
          dragEasing,
        });
        frames = 0;
        longFrames = 0;
        windowStart = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [showPerfHud]);

  if (!showPerfHud) return null;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startY: event.clientY, ox: pos.x, oy: pos.y };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const maxX = Math.max(8, window.innerWidth - 236);
    const maxY = Math.max(8, window.innerHeight - 148);
    setPos({
      x: Math.min(maxX, Math.max(8, drag.ox + (event.clientX - drag.startX))),
      y: Math.min(maxY, Math.max(8, drag.oy + (event.clientY - drag.startY))),
    });
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
  };

  const pressureCls =
    snap.pressure === 'HIGH'
      ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
      : snap.pressure === 'MED'
        ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
        : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';

  const tierTag =
    effectivePerfTier === 'lite'
      ? isEn
        ? 'LOW'
        : '低'
      : effectivePerfTier === 'balanced'
        ? isEn
          ? 'BAL'
          : '平衡'
        : effectivePerfTier === 'high'
          ? isEn
            ? 'HIGH'
            : '高'
          : isEn
            ? 'ULTRA'
            : '超高';

  const fpsColor =
    snap.fps >= 55 ? 'text-emerald-300' : snap.fps >= 42 ? 'text-amber-300' : 'text-rose-400';

  return (
    <div
      role="status"
      aria-label={isEn ? 'Live Performance Monitor' : '即時效能數據監測'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      className="fixed left-0 top-0 z-[92] w-[236px] cursor-grab touch-none select-none rounded-2xl border border-slate-700/80 bg-slate-950/88 p-2.5 font-mono text-[10.5px] text-slate-100 shadow-2xl backdrop-blur-md active:cursor-grabbing"
    >
      <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>{isEn ? 'DEV TELEMETRY' : '即時效能監測'}</span>
          <span className="rounded bg-sky-500/20 px-1 py-0 text-[9px] text-sky-200">{tierTag}</span>
          {snap.dragEasing ? (
            <span className="rounded bg-amber-500/25 px-1 py-0 text-[8.5px] text-amber-200">
              EASE
            </span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={() => setShowPerfHud(false)}
          aria-label={isEn ? 'Close monitor' : '關閉監測'}
          className="rounded px-1 text-xs font-bold text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          ×
        </button>
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">FPS</span>
          <span className={`font-bold ${fpsColor}`}>{snap.fps}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">{isEn ? 'Load' : '壓力'}</span>
          <span className={`rounded border px-1 py-0 text-[9px] font-bold ${pressureCls}`}>
            {snap.pressure}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">CPU*</span>
          <span className="font-semibold text-sky-300">{snap.cpuLoadPct}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">GPU*</span>
          <span className="font-semibold text-violet-300">{snap.gpuLoadPct}%</span>
        </div>
        <div className="col-span-2 flex items-center justify-between border-t border-slate-800/80 pt-1">
          <span className="text-slate-400">RAM</span>
          <span className="text-slate-200">{snap.heapText}</span>
        </div>
        <div className="col-span-2 flex items-center justify-between">
          <span className="text-slate-400">NET</span>
          <span className="truncate text-amber-200">{snap.netText}</span>
        </div>
      </div>
      <div className="mt-1 text-[9px] text-slate-500">
        {isEn ? `*Est. browser thread · ${snap.frameMs}ms/f · Drag` : `*瀏覽器估算 · ${snap.frameMs}ms/幀 · 可拖移`}
      </div>
    </div>
  );
}
