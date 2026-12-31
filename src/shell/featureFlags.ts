export type PerfMode = 'auto' | 'lite' | 'balanced' | 'high' | 'ultra';
export type ResolvedPerfTier = 'lite' | 'balanced' | 'high' | 'ultra';
export type DevicePerfTier = 'low' | 'medium' | 'high';

export interface DevicePerfEnv {
  readonly hardwareConcurrency?: number;
  readonly deviceMemory?: number;
  readonly prefersReducedMotion?: boolean;
  readonly prefersReducedTransparency?: boolean;
}

/**
 * 輕量 O(1) 裝置效能評估，用於歡迎導覽提示與高階模式卡頓預警。
 */
export function assessDevicePerformance(env?: DevicePerfEnv): DevicePerfTier {
  const reducedMotion =
    env?.prefersReducedMotion ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false);
  const reducedTransparency =
    env?.prefersReducedTransparency ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-transparency: reduce)').matches
      : false);
  if (reducedMotion || reducedTransparency) {
    return 'low';
  }

  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const cores = env?.hardwareConcurrency ?? (typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4);
  const memory = env?.deviceMemory ?? (typeof nav?.deviceMemory === 'number' ? nav.deviceMemory : undefined);

  if (cores <= 4 || (memory !== undefined && memory <= 4)) {
    return 'low';
  }
  if (cores >= 8 && (memory === undefined || memory >= 8)) {
    return 'high';
  }
  return 'medium';
}

export type BetaFeatureId = 'fresnelEdgeRefraction';

export interface BetaFeatureDefinition {
  readonly id: BetaFeatureId;
  readonly defaultEnabled: boolean;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly descZh: string;
  readonly descEn: string;
  readonly riskZh: string;
  readonly riskEn: string;
  readonly requiresSvgBackdropFilter?: boolean;
}

export const BETA_FEATURES: Readonly<Record<BetaFeatureId, BetaFeatureDefinition>> = {
  fresnelEdgeRefraction: {
    id: 'fresnelEdgeRefraction',
    defaultEnabled: false,
    titleZh: '高階菲涅爾邊角折射（實驗性）',
    titleEn: 'Fresnel Edge Refraction (Experimental)',
    descZh: '使用靜態 SVG 位移貼圖為液態玻璃邊緣加上微幅光學穿透折射感。',
    descEn: 'Applies a static SVG displacement map for subtle optical edge refraction on Liquid Glass surfaces.',
    riskZh: '僅支援 Chromium 核心瀏覽器；Safari 與 macOS 桌面版 WebView 會自動降級為標準液態玻璃。',
    riskEn: 'Supported on Chromium engines only; Safari and macOS WebView automatically fall back to standard Liquid Glass.',
    requiresSvgBackdropFilter: true,
  },
};

export const BETA_FEATURE_LIST: readonly BetaFeatureDefinition[] = Object.values(BETA_FEATURES);

export type BetaFlagsState = Readonly<Record<BetaFeatureId, boolean>>;

const PERF_MODE_STORAGE_KEY = 'cibo-perf-mode';
const BETA_FLAGS_STORAGE_KEY = 'cibo-beta-flags';

export const DEFAULT_PERF_MODE: PerfMode = 'balanced';

export function getDefaultBetaFlags(): BetaFlagsState {
  return {
    fresnelEdgeRefraction: BETA_FEATURES.fresnelEdgeRefraction.defaultEnabled,
  };
}

function getSafeStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readStoredPerfMode(
  storage: Pick<Storage, 'getItem'> | null = getSafeStorage(),
): PerfMode {
  if (!storage) return DEFAULT_PERF_MODE;
  try {
    const raw = storage.getItem(PERF_MODE_STORAGE_KEY);
    if (
      raw === 'auto' ||
      raw === 'lite' ||
      raw === 'balanced' ||
      raw === 'high' ||
      raw === 'ultra'
    ) {
      return raw;
    }
    // 舊版 localStorage 值向後相容遷移
    if (raw === 'full') return 'ultra';
    if (raw === 'standard') return 'balanced';
  } catch {
    // 隱私模式或禁用儲存時安全回退
  }
  return DEFAULT_PERF_MODE;
}

export function writeStoredPerfMode(
  mode: PerfMode,
  storage: Pick<Storage, 'setItem'> | null = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(PERF_MODE_STORAGE_KEY, mode);
  } catch {
    // 忽略儲存限制
  }
}

export function readStoredBetaFlags(
  storage: Pick<Storage, 'getItem'> | null = getSafeStorage(),
): BetaFlagsState {
  const defaults = getDefaultBetaFlags();
  if (!storage) return defaults;
  try {
    const raw = storage.getItem(BETA_FLAGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return defaults;
    }
    const record = parsed as Record<string, unknown>;
    return {
      fresnelEdgeRefraction:
        typeof record.fresnelEdgeRefraction === 'boolean'
          ? record.fresnelEdgeRefraction
          : defaults.fresnelEdgeRefraction,
    };
  } catch {
    return defaults;
  }
}

export function writeStoredBetaFlags(
  flags: BetaFlagsState,
  storage: Pick<Storage, 'setItem'> | null = getSafeStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(BETA_FLAGS_STORAGE_KEY, JSON.stringify(flags));
  } catch {
    // 忽略儲存限制
  }
}

export function resolveEffectivePerfTier(
  mode: PerfMode,
  prefersReducedMotion: boolean,
  prefersReducedTransparency: boolean,
  deviceTier: DevicePerfTier = 'medium',
): ResolvedPerfTier {
  if (mode === 'lite') return 'lite';
  if (mode === 'balanced') return 'balanced';
  if (mode === 'high') return 'high';
  if (mode === 'ultra') return 'ultra';
  if (prefersReducedMotion || prefersReducedTransparency) {
    return 'lite';
  }
  if (deviceTier === 'low') return 'lite';
  if (deviceTier === 'high') return 'high';
  return 'balanced';
}

export interface BackdropSupportEnv {
  readonly userAgent?: string;
  readonly cssSupports?: (property: string, value: string) => boolean;
}

/**
 * 偵測目前瀏覽器／WebView 是否真正支援 SVG backdrop-filter: url(#...)。
 * Safari 與 macOS Tauri WKWebView 雖可能回報 CSS.supports 為真，但實際套用會導致整層毛玻璃失效，
 * 因此強制排除非 Chromium 的 AppleWebKit 環境。
 */
export function detectSvgBackdropFilterSupport(env?: BackdropSupportEnv): boolean {
  const ua =
    env?.userAgent ??
    (typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string'
      ? navigator.userAgent
      : '');

  const isChromium = /Chrome\/|Chromium\/|Edg\/|OPR\//i.test(ua);
  const isAppleWebKit = /AppleWebKit/i.test(ua);
  if (isAppleWebKit && !isChromium) {
    return false;
  }
  if (!isChromium) {
    return false;
  }

  const supportsFn =
    env?.cssSupports ??
    (typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
      ? (prop: string, val: string) => CSS.supports(prop, val)
      : null);

  if (!supportsFn) return false;
  try {
    return supportsFn('backdrop-filter', 'url(#cbs-fresnel-refract)');
  } catch {
    return false;
  }
}
