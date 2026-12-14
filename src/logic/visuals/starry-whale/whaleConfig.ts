/**
 * 鋼印質感・3D 星空鯨魚 — 集中可調參設定檔
 * 所有幾何比例、游動頻率、星點密度、鋼印線條與雙主題配色集中於此，方便後續微調。
 */

export const MAX_WHALE_POINTS = 450;
export const MAX_CONSTELLATION_EDGES = 36;

export type WhaleThemeMode = 'light' | 'dark';

export type WhaleLoopState =
  | { readonly kind: 'static-reduced-motion' }
  | { readonly kind: 'running' }
  | { readonly kind: 'paused'; readonly reason: 'offscreen' | 'hidden' };

export interface WhaleThemePalette {
  /** 背景上緣底色 */
  readonly backgroundTop: string;
  /** 背景下緣底色 */
  readonly backgroundBottom: string;
  /** 中央柔和徑向微光 */
  readonly radialGlow: string;
  /** 鋼印細肋與輪廓主線色 */
  readonly ribStroke: string;
  /** 鋼印立體高光偏移線色 */
  readonly embossHighlight: string;
  /** 鋼印內凹陰影偏移線色 */
  readonly embossShadow: string;
  /** 體內星點核心色 */
  readonly starCore: string;
  /** 尾流星塵與點綴星光色 */
  readonly starAccent: string;
  /** 體內星座細連線色 */
  readonly constellationLine: string;
  /** 鯨魚皮：受光背脊色（RGB） */
  readonly skinLitRgb: readonly [number, number, number];
  /** 鯨魚皮：極光中段紫藍過渡色（RGB） */
  readonly skinMidRgb: readonly [number, number, number];
  /** 鯨魚皮：深海腹面陰影色（RGB） */
  readonly skinShadowRgb: readonly [number, number, number];
  /** 鯨魚皮基礎不透明度（0~1） */
  readonly skinAlpha: number;
  /** 鯨魚皮邊緣菲涅爾魔幻光暈色 */
  readonly rimGlow: string;
  /** 四色流星與背景星系 [紫, 金, 白金, 靛藍] */
  readonly meteorPalette: readonly [string, string, string, string];
}

export interface WhaleVisualConfig {
  readonly geometry: {
    /** 沿脊線分段數（越多越平滑，需受總點數 <= 450 約束） */
    readonly spineSegments: number;
    /** 每個截面橢圓的取樣點數 */
    readonly ringPoints: number;
    /** 單側胸鰭點數（左右對稱共 2 倍） */
    readonly pectoralPointsPerSide: number;
    /** 水平尾鰭新月雙葉總點數 */
    readonly flukePoints: number;
    /** 鯨魚 3D 模型基準身長 */
    readonly bodyLength: number;
    /** 透視相機距離（越大透視畸變越小） */
    readonly cameraDist: number;
  };
  readonly motion: {
    /** 游動行進正弦波角頻率（rad/s） */
    readonly waveFreq: number;
    /** 沿脊線空間波數（控制全身呈現幾個波長） */
    readonly waveSpatialFreq: number;
    /** 頭部微幅擺動振幅 */
    readonly headAmp: number;
    /** 尾部漸強擺動振幅 */
    readonly tailAmp: number;
    /** 3D 預設俯仰傾角（弧度） */
    readonly basePitchRad: number;
    /** 3D 預設偏航角度（弧度，呈優雅 3/4 側面） */
    readonly baseYawRad: number;
    /** 滑鼠視差最大偏轉角度（弧度） */
    readonly parallaxMaxRad: number;
    /** 滑鼠視差平滑插值係數（0~1，越小越柔緩） */
    readonly parallaxLerp: number;
  };
  readonly starfield: {
    /** 鯨魚體腔內星點數量 */
    readonly innerStarCount: number;
    /** 尾後方循環飄散的星塵數量 */
    readonly wakeDustCount: number;
    /** 星點閃爍角頻率 */
    readonly twinkleSpeed: number;
    /** 星座細連線最大螢幕距離（px） */
    readonly maxConstellationDist: number;
    /** 星座細連線數量上限（避免畫面雜亂） */
    readonly maxConstellationEdges: number;
  };
  readonly emboss: {
    /** 鋼印輪廓與細肋線條基準粗細（px） */
    readonly lineWidth: number;
    /** 鋼印金屬高光透明度（0~1） */
    readonly highlightAlpha: number;
    /** 鋼印內凹陰影透明度（0~1） */
    readonly shadowAlpha: number;
    /** 景深透明度衰減指數（越大前後層次越分明） */
    readonly depthFadePower: number;
  };
  readonly themes: Readonly<Record<WhaleThemeMode, WhaleThemePalette>>;
}

export interface WhaleConfigOverride {
  readonly geometry?: Partial<WhaleVisualConfig['geometry']>;
  readonly motion?: Partial<WhaleVisualConfig['motion']>;
  readonly starfield?: Partial<WhaleVisualConfig['starfield']>;
  readonly emboss?: Partial<WhaleVisualConfig['emboss']>;
}

