/**
 * 魔幻星空鯨魚 — 自然生物游動物理、法線受光與零 GC 透視投影引擎
 * 拆檔瘦身後嚴格 <= 220 行（0 ESLint warning），re-export 幾何建構器維持既有匯入相容。
 */
import { MAX_CONSTELLATION_EDGES, MAX_WHALE_POINTS, type WhaleVisualConfig } from './whaleConfig';
import {
  buildWhaleGeometry,
  POINT_KIND_BODY,
  POINT_KIND_EYE,
  POINT_KIND_FLUKE,
  POINT_KIND_INNER_STAR,
  POINT_KIND_PECTORAL,
  POINT_KIND_WAKE_DUST,
  sampleWhaleProfile,
  type WhaleGeometry,
} from './whaleGeometryBuilder';

export {
  buildWhaleGeometry,
  POINT_KIND_BODY,
  POINT_KIND_EYE,
  POINT_KIND_FLUKE,
  POINT_KIND_INNER_STAR,
  POINT_KIND_PECTORAL,
  POINT_KIND_WAKE_DUST,
  sampleWhaleProfile,
  type WhaleGeometry,
};

export interface WhaleFrameBuffer {
  readonly screenX: Float32Array;
  readonly screenY: Float32Array;
  readonly worldX: Float32Array;
  readonly worldY: Float32Array;
  readonly depth: Float32Array;
  readonly scale: Float32Array;
  readonly alpha: Float32Array;
  readonly twinkle: Float32Array;
  readonly quadDepth: Float32Array;
  readonly quadShade: Float32Array;
  readonly quadRim: Float32Array;
  readonly quadOrder: Uint16Array;
  readonly constellationPairs: Uint16Array;
  constellationEdgeCount: number;
}

export interface WhaleProjectTransform {
  readonly offsetX?: number;
  readonly offsetY?: number;
  readonly scaleMul?: number;
  readonly rollRad?: number;
}

export function createWhaleFrameBuffer(pointCount: number, quadCount = 260): WhaleFrameBuffer {
  const safeCount = Math.max(1, Math.min(pointCount, MAX_WHALE_POINTS));
  const safeQuads = Math.max(1, quadCount);
  const quadOrder = new Uint16Array(safeQuads);
  for (let i = 0; i < safeQuads; i++) quadOrder[i] = i;
  return {
    screenX: new Float32Array(safeCount),
    screenY: new Float32Array(safeCount),
    worldX: new Float32Array(safeCount),
    worldY: new Float32Array(safeCount),
    depth: new Float32Array(safeCount),
    scale: new Float32Array(safeCount),
    alpha: new Float32Array(safeCount),
    twinkle: new Float32Array(safeCount),
    quadDepth: new Float32Array(safeQuads),
    quadShade: new Float32Array(safeQuads),
    quadRim: new Float32Array(safeQuads),
    quadOrder,
    constellationPairs: new Uint16Array(MAX_CONSTELLATION_EDGES * 2),
    constellationEdgeCount: 0,
  };
}

function sortQuadsAndComputeLighting(geo: WhaleGeometry, buf: WhaleFrameBuffer): void {
  const qCount = Math.min(geo.quadCount, buf.quadOrder.length);
  for (let q = 0; q < qCount; q++) {
    const a = geo.quadIndices[q * 4] ?? 0;
    const b = geo.quadIndices[q * 4 + 1] ?? 0;
    const c = geo.quadIndices[q * 4 + 2] ?? 0;
    const d = geo.quadIndices[q * 4 + 3] ?? 0;
    const zA = buf.depth[a] ?? 0;
    const zB = buf.depth[b] ?? 0;
    const zC = buf.depth[c] ?? 0;
    const zD = buf.depth[d] ?? 0;
    buf.quadDepth[q] = (zA + zB + zC + zD) * 0.25;

    const ux = (buf.worldX[b] ?? 0) - (buf.worldX[a] ?? 0);
    const uy = (buf.worldY[b] ?? 0) - (buf.worldY[a] ?? 0);
    const uz = zB - zA;
    const vx = (buf.worldX[d] ?? 0) - (buf.worldX[a] ?? 0);
    const vy = (buf.worldY[d] ?? 0) - (buf.worldY[a] ?? 0);
    const vz = zD - zA;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    const absNz = Math.abs(nz / len);
    const lightDot = Math.max(0, (ny / len) * 0.72 + absNz * 0.52 - (nx / len) * 0.22);

    buf.quadShade[q] = Math.max(0.06, Math.min(1, 0.14 + lightDot * 0.86));
    buf.quadRim[q] = Math.pow(Math.max(0, 1 - absNz), 2.0);
    buf.quadOrder[q] = q;
  }

  for (let i = 1; i < qCount; i++) {
    const key = buf.quadOrder[i] ?? 0;
    const keyDepth = buf.quadDepth[key] ?? 0;
    let j = i - 1;
    while (j >= 0 && (buf.quadDepth[buf.quadOrder[j] ?? 0] ?? 0) > keyDepth) {
      buf.quadOrder[j + 1] = buf.quadOrder[j] ?? 0;
      j--;
    }
    buf.quadOrder[j + 1] = key;
  }
}

