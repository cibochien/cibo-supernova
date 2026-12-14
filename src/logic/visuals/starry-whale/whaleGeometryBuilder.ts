/**
 * 魔幻星空鯨魚 — 純 3D 幾何建模器（獨立拆檔，防止單檔過長）
 * 包含：無縫鯨吻封口軀幹、喉腹褶溝標記、雙側真實眼位、胸鰭、尾鰭、體表星點與尾流星塵。
 */
import { MAX_WHALE_POINTS, type WhaleVisualConfig } from './whaleConfig';

export const POINT_KIND_BODY = 0;
export const POINT_KIND_PECTORAL = 1;
export const POINT_KIND_FLUKE = 2;
export const POINT_KIND_INNER_STAR = 3;
export const POINT_KIND_WAKE_DUST = 4;
export const POINT_KIND_EYE = 5;

export interface WhaleGeometry {
  readonly pointCount: number;
  readonly baseX: Float32Array;
  readonly baseY: Float32Array;
  readonly baseZ: Float32Array;
  readonly spineU: Float32Array;
  readonly ringTheta: Float32Array;
  readonly kind: Uint8Array;
  readonly phase: Float32Array;
  readonly edgePairs: Uint16Array;
  readonly edgeCount: number;
  readonly quadIndices: Uint16Array;
  /** 每個四邊形面片所屬的脊線 u 與圓周角 theta（供繪製喉腹褶溝與流動星空紋路） */
  readonly quadU: Float32Array;
  readonly quadTheta: Float32Array;
  readonly quadCount: number;
  readonly leftEyeIndex: number;
  readonly rightEyeIndex: number;
  readonly innerStarStart: number;
  readonly innerStarEnd: number;
}