export const DEFAULT_WHALE_CONFIG: WhaleVisualConfig = {
  geometry: {
    spineSegments: 22,
    ringPoints: 10,
    pectoralPointsPerSide: 22,
    flukePoints: 40,
    bodyLength: 2.35,
    cameraDist: 3.45,
  },
  motion: {
    waveFreq: 1.45,
    waveSpatialFreq: 3.4,
    headAmp: 0.014,
    tailAmp: 0.19,
    basePitchRad: 0.2,
    baseYawRad: -0.34,
    parallaxMaxRad: 0.28,
    parallaxLerp: 0.06,
  },
  starfield: {
    innerStarCount: 48,
    wakeDustCount: 52,
    twinkleSpeed: 2.4,
    maxConstellationDist: 44,
    maxConstellationEdges: 24,
  },
  emboss: {
    lineWidth: 0.95,
    highlightAlpha: 0.55,
    shadowAlpha: 0.38,
    depthFadePower: 1.35,
  },
  themes: {
    light: {
      backgroundTop: '#161b42',
      backgroundBottom: '#352669',
      radialGlow: 'rgba(251, 191, 36, 0.18)',
      ribStroke: 'rgba(254, 243, 199, 0.22)',
      embossHighlight: 'rgba(255, 255, 255, 0.42)',
      embossShadow: 'rgba(30, 27, 75, 0.28)',
      starCore: '#fef9c3',
      starAccent: '#e9d5ff',
      constellationLine: 'rgba(254, 243, 199, 0.28)',
      skinLitRgb: [139, 156, 232],
      skinMidRgb: [76, 68, 168],
      skinShadowRgb: [28, 25, 76],
      skinAlpha: 0.94,
      rimGlow: 'rgba(254, 240, 138, 0.52)',
      meteorPalette: ['#c084fc', '#fbbf24', '#fef3c7', '#818cf8'],
    },
    dark: {
      backgroundTop: '#06091e',
      backgroundBottom: '#211548',
      radialGlow: 'rgba(168, 85, 247, 0.26)',
      ribStroke: 'rgba(216, 180, 254, 0.2)',
      embossHighlight: 'rgba(254, 243, 199, 0.45)',
      embossShadow: 'rgba(15, 10, 42, 0.35)',
      starCore: '#fffbeb',
      starAccent: '#c4b5fd',
      constellationLine: 'rgba(253, 230, 138, 0.26)',
      skinLitRgb: [129, 140, 248],
      skinMidRgb: [67, 56, 158],
      skinShadowRgb: [14, 15, 48],
      skinAlpha: 0.96,
      rimGlow: 'rgba(253, 224, 71, 0.45)',
      meteorPalette: ['#c084fc', '#fbbf24', '#fffbeb', '#60a5fa'],
    },
  },
};

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampFloat(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/** 安全合併局部覆寫參數，並強制鎖死總點數 <= MAX_WHALE_POINTS */
export function mergeWhaleConfig(override?: WhaleConfigOverride): WhaleVisualConfig {
  if (!override) return DEFAULT_WHALE_CONFIG;
  const g = { ...DEFAULT_WHALE_CONFIG.geometry, ...override.geometry };
  const m = { ...DEFAULT_WHALE_CONFIG.motion, ...override.motion };
  const s = { ...DEFAULT_WHALE_CONFIG.starfield, ...override.starfield };
  const e = { ...DEFAULT_WHALE_CONFIG.emboss, ...override.emboss };

  const spineSegments = clampInt(g.spineSegments, 10, 26);
  const ringPoints = clampInt(g.ringPoints, 6, 12);
  const pectoralPointsPerSide = clampInt(g.pectoralPointsPerSide, 8, 26);
  const flukePoints = clampInt(g.flukePoints, 12, 46);
  const bodyPoints = spineSegments * ringPoints + pectoralPointsPerSide * 2 + flukePoints;
  const remaining = Math.max(0, MAX_WHALE_POINTS - bodyPoints);
  const innerStarCount = clampInt(s.innerStarCount, 0, Math.min(64, remaining));
  const wakeDustCount = clampInt(s.wakeDustCount, 0, Math.max(0, remaining - innerStarCount));

  return {
    geometry: {
      spineSegments,
      ringPoints,
      pectoralPointsPerSide,
      flukePoints,
      bodyLength: clampFloat(g.bodyLength, 1.4, 3.2),
      cameraDist: clampFloat(g.cameraDist, 2.2, 6.0),
    },
    motion: {
      waveFreq: clampFloat(m.waveFreq, 0.2, 5.0),
      waveSpatialFreq: clampFloat(m.waveSpatialFreq, 1.0, 8.0),
      headAmp: clampFloat(m.headAmp, 0, 0.12),
      tailAmp: clampFloat(m.tailAmp, 0.04, 0.42),
      basePitchRad: clampFloat(m.basePitchRad, -1.2, 1.2),
      baseYawRad: clampFloat(m.baseYawRad, -Math.PI, Math.PI),
      parallaxMaxRad: clampFloat(m.parallaxMaxRad, 0, 0.75),
      parallaxLerp: clampFloat(m.parallaxLerp, 0.02, 0.4),
    },
    starfield: {
      innerStarCount,
      wakeDustCount,
      twinkleSpeed: clampFloat(s.twinkleSpeed, 0.4, 6.0),
      maxConstellationDist: clampFloat(s.maxConstellationDist, 12, 90),
      maxConstellationEdges: clampInt(s.maxConstellationEdges, 0, MAX_CONSTELLATION_EDGES),
    },
    emboss: {
      lineWidth: clampFloat(e.lineWidth, 0.4, 2.2),
      highlightAlpha: clampFloat(e.highlightAlpha, 0, 1),
      shadowAlpha: clampFloat(e.shadowAlpha, 0, 1),
      depthFadePower: clampFloat(e.depthFadePower, 0.5, 3.0),
    },
    themes: DEFAULT_WHALE_CONFIG.themes,
  };
}