export function projectWhaleFrame(
  geo: WhaleGeometry,
  config: WhaleVisualConfig,
  buf: WhaleFrameBuffer,
  timeSec: number,
  yawOffsetRad: number,
  pitchOffsetRad: number,
  width: number,
  height: number,
  transform?: WhaleProjectTransform,
): void {
  const safeW = Math.max(1, Number.isFinite(width) ? width : 420);
  const safeH = Math.max(1, Number.isFinite(height) ? height : 240);
  const cx = safeW * 0.52 + (transform?.offsetX ?? 0);
  const cy = safeH * 0.52 + (transform?.offsetY ?? 0);
  const focal = Math.min(safeW, safeH) * 1.48 * (transform?.scaleMul ?? 1);

  const yaw = config.motion.baseYawRad + (Number.isFinite(yawOffsetRad) ? yawOffsetRad : 0);
  const pitch = config.motion.basePitchRad + (Number.isFinite(pitchOffsetRad) ? pitchOffsetRad : 0) + Math.sin(timeSec * 0.55) * 0.032;
  const roll = (transform?.rollRad ?? 0) + Math.sin(timeSec * 0.75) * 0.045;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);

  const { waveFreq, waveSpatialFreq, headAmp, tailAmp } = config.motion;
  const { cameraDist } = config.geometry;
  const { twinkleSpeed } = config.starfield;
  const fadePower = config.emboss.depthFadePower;

  for (let i = 0; i < geo.pointCount; i++) {
    let x = geo.baseX[i] ?? 0;
    let y = geo.baseY[i] ?? 0;
    let z = geo.baseZ[i] ?? 0;
    const u = geo.spineU[i] ?? 0;
    const k = geo.kind[i] ?? 0;
    const ph = geo.phase[i] ?? 0;

    let wakeFade = 1;
    if (k === POINT_KIND_WAKE_DUST) {
      const drift = (ph + timeSec * 0.13) % 1;
      const tailWave = tailAmp * Math.sin(waveSpatialFreq - timeSec * waveFreq);
      x -= drift * 0.95;
      y += tailWave * (1 - drift * 0.45) + Math.sin(drift * 5 + ph * 6) * 0.035;
      wakeFade = Math.sin(drift * Math.PI);
    } else {
      // 真實鯨魚物理：前半身 (u < 0.28) 穩重滑行，腰部到尾柄連續流暢推進
      const flexU = Math.max(0, (u - 0.28) / 0.82);
      const amp = headAmp * (1 - Math.min(1, flexU)) + tailAmp * flexU * flexU;
      // 尾鰭相位從根部 (u=1) 連續無縫延伸到尾尖，絕不在根部跳變斷裂
      const extraTipLag = k === POINT_KIND_FLUKE ? -Math.max(0, u - 1.0) * 1.35 : 0;
      const wavePhase = u * waveSpatialFreq - timeSec * waveFreq + extraTipLag;
      y += amp * Math.sin(wavePhase);
      z += amp * 0.08 * Math.cos(wavePhase * 0.7);
      if (k === POINT_KIND_PECTORAL) {
        y += Math.sin(timeSec * waveFreq * 0.65 + ph * 0.4) * 0.028;
      }
      // 身體在水中輕微上下浮沉（Heave）
      y += Math.sin(timeSec * waveFreq * 0.5) * 0.025;
    }

    const rry = y * cosR - z * sinR;
    const rrz = y * sinR + z * cosR;
    const rx = x * cosY - rrz * sinY;
    const rz0 = x * sinY + rrz * cosY;
    const ry = rry * cosP - rz0 * sinP;
    const rz = rry * sinP + rz0 * cosP;

    const denom = Math.max(cameraDist - rz, 0.25);
    const inv = 1 / denom;
    const depthNorm = Math.max(0.08, Math.min(1, (rz + 1.5) / 3.0));

    buf.worldX[i] = rx;
    buf.worldY[i] = ry;
    buf.screenX[i] = cx + rx * focal * inv;
    buf.screenY[i] = cy - ry * focal * inv;
    buf.depth[i] = rz;
    buf.scale[i] = focal * inv;
    buf.alpha[i] = Math.pow(depthNorm, fadePower) * wakeFade;
    buf.twinkle[i] = 0.5 + 0.5 * Math.sin(timeSec * twinkleSpeed + ph * 3.1);
  }

  let edgeCount = 0;
  const maxEdges = Math.min(config.starfield.maxConstellationEdges, MAX_CONSTELLATION_EDGES);
  const maxDistSq = config.starfield.maxConstellationDist * config.starfield.maxConstellationDist;
  for (let a = geo.innerStarStart; a < geo.innerStarEnd && edgeCount < maxEdges; a++) {
    for (let b = a + 1; b < geo.innerStarEnd && edgeCount < maxEdges; b++) {
      const dx = (buf.screenX[a] ?? 0) - (buf.screenX[b] ?? 0);
      const dy = (buf.screenY[a] ?? 0) - (buf.screenY[b] ?? 0);
      if (dx * dx + dy * dy <= maxDistSq) {
        buf.constellationPairs[edgeCount * 2] = a;
        buf.constellationPairs[edgeCount * 2 + 1] = b;
        edgeCount++;
      }
    }
  }
  buf.constellationEdgeCount = edgeCount;
  sortQuadsAndComputeLighting(geo, buf);
}
