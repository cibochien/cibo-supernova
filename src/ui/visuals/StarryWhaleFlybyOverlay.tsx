import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  DEFAULT_WHALE_CONFIG,
  mergeWhaleConfig,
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
import { playWhaleSong } from '../../shell/sound';
import { dispatchSupernovaFitAll } from '../../shell/supernovaEvents';
import { playMeteorShowerAmbience, playStarburstTailSlap } from '../../shell/whaleAudio';
import { renderWhaleScene } from './whaleRenderer';
import {
  createSpaceShatterBuffer,
  drawSpaceShatterEffect,
} from './whaleSpaceShatter';

interface StarryWhaleFlybyOverlayProps {
  readonly active: boolean;
  readonly theme: WhaleThemeMode;
  readonly onComplete: () => void;
}

const FLYBY_DURATION_MS = 8600;
const BURST_TRIGGER_U = 0.78;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * 全螢幕 3D 魔幻星空鯨魚「左邊進來 → 中央轉一整圈 → 尾拍星辰爆裂加速右離」覆蓋層
 * 伴隨 18 顆四色流星雨、14 條伴游星魚、流星掠過音效與爆裂音效（O(1) 零 GC）。
 */
export function StarryWhaleFlybyOverlay({
  active,
  theme,
  onComplete,
}: StarryWhaleFlybyOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const geo = useMemo(() => buildWhaleGeometry(DEFAULT_WHALE_CONFIG), []);
  const dashConfig = useMemo(
    () => mergeWhaleConfig({ motion: { tailAmp: 0.33, waveFreq: 2.45 } }),
    [],
  );
  const buf = useMemo(
    () => createWhaleFrameBuffer(geo.pointCount, geo.quadCount),
    [geo.pointCount, geo.quadCount],
  );
  const sky = useMemo(() => createWhaleSkyBuffer(), []);

  useEffect(() => {
    if (!active) return;
    const burst = createSpaceShatterBuffer();
    playWhaleSong(0.88);
    const stopAmbience = playMeteorShowerAmbience(FLYBY_DURATION_MS / 1000, 0.68);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onComplete();
    };
    window.addEventListener('keydown', onKeyDown);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return () => {
        stopAmbience();
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const start = performance.now();
    let rafId: number | null = null;
    let smoothYaw: number | null = null;
    let smoothPitch: number | null = null;
    let smoothRoll = 0;

    const sampleOrbit = (u: number) => {
      const rx = w * 0.28;
      const ry = h * 0.24;
      if (u < 0.24) {
        const t = u / 0.24;
        const x = -w * 0.62 + t * (w * 0.62);
        const y = h * 0.08 - Math.sin(t * Math.PI * 0.5) * (ry + h * 0.08);
        return { x, y, z: -0.35 + t * 0.55 };
      }
      if (u <= BURST_TRIGGER_U) {
        const t = (u - 0.24) / (BURST_TRIGGER_U - 0.24);
        const theta = -Math.PI * 0.5 + t * Math.PI * 2;
        return {
          x: Math.cos(theta) * rx,
          y: Math.sin(theta) * ry,
          z: 0.2 + Math.sin(t * Math.PI) * 0.85,
        };
      }
      // 尾拍空間破碎後「瞬間彈射衝刺」向右破空飛離（Ease-Out 爆發初速！）
      const t = (u - BURST_TRIGGER_U) / (1 - BURST_TRIGGER_U);
      const warpDash = 1 - Math.pow(1 - t, 3.2);
      return {
        x: warpDash * (w * 1.18),
        y: -ry + warpDash * (ry * 0.85),
        z: 0.25 - warpDash * 0.65,
      };
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const rawP = Math.min(1, elapsed / FLYBY_DURATION_MS);
      const p = smoothstep(0, 1, rawP) * 0.35 + rawP * 0.65;
      const pos = sampleOrbit(p);
      const nextPos = sampleOrbit(Math.min(1, p + 0.01));

      const vx = nextPos.x - pos.x;
      const vy = nextPos.y - pos.y;
      const vz = (nextPos.z - pos.z) * Math.min(w, h) * 0.22;
      const rawYaw = Math.atan2(-vz, vx);
      const horizSpeed = Math.hypot(vx, vz) || 1;
      const rawPitch = Math.atan2(-vy, horizSpeed) * 0.42;
      const rawRoll = Math.max(-0.28, Math.min(0.28, (vy / horizSpeed) * 0.32));

      if (smoothYaw === null || smoothPitch === null) {
        smoothYaw = rawYaw;
        smoothPitch = rawPitch;
      } else {
        let dYaw = rawYaw - smoothYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        smoothYaw += dYaw * 0.085;
        smoothPitch += (rawPitch - smoothPitch) * 0.085;
        smoothRoll += (rawRoll - smoothRoll) * 0.085;
      }

      const scaleMul = 0.52 + Math.max(0, pos.z + 0.4) * 0.38;
      const fade =
        rawP < 0.1
          ? smoothstep(0, 0.1, rawP)
          : rawP > 0.88
            ? 1 - smoothstep(0.88, 1, rawP)
            : 1;

      const timeSec = elapsed * 0.001;
      const activeConfig = p >= BURST_TRIGGER_U - 0.02 ? dashConfig : DEFAULT_WHALE_CONFIG;
      projectWhaleFrame(
        geo,
        activeConfig,
        buf,
        timeSec,
        smoothYaw - activeConfig.motion.baseYawRad,
        smoothPitch - activeConfig.motion.basePitchRad,
        w,
        h,
        { offsetX: pos.x, offsetY: pos.y, scaleMul, rollRad: smoothRoll },
      );

      // 抵達右離切點：尾巴大力一拍 -> 觸發星辰爆裂與音效！
      if (!burst.active && p >= BURST_TRIGGER_U) {
        const tailIdx = Math.max(0, geo.innerStarStart - 3);
        burst.active = true;
        burst.startSec = timeSec;
        burst.originX = buf.screenX[tailIdx] ?? w * 0.5;
        burst.originY = buf.screenY[tailIdx] ?? h * 0.4;
        playStarburstTailSlap(0.88);
        dispatchSupernovaFitAll();
      }

      updateWhaleSkyMeteors(sky, timeSec, w, h);

      ctx.save();
      ctx.globalAlpha = fade;
      renderWhaleScene(ctx, geo, buf, sky, activeConfig, theme, timeSec, w, h, {
        transparentBg: true,
        showSkin: true,
        showMeteors: true,
        foregroundComets: true,
      });
      drawSpaceShatterEffect(ctx, burst, timeSec, activeConfig.themes[theme].meteorPalette);
      ctx.restore();

      if (rawP < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        onComplete();
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      stopAmbience();
      window.removeEventListener('keydown', onKeyDown);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [active, buf, dashConfig, geo, onComplete, sky, theme]);

  if (!active || typeof document === 'undefined') return null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>,
    document.body,
  );
}
