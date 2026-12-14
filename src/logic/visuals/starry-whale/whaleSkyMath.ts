/**
 * 《你的名字》風格魔幻星空與高密度四色流星雨 — 純數學零 GC 引擎
 * 支援紫色、金色、白金色、靛藍色 4 色系流星群與 72 顆背景星海。
 */

export const WHALE_METEOR_COUNT = 18;
export const WHALE_BG_STAR_COUNT = 72;
export const WHALE_FISH_COUNT = 14;

/** 0=夢幻紫、1=暖金色、2=白金色、3=靛藍色 */
export type MeteorColorIndex = 0 | 1 | 2 | 3;

export interface WhaleSkyBuffer {
  readonly bgStarX: Float32Array;
  readonly bgStarY: Float32Array;
  readonly bgStarSize: Float32Array;
  readonly bgStarPhase: Float32Array;
  readonly bgStarColorIdx: Uint8Array;
  readonly meteorHeadX: Float32Array;
  readonly meteorHeadY: Float32Array;
  readonly meteorTailX: Float32Array;
  readonly meteorTailY: Float32Array;
  readonly meteorAlpha: Float32Array;
  readonly meteorWidth: Float32Array;
  readonly meteorColorIdx: Uint8Array;
  readonly fishX: Float32Array;
  readonly fishY: Float32Array;
  readonly fishAngle: Float32Array;
  readonly fishSize: Float32Array;
  readonly fishPhase: Float32Array;
  readonly fishAlpha: Float32Array;
  readonly fishColorIdx: Uint8Array;
}

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** 預先配置背景星海與 18 顆四色流星緩衝（初始化一次，rAF 零 GC） */
export function createWhaleSkyBuffer(): WhaleSkyBuffer {
  const bgStarX = new Float32Array(WHALE_BG_STAR_COUNT);
  const bgStarY = new Float32Array(WHALE_BG_STAR_COUNT);
  const bgStarSize = new Float32Array(WHALE_BG_STAR_COUNT);
  const bgStarPhase = new Float32Array(WHALE_BG_STAR_COUNT);
  const bgStarColorIdx = new Uint8Array(WHALE_BG_STAR_COUNT);

  for (let i = 0; i < WHALE_BG_STAR_COUNT; i++) {
    bgStarX[i] = hash01(i * 7 + 1);
    bgStarY[i] = hash01(i * 7 + 2);
    bgStarSize[i] = 0.65 + Math.pow(hash01(i * 7 + 3), 2.2) * 1.9;
    bgStarPhase[i] = hash01(i * 7 + 4) * Math.PI * 2;
    bgStarColorIdx[i] = (i % 4) as MeteorColorIndex;
  }

  const meteorColorIdx = new Uint8Array(WHALE_METEOR_COUNT);
  for (let m = 0; m < WHALE_METEOR_COUNT; m++) {
    meteorColorIdx[m] = (m % 4) as MeteorColorIndex;
  }

  const fishColorIdx = new Uint8Array(WHALE_FISH_COUNT);
  const fishSize = new Float32Array(WHALE_FISH_COUNT);
  const fishPhase = new Float32Array(WHALE_FISH_COUNT);
  for (let f = 0; f < WHALE_FISH_COUNT; f++) {
    fishColorIdx[f] = ((f + 1) % 4) as MeteorColorIndex;
    fishSize[f] = 4.2 + hash01(f * 41 + 3) * 4.4;
    fishPhase[f] = hash01(f * 43 + 9) * Math.PI * 2;
  }

  return {
    bgStarX,
    bgStarY,
    bgStarSize,
    bgStarPhase,
    bgStarColorIdx,
    meteorHeadX: new Float32Array(WHALE_METEOR_COUNT),
    meteorHeadY: new Float32Array(WHALE_METEOR_COUNT),
    meteorTailX: new Float32Array(WHALE_METEOR_COUNT),
    meteorTailY: new Float32Array(WHALE_METEOR_COUNT),
    meteorAlpha: new Float32Array(WHALE_METEOR_COUNT),
    meteorWidth: new Float32Array(WHALE_METEOR_COUNT),
    meteorColorIdx,
    fishX: new Float32Array(WHALE_FISH_COUNT),
    fishY: new Float32Array(WHALE_FISH_COUNT),
    fishAngle: new Float32Array(WHALE_FISH_COUNT),
    fishSize,
    fishPhase,
    fishAlpha: new Float32Array(WHALE_FISH_COUNT),
    fishColorIdx,
  };
}

