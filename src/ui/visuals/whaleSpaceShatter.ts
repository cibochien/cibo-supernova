/**
 * 次元空間破碎特效（獨立渲染模組，防止 Flyby 元件過長）
 * 10 道鋸齒空間裂縫 ＋ 24 片自轉鏡面玻璃碎片 ＋ 瞬態裂核強閃 ＋ 雙層色散衝擊波（零 GC）
 */

const SHARD_COUNT = 24;
const CRACK_COUNT = 10;

export interface SpaceShatterBuffer {
  active: boolean;
  startSec: number;
  originX: number;
  originY: number;
  readonly dirX: Float32Array;
  readonly dirY: Float32Array;
  readonly speed: Float32Array;
  readonly size: Float32Array;
  readonly spin: Float32Array;
  readonly colorIdx: Uint8Array;
  readonly crackAngle: Float32Array;
  readonly crackLen: Float32Array;
}

export function createSpaceShatterBuffer(): SpaceShatterBuffer {
  const dirX = new Float32Array(SHARD_COUNT);
  const dirY = new Float32Array(SHARD_COUNT);
  const speed = new Float32Array(SHARD_COUNT);
  const size = new Float32Array(SHARD_COUNT);
  const spin = new Float32Array(SHARD_COUNT);
  const colorIdx = new Uint8Array(SHARD_COUNT);
  const crackAngle = new Float32Array(CRACK_COUNT);
  const crackLen = new Float32Array(CRACK_COUNT);

  for (let i = 0; i < SHARD_COUNT; i++) {
    const angle = (i / SHARD_COUNT) * Math.PI * 2 + (i % 5) * 0.11;
    dirX[i] = Math.cos(angle);
    dirY[i] = Math.sin(angle);
    speed[i] = 145 + ((i * 53) % 100) * 3.1;
    size[i] = 7 + (i % 5) * 4.2;
    spin[i] = (i % 2 === 0 ? 1 : -1) * (3.2 + (i % 4) * 1.4);
    colorIdx[i] = i % 4;
  }
  for (let c = 0; c < CRACK_COUNT; c++) {
    crackAngle[c] = (c / CRACK_COUNT) * Math.PI * 2 + (c % 2 === 0 ? 0.14 : -0.1);
    crackLen[c] = 120 + (c % 3) * 58;
  }
  return {
    active: false,
    startSec: 0,
    originX: 0,
    originY: 0,
    dirX,
    dirY,
    speed,
    size,
    spin,
    colorIdx,
    crackAngle,
    crackLen,
  };
}

export function drawSpaceShatterEffect(
  ctx: CanvasRenderingContext2D,
  burst: SpaceShatterBuffer,
  timeSec: number,
  palette: readonly [string, string, string, string],
): void {
  if (!burst.active) return;
  const dt = timeSec - burst.startSec;
  if (dt < 0 || dt > 1.65) return;

  const progress = dt / 1.65;
  const easeOut = 1 - Math.pow(1 - progress, 3.2);
  const alpha = Math.max(0, 1 - progress);
  const ox = burst.originX;
  const oy = burst.originY;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (dt < 0.18) {
    const flash = 1 - dt / 0.18;
    const grad = ctx.createRadialGradient(ox, oy, 2, ox, oy, 170 * (1 - flash * 0.4));
    grad.addColorStop(0, `rgba(255, 255, 255, ${(flash * 0.95).toFixed(2)})`);
    grad.addColorStop(0.38, `rgba(192, 132, 252, ${(flash * 0.65).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ox, oy, 175, 0, Math.PI * 2);
    ctx.fill();
  }

  const crackGrow = Math.min(1, dt / 0.14);
  const crackAlpha = Math.max(0, 1 - progress * 1.35);
  if (crackAlpha > 0.02) {
    ctx.lineJoin = 'miter';
    for (let c = 0; c < CRACK_COUNT; c++) {
      const ang = burst.crackAngle[c] ?? 0;
      const len = (burst.crackLen[c] ?? 140) * crackGrow;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const perpX = -sinA;
      const perpY = cosA;
      const j1 = (c % 2 === 0 ? 1 : -1) * 14;
      const j2 = (c % 2 === 0 ? -1 : 1) * 18;
      const x1 = ox + cosA * len * 0.36 + perpX * j1;
      const y1 = oy + sinA * len * 0.36 + perpY * j1;
      const x2 = ox + cosA * len * 0.72 + perpX * j2;
      const y2 = oy + sinA * len * 0.72 + perpY * j2;
      const x3 = ox + cosA * len;
      const y3 = oy + sinA * len;

      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);

      ctx.globalAlpha = crackAlpha * 0.55;
      ctx.strokeStyle = c % 2 === 0 ? palette[0] : palette[3];
      ctx.lineWidth = 4.2;
      ctx.stroke();

      ctx.globalAlpha = crackAlpha * 0.96;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }
  }

  for (let ring = 0; ring < 2; ring++) {
    const r = (ring === 0 ? 270 : 195) * easeOut + 10;
    ctx.globalAlpha = alpha * (ring === 0 ? 0.68 : 0.85);
    ctx.strokeStyle = ring === 0 ? palette[3] : '#ffffff';
    ctx.lineWidth = (ring === 0 ? 3.8 : 2.0) * (1 - progress * 0.75);
    ctx.beginPath();
    ctx.arc(ox + (ring === 0 ? 3 : -2), oy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < SHARD_COUNT; i++) {
    const dist = (burst.speed[i] ?? 180) * easeOut;
    const px = ox + (burst.dirX[i] ?? 0) * dist;
    const py = oy + (burst.dirY[i] ?? 0) * dist;
    const sz = (burst.size[i] ?? 10) * (1 - progress * 0.45);
    const rot = (burst.spin[i] ?? 3) * dt + i;
    const color = palette[(burst.colorIdx[i] ?? 0) % 4] ?? '#c084fc';

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.55, sz * 0.62);
    ctx.lineTo(-sz * 0.85, -sz * 0.28);
    ctx.lineTo(sz * 0.2, -sz * 0.7);
    ctx.closePath();

    ctx.globalAlpha = alpha * 0.42;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
