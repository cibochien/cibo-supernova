import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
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
  return 'default';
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
  return 'light';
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
  readonly helpButtonPulse: boolean;
  readonly glassDepth: number;
  readonly glassStyle: GlassStyle;
  readonly showOnboardingOnStartup: boolean;
  readonly toggleTheme: () => void;
  readonly toggleLocale: () => void;
  readonly toggleBeginnerHints: () => void;
  readonly setUiSkin: (skin: UiSkin) => void;
  readonly toggleCanvasLegend: () => void;
  readonly setShowCanvasLegend: (show: boolean) => void;
  readonly setGlassDepth: (depth: number) => void;
  readonly setGlassStyle: (style: GlassStyle) => void;
  readonly setShowOnboardingOnStartup: (show: boolean) => void;
  readonly pulseHelpButton: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: 'light',
  locale: 'zh-TW',
  beginnerHints: false,
  uiSkin: 'default',
  showCanvasLegend: true,
  helpButtonPulse: false,
  glassDepth: DEFAULT_GLASS_DEPTH,
  glassStyle: DEFAULT_GLASS_STYLE,
  showOnboardingOnStartup: true,
  toggleTheme: () => {},
  toggleLocale: () => {},
  toggleBeginnerHints: () => {},
  setUiSkin: () => {},
  toggleCanvasLegend: () => {},
  setShowCanvasLegend: () => {},
  setGlassDepth: () => {},
  setGlassStyle: () => {},
  setShowOnboardingOnStartup: () => {},
  pulseHelpButton: () => {},
});

export function PreferencesProvider({ children }: { readonly children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());
  const [locale, setLocale] = useState<Locale>(() => readStoredLocale());
  const [beginnerHints, setBeginnerHints] = useState<boolean>(() => readStoredBeginnerHints());
  const [uiSkin, setUiSkin] = useState<UiSkin>(() => readStoredUiSkin());
  const [showCanvasLegend, setShowCanvasLegend] = useState<boolean>(() => readStoredCanvasLegend());
  const [glassDepth, setGlassDepthState] = useState<number>(() => readStoredGlassDepth());
  const [glassStyle, setGlassStyle] = useState<GlassStyle>(() => readStoredGlassStyle());
  const [showOnboardingOnStartup, setShowOnboardingOnStartup] = useState<boolean>(() =>
    readStoredOnboardingOnStartup(),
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
        helpButtonPulse,
        glassDepth,
        glassStyle,
        showOnboardingOnStartup,
        toggleTheme,
        toggleLocale,
        toggleBeginnerHints,
        setUiSkin,
        toggleCanvasLegend,
        setShowCanvasLegend,
        setGlassDepth,
        setGlassStyle,
        setShowOnboardingOnStartup,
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