export function deterministicHash(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** 真實座頭鯨輪廓：圓潤封口鯨吻 → 飽滿胸腹 → 纖細收束尾柄 */
export function sampleWhaleProfile(u: number): {
  readonly radiusZ: number;
  readonly radiusY: number;
  readonly spineY: number;
} {
  const c = Math.max(0, Math.min(1, u));
  if (c <= 0.001) return { radiusZ: 0.008, radiusY: 0.008, spineY: 0.008 };
  const headBulge = c < 0.24
    ? Math.pow(Math.sin((c / 0.24) * (Math.PI / 2)), 0.56)
    : Math.pow(Math.max(0, 1 - (c - 0.24) / 0.76), 1.32);

  const radiusZ = 0.026 + 0.305 * headBulge;
  const radiusY = 0.024 + 0.265 * headBulge;
  const dorsalRidge = c > 0.58 && c < 0.7
    ? 0.042 * Math.sin(((c - 0.58) / 0.12) * Math.PI)
    : 0;
  const spineY = 0.064 * Math.sin(c * Math.PI * 1.1) - 0.038 * c + dorsalRidge;
  return { radiusZ, radiusY, spineY };
}

interface BuildCursor {
  pointIdx: number;
  edgeList: number[];
  quadList: number[];
  quadUList: number[];
  quadThetaList: number[];
}

function appendBodyMesh(
  config: WhaleVisualConfig,
  arrays: {
    baseX: Float32Array;
    baseY: Float32Array;
    baseZ: Float32Array;
    spineU: Float32Array;
    ringTheta: Float32Array;
    kind: Uint8Array;
    phase: Float32Array;
  },
  cursor: BuildCursor,
): void {
  const { spineSegments, ringPoints, bodyLength } = config.geometry;
  const start = cursor.pointIdx;

  for (let s = 0; s < spineSegments; s++) {
    const u = s / Math.max(1, spineSegments - 1);
    const { radiusZ, radiusY, spineY } = sampleWhaleProfile(u);
    const x = (0.5 - u) * bodyLength;

    for (let r = 0; r < ringPoints; r++) {
      const theta = (r / ringPoints) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const bellyFlatten = sinT < 0 ? 0.84 : 1.05;
      const idx = cursor.pointIdx++;
      arrays.baseX[idx] = x;
      arrays.baseY[idx] = spineY + sinT * radiusY * bellyFlatten;
      arrays.baseZ[idx] = cosT * radiusZ;
      arrays.spineU[idx] = u;
      arrays.ringTheta[idx] = theta;
      arrays.kind[idx] = POINT_KIND_BODY;
      arrays.phase[idx] = u * 6.28 + theta;

      const nextR = (r + 1) % ringPoints;
      if (s > 0) {
        const prevRing = start + (s - 1) * ringPoints;
        const currRing = start + s * ringPoints;
        cursor.quadList.push(prevRing + r, prevRing + nextR, currRing + nextR, currRing + r);
        cursor.quadUList.push(u);
        cursor.quadThetaList.push(theta);
        if (r === 0 || r === Math.floor(ringPoints / 2)) {
          cursor.edgeList.push(prevRing + r, idx);
        }
      }
    }
  }
}

function appendFinsAndFlukes(
  config: WhaleVisualConfig,
  arrays: {
    baseX: Float32Array;
    baseY: Float32Array;
    baseZ: Float32Array;
    spineU: Float32Array;
    ringTheta: Float32Array;
    kind: Uint8Array;
    phase: Float32Array;
  },
  cursor: BuildCursor,
): void {
  const perSide = config.geometry.pectoralPointsPerSide;
  const halfLen = config.geometry.bodyLength * 0.5;
  const cols = Math.max(3, Math.floor(perSide / 2));

  for (const side of [-1, 1] as const) {
    const finStart = cursor.pointIdx;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < cols; col++) {
        if (cursor.pointIdx - finStart >= perSide) break;
        const t = col / Math.max(1, cols - 1);
        const chord = row === 0 ? 0.0 : 0.16 * (1 - t * 0.72);
        const u = 0.25 + t * 0.2 + chord * 0.35;
        const idx = cursor.pointIdx++;
        arrays.baseX[idx] = halfLen - u * config.geometry.bodyLength;
        arrays.baseY[idx] = -0.11 - t * 0.26 + Math.sin(t * Math.PI) * 0.045;
        arrays.baseZ[idx] = side * (0.2 + t * 0.48);
        arrays.spineU[idx] = u;
        arrays.ringTheta[idx] = 0.6;
        arrays.kind[idx] = POINT_KIND_PECTORAL;
        arrays.phase[idx] = t * 5.0 + side;
        if (col > 0 && row === 0) cursor.edgeList.push(idx - 1, idx);
      }
    }
    const trailStart = finStart + cols;
    const trailCount = Math.min(cols, cursor.pointIdx - trailStart);
    for (let col = 0; col < trailCount - 1; col++) {
      cursor.quadList.push(finStart + col, finStart + col + 1, trailStart + col + 1, trailStart + col);
      cursor.quadUList.push(0.32 + col * 0.03);
      cursor.quadThetaList.push(0.8);
    }
  }

  const half = Math.max(4, Math.floor(config.geometry.flukePoints / 2));
  const tailX = -halfLen;
  const tailY = sampleWhaleProfile(1).spineY;
  const spanPts = Math.max(3, Math.floor(half / 2));
  const trailPts = half - spanPts;

  for (const side of [-1, 1] as const) {
    const leadStart = cursor.pointIdx;
    for (let i = 0; i < spanPts; i++) {
      const t = i / Math.max(1, spanPts - 1);
      const idx = cursor.pointIdx++;
      // 前緣根部 (t=0) 微微嵌入尾柄末端，確保擺尾時 100% 無縫銜接不斷裂
      arrays.baseX[idx] = tailX + 0.055 * (1 - t) - Math.pow(t, 1.32) * 0.34;
      arrays.baseY[idx] = tailY + Math.sin(t * Math.PI) * 0.024;
      arrays.baseZ[idx] = side * (t * 0.58);
      arrays.spineU[idx] = 0.97 + t * 0.14;
      arrays.ringTheta[idx] = 1.5;
      arrays.kind[idx] = POINT_KIND_FLUKE;
      arrays.phase[idx] = t * 4.2;
      if (i > 0) cursor.edgeList.push(idx - 1, idx);
    }
    const trailStart = cursor.pointIdx;
    for (let i = 0; i < trailPts; i++) {
      const t = i / Math.max(1, trailPts - 1);
      const notch = Math.sin(t * Math.PI) * 0.085;
      const idx = cursor.pointIdx++;
      arrays.baseX[idx] = tailX - 0.12 - t * 0.24 + notch;
      arrays.baseY[idx] = tailY - 0.004;
      arrays.baseZ[idx] = side * (t * 0.55);
      arrays.spineU[idx] = 1.0 + t * 0.15;
      arrays.ringTheta[idx] = 1.5;
      arrays.kind[idx] = POINT_KIND_FLUKE;
      arrays.phase[idx] = t * 4.2 + 1.1;
    }
    const pairs = Math.min(spanPts, trailPts);
    for (let i = 0; i < pairs - 1; i++) {
      cursor.quadList.push(leadStart + i, leadStart + i + 1, trailStart + i + 1, trailStart + i);
      cursor.quadUList.push(1.0);
      cursor.quadThetaList.push(1.5);
    }
  }
}