/** 原地更新 18 顆四色高密度流星位置與亮度（包含 2 顆彗星級大型主流星） */
export function updateWhaleSkyMeteors(
  sky: WhaleSkyBuffer,
  timeSec: number,
  width: number,
  height: number,
): void {
  const safeW = Math.max(1, Number.isFinite(width) ? width : 420);
  const safeH = Math.max(1, Number.isFinite(height) ? height : 240);
  const span = Math.hypot(safeW, safeH);

  for (let m = 0; m < WHALE_METEOR_COUNT; m++) {
    const isHeroComet = m === 0 || m === 7;
    const speed = isHeroComet
      ? 0.24 + m * 0.01
      : 0.34 + hash01(m * 11 + 3) * 0.32;
    const offset = hash01(m * 13 + 7);
    const cycle = (timeSec * speed + offset) % 1;
    const windowRatio = isHeroComet ? 0.72 : 0.62;
    if (cycle > windowRatio) {
      sky.meteorAlpha[m] = 0;
      continue;
    }

    const t = cycle / windowRatio;
    const startX = safeW * (0.12 + hash01(m * 17 + 1) * 1.05);
    const startY = safeH * (-0.08 + hash01(m * 19 + 5) * 0.68);
    const travel = span * (isHeroComet ? 0.78 : 0.36 + hash01(m * 23 + 2) * 0.34);
    const tailLen = travel * (isHeroComet ? 0.42 : 0.28 + hash01(m * 29 + 9) * 0.14);

    // 經典《你的名字》斜向流星雨角度（右上往左下，微帶弧度感）
    const angleJitter = (hash01(m * 31 + 4) - 0.5) * 0.08;
    const angle = 2.54 + angleJitter;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    const easeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
    const headX = startX + dx * travel * easeT;
    const headY = startY + dy * travel * easeT;

    sky.meteorHeadX[m] = headX;
    sky.meteorHeadY[m] = headY;
    sky.meteorTailX[m] = headX - dx * tailLen;
    sky.meteorTailY[m] = headY - dy * tailLen;
    sky.meteorAlpha[m] = Math.sin(t * Math.PI) * (isHeroComet ? 1.0 : 0.88);
    sky.meteorWidth[m] = isHeroComet ? 2.8 : 1.2 + hash01(m * 37 + 6) * 1.1;
  }

  // 更新 14 條伴游星魚群（2 股自然弧線魚群，依切線轉向＋柔和擺尾）
  for (let f = 0; f < WHALE_FISH_COUNT; f++) {
    const school = f < 7 ? 0 : 1;
    const rank = f % 7;
    const speed = school === 0 ? 0.115 : 0.092;
    const u = (timeSec * speed + rank * 0.048 + school * 0.45) % 1;
    const nextU = (u + 0.008) % 1;
    const bandY = school === 0 ? 0.34 : 0.72;
    const ampY = school === 0 ? 0.13 : 0.1;
    const laneOffset = (hash01(f * 53 + 2) - 0.5) * 0.12;

    const x0 = safeW * (-0.12 + u * 1.24);
    const y0 = safeH * (bandY + laneOffset + Math.sin(u * Math.PI * 2.2 + rank * 0.4) * ampY);
    const x1 = safeW * (-0.12 + nextU * 1.24);
    const y1 = safeH * (bandY + laneOffset + Math.sin(nextU * Math.PI * 2.2 + rank * 0.4) * ampY);

    sky.fishX[f] = x0;
    sky.fishY[f] = y0;
    sky.fishAngle[f] = Math.atan2(y1 - y0, x1 - x0);
    sky.fishAlpha[f] = Math.sin(u * Math.PI) * (0.55 + 0.35 * hash01(f * 59 + 1));
  }
}
