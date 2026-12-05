import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Locale, Theme } from './i18n';

const THEME_STORAGE_KEY = 'ai-kitchen-theme';
const LOCALE_STORAGE_KEY = 'ai-kitchen-locale';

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
  readonly toggleTheme: () => void;
  readonly toggleLocale: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: 'light',
  locale: 'zh-TW',
  toggleTheme: () => {},
  toggleLocale: () => {},
});

export function PreferencesProvider({ children }: { readonly children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());
  const [locale, setLocale] = useState<Locale>(() => readStoredLocale());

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

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleLocale = () => setLocale((prev) => (prev === 'zh-TW' ? 'en' : 'zh-TW'));

  return (
    <PreferencesContext.Provider value={{ theme, locale, toggleTheme, toggleLocale }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext);
}
