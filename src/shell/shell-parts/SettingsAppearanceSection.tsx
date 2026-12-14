import { useState } from 'react';
import {
  DEFAULT_GLASS_DEPTH,
  usePreferences,
  type GlassStyle,
  type UiSkin,
} from '../preferences';

const SKIN_CHOICES: ReadonlyArray<{ readonly id: UiSkin; readonly zh: string; readonly en: string }> = [
  { id: 'default', zh: '經典 Slate', en: 'Classic Slate' },
  { id: 'apple', zh: 'Apple 紙白', en: 'Apple Paper' },
  { id: 'geist', zh: 'Linear 極致', en: 'Linear Geist' },
  { id: 'swiss', zh: 'Swiss 工業', en: 'Swiss Orange' },
];

const GLASS_STYLE_CHOICES: ReadonlyArray<{
  readonly id: GlassStyle;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'apple', zh: '原生液態', en: 'Apple Liquid' },
  { id: 'prism', zh: '微色散水晶', en: 'Prism' },
  { id: 'minimal', zh: '極簡柔霧', en: 'Minimal' },
];

interface SettingsAppearanceSectionProps {
  readonly onToggleThemeWithCurtain: () => void;
}

export function SettingsAppearanceSection({
  onToggleThemeWithCurtain,
}: SettingsAppearanceSectionProps) {
  const {
    locale,
    theme,
    uiSkin,
    glassDepth,
    glassStyle,
    toggleLocale,
    setUiSkin,
    setGlassDepth,
    setGlassStyle,
  } = usePreferences();
  const isEn = locale === 'en';
  const [showGlassPreview, setShowGlassPreview] = useState(false);

  return (
    <div className="space-y-3.5">
      <div>
        <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
          {isEn ? 'Visual Theme' : '視覺風格主題'}
        </p>
        <div data-sound-layer="tab" className="grid grid-cols-2 gap-1.5">
          {SKIN_CHOICES.map((skin) => (
            <button
              key={skin.id}
              type="button"
              onClick={() => setUiSkin(skin.id)}
              className={`btn-craft-linear rounded-lg border px-2.5 py-2 text-left text-xs font-semibold ${
                uiSkin === skin.id
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
              }`}
            >
              {isEn ? skin.en : skin.zh}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <span className="font-semibold text-zinc-700 dark:text-zinc-300">
          {isEn ? 'Color Mode & Language' : '深淺模式與語言'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleThemeWithCurtain}
            className="btn-craft-linear rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {theme === 'dark' ? (isEn ? 'Dark' : '深色') : isEn ? 'Light' : '淺色'}
          </button>
          <button
            type="button"
            onClick={toggleLocale}
            className="btn-craft-linear rounded-md border border-zinc-300 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          >
            {locale === 'en' ? 'EN' : '繁中'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
            {isEn ? 'Liquid Glass Optics' : '液態玻璃光學與深淺度'}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
              {Math.round(glassDepth * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setShowGlassPreview((v) => !v)}
              className="rounded border border-zinc-300 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 hover:text-zinc-800 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              {showGlassPreview
                ? isEn
                  ? 'Hide Preview'
                  : '隱藏預覽'
                : isEn
                  ? 'Show Preview'
                  : '顯示預覽'}
            </button>
            {Math.abs(glassDepth - DEFAULT_GLASS_DEPTH) > 0.01 ? (
              <button
                type="button"
                onClick={() => setGlassDepth(DEFAULT_GLASS_DEPTH)}
                className="rounded border border-zinc-300 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 hover:text-zinc-800 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                {isEn ? 'Reset' : '預設'}
              </button>
            ) : null}
          </div>
        </div>
        <input
          type="range"
          min={20}
          max={100}
          step={2}
          value={Math.round(glassDepth * 100)}
          onPointerDown={() => {
            if (!showGlassPreview) setShowGlassPreview(true);
          }}
          onChange={(e) => {
            if (!showGlassPreview) setShowGlassPreview(true);
            setGlassDepth(Number(e.target.value) / 100);
          }}
          aria-label={isEn ? 'Liquid Glass Opacity' : '液態玻璃深淺度'}
          className="mt-2 h-1.5 w-full cursor-pointer accent-zinc-900 dark:accent-zinc-100"
        />
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {GLASS_STYLE_CHOICES.map((opt) => {
            const active = glassStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGlassStyle(opt.id)}
                aria-pressed={active}
                className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                  active
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-zinc-200 bg-white/70 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-300'
                }`}
              >
                {isEn ? opt.en : opt.zh}
              </button>
            );
          })}
        </div>
        <div
          aria-hidden={!showGlassPreview}
          className={`grid transition-all duration-300 ease-out ${
            showGlassPreview
              ? 'mt-2.5 grid-rows-[1fr] opacity-100'
              : 'pointer-events-none mt-0 grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`relative flex h-10 items-center justify-center overflow-hidden rounded-lg border border-slate-300/80 bg-gradient-to-r from-slate-700/85 via-indigo-500/75 to-sky-500/70 transition-transform duration-300 ease-out dark:border-zinc-700/80 dark:from-slate-800 dark:via-indigo-800/85 dark:to-sky-900/85 ${
                showGlassPreview ? 'scale-100' : 'scale-95'
              }`}
            >
              <span className="pointer-events-none absolute left-5 h-5 w-5 rounded-full bg-amber-300/75" />
              <span className="pointer-events-none absolute right-7 h-6 w-6 rotate-12 rounded-md bg-violet-300/70" />
              <div className="liquid-glass relative z-10 flex items-center gap-2 rounded-full px-3.5 py-1 text-[10px] font-bold text-zinc-900 dark:text-zinc-100">
                <span>{isEn ? 'Live Glass Preview' : '即時液態玻璃預覽'}</span>
                <span className="font-mono opacity-75">blur {Math.round(4 + glassDepth * 30)}px</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
