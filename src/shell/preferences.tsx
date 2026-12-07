import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Locale, Theme } from './i18n';

export type UiSkin = 'default' | 'apple' | 'geist' | 'swiss';

const THEME_STORAGE_KEY = 'ai-kitchen-theme';
const LOCALE_STORAGE_KEY = 'ai-kitchen-locale';
const BEGINNER_HINTS_STORAGE_KEY = 'cibo-beginner-hints';
const UI_SKIN_STORAGE_KEY = 'cibo-ui-skin';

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
  readonly toggleTheme: () => void;
  readonly toggleLocale: () => void;
  readonly toggleBeginnerHints: () => void;
  readonly setUiSkin: (skin: UiSkin) => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: 'light',
  locale: 'zh-TW',
  beginnerHints: false,
  uiSkin: 'default',
  toggleTheme: () => {},
  toggleLocale: () => {},
  toggleBeginnerHints: () => {},
  setUiSkin: () => {},
});

export function PreferencesProvider({ children }: { readonly children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());
  const [locale, setLocale] = useState<Locale>(() => readStoredLocale());
  const [beginnerHints, setBeginnerHints] = useState<boolean>(() => readStoredBeginnerHints());
  const [uiSkin, setUiSkin] = useState<UiSkin>(() => readStoredUiSkin());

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

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleLocale = () => setLocale((prev) => (prev === 'zh-TW' ? 'en' : 'zh-TW'));
  const toggleBeginnerHints = () => setBeginnerHints((prev) => !prev);

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        locale,
        beginnerHints,
        uiSkin,
        toggleTheme,
        toggleLocale,
        toggleBeginnerHints,
        setUiSkin,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext);
}