export function buildWhaleGeometry(config: WhaleVisualConfig): WhaleGeometry {
  const arrays = {
    baseX: new Float32Array(MAX_WHALE_POINTS),
    baseY: new Float32Array(MAX_WHALE_POINTS),
    baseZ: new Float32Array(MAX_WHALE_POINTS),
    spineU: new Float32Array(MAX_WHALE_POINTS),
    ringTheta: new Float32Array(MAX_WHALE_POINTS),
    kind: new Uint8Array(MAX_WHALE_POINTS),
    phase: new Float32Array(MAX_WHALE_POINTS),
  };
  const cursor: BuildCursor = {
    pointIdx: 0,
    edgeList: [],
    quadList: [],
    quadUList: [],
    quadThetaList: [],
  };

  appendBodyMesh(config, arrays, cursor);
  appendFinsAndFlukes(config, arrays, cursor);

  // 左右真實眼位（位於頭頰兩側 u=0.165，嘴線略上方）
  const eyeU = 0.165;
  const eyeProf = sampleWhaleProfile(eyeU);
  const eyeX = (0.5 - eyeU) * config.geometry.bodyLength;
  const eyeY = eyeProf.spineY - eyeProf.radiusY * 0.12;
  const eyeZ = eyeProf.radiusZ * 1.03;

  const leftEyeIndex = cursor.pointIdx < MAX_WHALE_POINTS ? cursor.pointIdx++ : 0;
  arrays.baseX[leftEyeIndex] = eyeX;
  arrays.baseY[leftEyeIndex] = eyeY;
  arrays.baseZ[leftEyeIndex] = eyeZ;
  arrays.spineU[leftEyeIndex] = eyeU;
  arrays.kind[leftEyeIndex] = POINT_KIND_EYE;

  const rightEyeIndex = cursor.pointIdx < MAX_WHALE_POINTS ? cursor.pointIdx++ : 0;
  arrays.baseX[rightEyeIndex] = eyeX;
  arrays.baseY[rightEyeIndex] = eyeY;
  arrays.baseZ[rightEyeIndex] = -eyeZ;
  arrays.spineU[rightEyeIndex] = eyeU;
  arrays.kind[rightEyeIndex] = POINT_KIND_EYE;

  // 體表流動星點與尾流星塵
  const innerStarStart = cursor.pointIdx;
  const { bodyLength } = config.geometry;
  for (let i = 0; i < config.starfield.innerStarCount && cursor.pointIdx < MAX_WHALE_POINTS; i++) {
    const u = 0.08 + deterministicHash(i * 3 + 1) * 0.82;
    const angle = deterministicHash(i * 3 + 2) * Math.PI * 2;
    const radial = 0.98 + deterministicHash(i * 3 + 3) * 0.05;
    const prof = sampleWhaleProfile(u);
    const idx = cursor.pointIdx++;
    arrays.baseX[idx] = (0.5 - u) * bodyLength;
    arrays.baseY[idx] = prof.spineY + Math.sin(angle) * prof.radiusY * radial;
    arrays.baseZ[idx] = Math.cos(angle) * prof.radiusZ * radial;
    arrays.spineU[idx] = u;
    arrays.ringTheta[idx] = angle;
    arrays.kind[idx] = POINT_KIND_INNER_STAR;
    arrays.phase[idx] = deterministicHash(i * 7 + 5) * Math.PI * 2;
  }
  const innerStarEnd = cursor.pointIdx;

  for (let i = 0; i < config.starfield.wakeDustCount && cursor.pointIdx < MAX_WHALE_POINTS; i++) {
    const idx = cursor.pointIdx++;
    arrays.baseX[idx] = -bodyLength * 0.54 - deterministicHash(i * 5 + 11) * 1.25;
    arrays.baseY[idx] = (deterministicHash(i * 5 + 13) - 0.5) * 0.52;
    arrays.baseZ[idx] = (deterministicHash(i * 5 + 17) - 0.5) * 0.68;
    arrays.spineU[idx] = 1.0;
    arrays.kind[idx] = POINT_KIND_WAKE_DUST;
    arrays.phase[idx] = deterministicHash(i * 5 + 19);
  }

  const count = Math.min(cursor.pointIdx, MAX_WHALE_POINTS);
  return {
    pointCount: count,
    baseX: arrays.baseX.subarray(0, count),
    baseY: arrays.baseY.subarray(0, count),
    baseZ: arrays.baseZ.subarray(0, count),
    spineU: arrays.spineU.subarray(0, count),
    ringTheta: arrays.ringTheta.subarray(0, count),
    kind: arrays.kind.subarray(0, count),
    phase: arrays.phase.subarray(0, count),
    edgePairs: new Uint16Array(cursor.edgeList),
    edgeCount: Math.floor(cursor.edgeList.length / 2),
    quadIndices: new Uint16Array(cursor.quadList),
    quadU: new Float32Array(cursor.quadUList),
    quadTheta: new Float32Array(cursor.quadThetaList),
    quadCount: Math.floor(cursor.quadList.length / 4),
    leftEyeIndex,
    rightEyeIndex,
    innerStarStart,
    innerStarEnd,
  };
}
