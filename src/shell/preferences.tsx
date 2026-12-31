import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  DEFAULT_PERF_MODE,
  assessDevicePerformance,
  detectSvgBackdropFilterSupport,
  getDefaultBetaFlags,
  readStoredBetaFlags,
  readStoredPerfMode,
  resolveEffectivePerfTier,
  writeStoredBetaFlags,
  writeStoredPerfMode,
  type BetaFeatureId,
  type BetaFlagsState,
  type DevicePerfTier,
  type PerfMode,
  type ResolvedPerfTier,
} from './featureFlags';
import type { Locale, Theme } from './i18n';

export type UiSkin = 'default' | 'apple' | 'geist' | 'swiss';
export type GlassStyle = 'apple' | 'prism' | 'minimal';

const THEME_STORAGE_KEY = 'ai-kitchen-theme';
const LOCALE_STORAGE_KEY = 'ai-kitchen-locale';
const BEGINNER_HINTS_STORAGE_KEY = 'cibo-beginner-hints';
const UI_SKIN_STORAGE_KEY = 'cibo-ui-skin';
const CANVAS_LEGEND_STORAGE_KEY = 'cibo-canvas-legend';
const GLASS_DEPTH_STORAGE_KEY = 'cibo-glass-depth';
const GLASS_STYLE_STORAGE_KEY = 'cibo-glass-style';
const ONBOARDING_STARTUP_STORAGE_KEY = 'cibo-onboarding-startup';
export const DEFAULT_GLASS_DEPTH = 0.78;
export const DEFAULT_GLASS_STYLE: GlassStyle = 'apple';

export function readStoredOnboardingOnStartup(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_STARTUP_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function readStoredGlassStyle(): GlassStyle {
  try {
    const saved = window.localStorage.getItem(GLASS_STYLE_STORAGE_KEY);
    if (saved === 'apple' || saved === 'prism' || saved === 'minimal') {
      return saved;
    }
  } catch {
    // 忽略儲存限制
  }
  return DEFAULT_GLASS_STYLE;
}

export function readStoredGlassDepth(): number {
  try {
    const raw = window.localStorage.getItem(GLASS_DEPTH_STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 0.2 && parsed <= 1) {
        return parsed;
      }
    }
  } catch {
    // 忽略儲存限制
  }
  return DEFAULT_GLASS_DEPTH;
}

export function readStoredCanvasLegend(): boolean {
  try {
    const saved = window.localStorage.getItem(CANVAS_LEGEND_STORAGE_KEY);
    return saved !== 'false';
  } catch {
    return true;
  }
}

export function readStoredUiSkin(): UiSkin {
  try {
    const saved = window.localStorage.getItem(UI_SKIN_STORAGE_KEY);
    if (saved === 'apple' || saved === 'geist' || saved === 'swiss' || saved === 'default') {
      return saved;
    }
  } catch {
    // 忽略儲存限制
  }
  return 'apple';
}

export function readStoredBeginnerHints(): boolean {
  try {
    return window.localStorage.getItem(BEGINNER_HINTS_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function readStoredTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // 隱私模式或禁用儲存時安全回退
  }
  return 'dark';
}

export function readStoredLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'zh-TW' || saved === 'en') {
      return saved;
    }
  } catch {
    // 隱私模式或禁用儲存時安全回退
  }
  return 'zh-TW';
}

interface PreferencesContextValue {
  readonly theme: Theme;
  readonly locale: Locale;
  readonly beginnerHints: boolean;
  readonly uiSkin: UiSkin;
  readonly showCanvasLegend: boolean;
  readonly showPerfHud: boolean;
  readonly helpButtonPulse: boolean;
  readonly glassDepth: number;
  readonly glassStyle: GlassStyle;
  readonly showOnboardingOnStartup: boolean;
  readonly perfMode: PerfMode;
  readonly effectivePerfTier: ResolvedPerfTier;
  readonly devicePerfTier: DevicePerfTier;
  readonly betaFlags: BetaFlagsState;
  readonly svgBackdropSupported: boolean;
  readonly toggleTheme: () => void;
  readonly toggleLocale: () => void;
  readonly toggleBeginnerHints: () => void;
  readonly setUiSkin: (skin: UiSkin) => void;
  readonly toggleCanvasLegend: () => void;
  readonly setShowCanvasLegend: (show: boolean) => void;
  readonly setShowPerfHud: (show: boolean) => void;
  readonly setGlassDepth: (depth: number) => void;
  readonly setGlassStyle: (style: GlassStyle) => void;
  readonly setShowOnboardingOnStartup: (show: boolean) => void;
  readonly setPerfMode: (mode: PerfMode) => void;
  readonly setBetaFeature: (id: BetaFeatureId, enabled: boolean) => void;
  readonly resetBetaFeatures: () => void;
  readonly pulseHelpButton: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: 'dark',
  locale: 'zh-TW',
  beginnerHints: false,
  uiSkin: 'apple',
  showCanvasLegend: true,
  showPerfHud: false,
  helpButtonPulse: false,
  glassDepth: DEFAULT_GLASS_DEPTH,
  glassStyle: DEFAULT_GLASS_STYLE,
  showOnboardingOnStartup: true,
  perfMode: DEFAULT_PERF_MODE,
  effectivePerfTier: 'balanced',
  devicePerfTier: 'medium',
  betaFlags: getDefaultBetaFlags(),
  svgBackdropSupported: false,
  toggleTheme: () => {},
  toggleLocale: () => {},
  toggleBeginnerHints: () => {},
  setUiSkin: () => {},
  toggleCanvasLegend: () => {},
  setShowCanvasLegend: () => {},
  setShowPerfHud: () => {},
  setGlassDepth: () => {},
  setGlassStyle: () => {},
  setShowOnboardingOnStartup: () => {},
  setPerfMode: () => {},
  setBetaFeature: () => {},
  resetBetaFeatures: () => {},
  pulseHelpButton: () => {},
});

