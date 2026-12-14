import { useEffect, useMemo, useRef } from 'react';
import {
  mergeWhaleConfig,
  type WhaleConfigOverride,
  type WhaleLoopState,
  type WhaleThemeMode,
} from '../../logic/visuals/starry-whale/whaleConfig';
import {
  buildWhaleGeometry,
  createWhaleFrameBuffer,
  projectWhaleFrame,
} from '../../logic/visuals/starry-whale/whaleMath';
import {
  createWhaleSkyBuffer,
  updateWhaleSkyMeteors,
} from '../../logic/visuals/starry-whale/whaleSkyMath';
import { renderWhaleScene } from './whaleRenderer';
import './StarryWhale.css';

interface StarryWhaleCanvasProps {
  readonly width?: number;
  readonly height?: number;
  readonly theme: WhaleThemeMode;
  readonly configOverride?: WhaleConfigOverride;
  readonly interactive?: boolean;
  readonly showSkin?: boolean;
  readonly showMeteors?: boolean;
  readonly className?: string;
}

export function StarryWhaleCanvas({
  width = 420,
  height = 240,
  theme,
  configOverride,
  interactive = true,
  showSkin = true,
  showMeteors = true,
  className = '',
}: StarryWhaleCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });
  const pointerCurrRef = useRef<{ yaw: number; pitch: number }>({ yaw: 0, pitch: 0 });

  const config = useMemo(() => mergeWhaleConfig(configOverride), [configOverride]);
  const geo = useMemo(() => buildWhaleGeometry(config), [config]);
  const buf = useMemo(
    () => createWhaleFrameBuffer(geo.pointCount, geo.quadCount),
    [geo.pointCount, geo.quadCount],
  );
  const sky = useMemo(() => createWhaleSkyBuffer(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let loopState: WhaleLoopState = reducedMotion
      ? { kind: 'static-reduced-motion' }
      : { kind: 'running' };
    let isVisible = true;
    let rafId: number | null = null;
    let startTime = performance.now();

    const drawSingle = (timeSec: number) => {
      const target = pointerTargetRef.current;
      const curr = pointerCurrRef.current;
      const lerp = config.motion.parallaxLerp;
      curr.yaw += (target.yaw - curr.yaw) * lerp;
      curr.pitch += (target.pitch - curr.pitch) * lerp;
      projectWhaleFrame(geo, config, buf, timeSec, curr.yaw, curr.pitch, width, height);
      updateWhaleSkyMeteors(sky, timeSec, width, height);
      renderWhaleScene(ctx, geo, buf, sky, config, theme, timeSec, width, height, {
        showSkin,
        showMeteors,
      });
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (loopState.kind !== 'running') {
        rafId = null;
        return;
      }
      drawSingle((now - startTime) * 0.001);
      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (reducedMotion) {
        stopLoop();
        loopState = { kind: 'static-reduced-motion' };
        drawSingle(0.8);
        return;
      }
      if (document.hidden) {
        loopState = { kind: 'paused', reason: 'hidden' };
        stopLoop();
        return;
      }
      if (!isVisible) {
        loopState = { kind: 'paused', reason: 'offscreen' };
        stopLoop();
        return;
      }
      if (loopState.kind !== 'running' || rafId === null) {
        loopState = { kind: 'running' };
        startTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => syncLoop();
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
              syncLoop();
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(container);

    syncLoop();

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer?.disconnect();
    };
  }, [buf, config, geo, height, showMeteors, showSkin, sky, theme, width]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current.yaw = nx * config.motion.parallaxMaxRad;
    pointerTargetRef.current.pitch = ny * config.motion.parallaxMaxRad * 0.7;
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.yaw = 0;
    pointerTargetRef.current.pitch = 0;
  };

  return (
    <div
      ref={containerRef}
      style={{ width, height }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`starry-whale-frame ${
        theme === 'dark' ? 'starry-whale-frame--dark' : 'starry-whale-frame--light'
      } ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-label="3D Starry Embossed Whale"
        className="starry-whale-canvas"
      />
      <div className="starry-whale-seal-ring" aria-hidden="true" />
    </div>
  );
}