export function PreferencesProvider({ children }: { readonly children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());
  const [locale, setLocale] = useState<Locale>(() => readStoredLocale());
  const [beginnerHints, setBeginnerHints] = useState<boolean>(() => readStoredBeginnerHints());
  const [uiSkin, setUiSkin] = useState<UiSkin>(() => readStoredUiSkin());
  const [showCanvasLegend, setShowCanvasLegend] = useState<boolean>(() => readStoredCanvasLegend());
  const [showPerfHud, setShowPerfHud] = useState<boolean>(false);
  const [glassDepth, setGlassDepthState] = useState<number>(() => readStoredGlassDepth());
  const [glassStyle, setGlassStyle] = useState<GlassStyle>(() => readStoredGlassStyle());
  const [showOnboardingOnStartup, setShowOnboardingOnStartup] = useState<boolean>(() =>
    readStoredOnboardingOnStartup(),
  );
  const [perfMode, setPerfMode] = useState<PerfMode>(() => readStoredPerfMode());
  const [betaFlags, setBetaFlags] = useState<BetaFlagsState>(() => readStoredBetaFlags());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [reducedTransparency, setReducedTransparency] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-transparency: reduce)').matches
      : false,
  );
  const svgBackdropSupported = useMemo(() => detectSvgBackdropFilterSupport(), []);
  const devicePerfTier = useMemo(
    () =>
      assessDevicePerformance({
        prefersReducedMotion: reducedMotion,
        prefersReducedTransparency: reducedTransparency,
      }),
    [reducedMotion, reducedTransparency],
  );
  const effectivePerfTier = resolveEffectivePerfTier(
    perfMode,
    reducedMotion,
    reducedTransparency,
    devicePerfTier,
  );
  const [helpButtonPulse, setHelpButtonPulse] = useState<boolean>(false);
  const helpPulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // 忽略儲存限制
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // 忽略儲存限制
    }
  }, [locale]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BEGINNER_HINTS_STORAGE_KEY, String(beginnerHints));
    } catch {
      // 忽略儲存限制
    }
  }, [beginnerHints]);

  useEffect(() => {
    document.documentElement.dataset.skin = uiSkin;
    try {
      window.localStorage.setItem(UI_SKIN_STORAGE_KEY, uiSkin);
    } catch {
      // 忽略儲存限制
    }
  }, [uiSkin]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CANVAS_LEGEND_STORAGE_KEY, String(showCanvasLegend));
    } catch {
      // 忽略儲存限制
    }
  }, [showCanvasLegend]);

  useEffect(() => {
    return () => {
      if (helpPulseTimerRef.current !== null) {
        window.clearTimeout(helpPulseTimerRef.current);
      }
    };
  }, []);

  const pulseHelpButton = useCallback(() => {
    setHelpButtonPulse(true);
    if (helpPulseTimerRef.current !== null) {
      window.clearTimeout(helpPulseTimerRef.current);
    }
    helpPulseTimerRef.current = window.setTimeout(() => {
      setHelpButtonPulse(false);
      helpPulseTimerRef.current = null;
    }, 4500);
  }, []);

  const setGlassDepth = useCallback((depth: number) => {
    const clamped = Math.min(1, Math.max(0.2, Math.round(depth * 100) / 100));
    setGlassDepthState(clamped);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty('--glass-depth', String(glassDepth));
    try {
      window.localStorage.setItem(GLASS_DEPTH_STORAGE_KEY, String(glassDepth));
    } catch {
      // 忽略儲存限制
    }
  }, [glassDepth]);

  useEffect(() => {
    document.documentElement.dataset.glassStyle = glassStyle;
    try {
      window.localStorage.setItem(GLASS_STYLE_STORAGE_KEY, glassStyle);
    } catch {
      // 忽略儲存限制
    }
  }, [glassStyle]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ONBOARDING_STARTUP_STORAGE_KEY,
        String(showOnboardingOnStartup),
      );
    } catch {
      // 忽略儲存限制
    }
  }, [showOnboardingOnStartup]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const transparencyMq = window.matchMedia('(prefers-reduced-transparency: reduce)');
    const sync = () => {
      setReducedMotion(motionMq.matches);
      setReducedTransparency(transparencyMq.matches);
    };
    motionMq.addEventListener?.('change', sync);
    transparencyMq.addEventListener?.('change', sync);
    return () => {
      motionMq.removeEventListener?.('change', sync);
      transparencyMq.removeEventListener?.('change', sync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.perfMode = effectivePerfTier;
    writeStoredPerfMode(perfMode);
  }, [perfMode, effectivePerfTier]);

  // 方案 C（僅「高」檔啟用）：畫布拖曳／縮放瞬間平滑過渡減壓，鬆手 180ms 後絲滑還原 100% 真折射
  useEffect(() => {
    if (effectivePerfTier !== 'high') {
      delete document.documentElement.dataset.canvasInteracting;
      return;
    }
    let clearTimer: number | null = null;
    let pointerDragging = false;

    const markActive = (autoReleaseMs?: number) => {
      document.documentElement.dataset.canvasInteracting = 'true';
      if (clearTimer !== null) {
        window.clearTimeout(clearTimer);
        clearTimer = null;
      }
      if (typeof autoReleaseMs === 'number') {
        clearTimer = window.setTimeout(() => {
          clearTimer = null;
          if (!pointerDragging) {
            delete document.documentElement.dataset.canvasInteracting;
          }
        }, autoReleaseMs);
      }
    };

    const scheduleRelease = () => {
      if (clearTimer !== null) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        clearTimer = null;
        delete document.documentElement.dataset.canvasInteracting;
      }, 180);
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-interactive-canvas="true"]')) {
        pointerDragging = true;
        markActive();
      }
    };
    const onPointerUp = () => {
      if (!pointerDragging) return;
      pointerDragging = false;
      scheduleRelease();
    };
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-interactive-canvas="true"]')) {
        markActive(200);
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerUp, true);
    window.addEventListener('wheel', onWheel, { passive: true, capture: true });
    return () => {
      if (clearTimer !== null) window.clearTimeout(clearTimer);
      delete document.documentElement.dataset.canvasInteracting;
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('wheel', onWheel, true);
    };
  }, [effectivePerfTier]);

  useEffect(() => {
    const active =
      effectivePerfTier !== 'lite' &&
      betaFlags.fresnelEdgeRefraction &&
      svgBackdropSupported;
    document.documentElement.dataset.fresnelRefraction = active ? 'on' : 'off';
    writeStoredBetaFlags(betaFlags);
  }, [betaFlags, effectivePerfTier, svgBackdropSupported]);

  const setBetaFeature = useCallback((id: BetaFeatureId, enabled: boolean) => {
    setBetaFlags((prev) => ({ ...prev, [id]: enabled }));
  }, []);

  const resetBetaFeatures = useCallback(() => {
    setBetaFlags(getDefaultBetaFlags());
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleLocale = () => setLocale((prev) => (prev === 'zh-TW' ? 'en' : 'zh-TW'));
  const toggleBeginnerHints = () => setBeginnerHints((prev) => !prev);
  const toggleCanvasLegend = () => setShowCanvasLegend((prev) => !prev);

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        locale,
        beginnerHints,
        uiSkin,
        showCanvasLegend,
        showPerfHud,
        helpButtonPulse,
        glassDepth,
        glassStyle,
        showOnboardingOnStartup,
        perfMode,
        effectivePerfTier,
        devicePerfTier,
        betaFlags,
        svgBackdropSupported,
        toggleTheme,
        toggleLocale,
        toggleBeginnerHints,
        setUiSkin,
        toggleCanvasLegend,
        setShowCanvasLegend,
        setShowPerfHud,
        setGlassDepth,
        setGlassStyle,
        setShowOnboardingOnStartup,
        setPerfMode,
        setBetaFeature,
        resetBetaFeatures,
        pulseHelpButton,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext);
}

export function useBetaFeature(id: BetaFeatureId): boolean {
  const { betaFlags, effectivePerfTier, svgBackdropSupported } = usePreferences();
  if (effectivePerfTier === 'lite') return false;
  if (id === 'fresnelEdgeRefraction' && !svgBackdropSupported) return false;
  return betaFlags[id];
}
