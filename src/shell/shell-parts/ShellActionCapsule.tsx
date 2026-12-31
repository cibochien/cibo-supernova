import { BeginnerTip } from '../BeginnerTip';
import type { ShellMessages } from '../i18n';
import { usePreferences, type UiSkin } from '../preferences';
import type { WorkspaceLayoutCount } from '../workspacePane';
import { LAYOUT_CHOICES } from './useWorkspaceLayout';

function LayoutGlyph({ count }: { readonly count: WorkspaceLayoutCount }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1.25" y="1.25" width="11.5" height="11.5" rx="2" stroke="currentColor" strokeWidth="1.4" />
      {count >= 2 ? (
        <line x1="7" y1="1.5" x2="7" y2="12.5" stroke="currentColor" strokeWidth="1.3" />
      ) : null}
      {count === 3 ? (
        <line x1="7" y1="7" x2="12.5" y2="7" stroke="currentColor" strokeWidth="1.3" />
      ) : null}
      {count === 4 ? (
        <line x1="1.5" y1="7" x2="12.5" y2="7" stroke="currentColor" strokeWidth="1.3" />
      ) : null}
    </svg>
  );
}

interface ShellActionCapsuleProps {
  readonly theme: 'light' | 'dark';
  readonly locale: 'zh-TW' | 'en';
  readonly uiSkin: UiSkin;
  readonly cleanPreview: boolean;
  readonly onToggleCleanPreview: () => void;
  readonly layoutCount: WorkspaceLayoutCount;
  readonly layoutMenuOpen: boolean;
  readonly onToggleLayoutMenu: () => void;
  readonly layoutHoverPreview: WorkspaceLayoutCount | null;
  readonly onStartLayoutHoverCycle: () => void;
  readonly onStopLayoutHoverCycle: () => void;
  readonly onSelectLayoutCount: (count: WorkspaceLayoutCount) => void;
  readonly onToggleThemeWithCurtain: () => void;
  readonly onToggleLocale: () => void;
  readonly onOpenExportStudio: () => void;
  readonly onOpenHelpManual: () => void;
  readonly onOpenSettings: () => void;
  readonly t: ShellMessages;
}

export function ShellActionCapsule({
  theme,
  locale,
  uiSkin,
  cleanPreview,
  onToggleCleanPreview,
  layoutCount,
  layoutMenuOpen,
  onToggleLayoutMenu,
  layoutHoverPreview,
  onStartLayoutHoverCycle,
  onStopLayoutHoverCycle,
  onSelectLayoutCount,
  onToggleThemeWithCurtain,
  onToggleLocale,
  onOpenExportStudio,
  onOpenHelpManual,
  onOpenSettings,
  t,
}: ShellActionCapsuleProps) {
  const { helpButtonPulse } = usePreferences();
  return (
    <div className="liquid-glass flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5">
      <BeginnerTip
        titleZh="純淨預覽模式"
        titleEn="Clean Preview"
        descZh="一鍵隱藏所有工具面板、抽屜與圖例，留下 100% 純畫布方便簡報或截圖。"
        descEn="Hide all toolbars, drawers, and legends for a distraction-free canvas."
        align="right"
      >
        <button
          type="button"
          onClick={onToggleCleanPreview}
          aria-pressed={cleanPreview}
          aria-label={cleanPreview ? t.cleanPreviewDisable : t.cleanPreviewEnable}
          title={t.cleanPreviewTitle}
          className={`group/spark liquid-glass-btn relative inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
            cleanPreview
              ? 'bg-amber-500 text-white shadow-sm hover:bg-amber-600'
              : 'text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10'
          }`}
        >
          <span aria-hidden="true" className="micro-particle-1 absolute left-1 top-0 text-[9px] text-amber-400">
            ✦
          </span>
          <span aria-hidden="true" className="micro-particle-2 absolute right-0.5 top-0 text-[8px] text-amber-300">
            ✧
          </span>
          {uiSkin === 'default' ? (
            <span aria-hidden="true">✨</span>
          ) : (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 1.5 8.3 5.2 12 6.5 8.3 7.8 7 11.5 5.7 7.8 2 6.5 5.7 5.2 7 1.5Z" />
            </svg>
          )}
          {cleanPreview ? <span>{t.cleanPreviewDisable}</span> : null}
        </button>
      </BeginnerTip>

      <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />

      <div className="relative hidden lg:block">
        <BeginnerTip
          titleZh="1～4 圖多工視窗"
          titleEn="1–4 Multi-View Layout"
          descZh="同時開啟 2、3 或 4 個獨立畫布對照不同資料結構，支援拖曳調整比例與跨視窗複製貼上。"
          descEn="Open 2, 3, or 4 panes side by side with resizable dividers and cross-pane copy/paste."
          align="right"
        >
          <button
            type="button"
            data-tour="layout-switch"
            onClick={() => {
              onStopLayoutHoverCycle();
              onToggleLayoutMenu();
            }}
            onMouseEnter={onStartLayoutHoverCycle}
            onMouseLeave={onStopLayoutHoverCycle}
            aria-expanded={layoutMenuOpen}
            title={t.splitViewTitle}
            className={`liquid-glass-btn inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
              layoutCount > 1
                ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                : 'text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10'
            }`}
          >
            <span
              key={layoutHoverPreview ?? layoutCount}
              className="animate-layout-glyph-pop inline-flex items-center gap-1"
            >
              <LayoutGlyph count={layoutHoverPreview ?? layoutCount} />
              <span className="font-mono">{layoutHoverPreview ?? layoutCount}</span>
            </span>
          </button>
        </BeginnerTip>
        {layoutMenuOpen ? (
          <div className="animate-modal-spring absolute right-0 top-8 z-50 flex items-center gap-1 rounded-xl border border-zinc-200 bg-white/95 p-1.5 shadow-lg backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95">
            {LAYOUT_CHOICES.map((count) => {
              const selected = layoutCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onSelectLayoutCount(count)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    selected
                      ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  <LayoutGlyph count={count} />
                  <span>
                    {locale === 'en' ? `${count} View${count > 1 ? 's' : ''}` : `${count} 圖`}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <span className="hidden h-3.5 w-px bg-zinc-300/70 dark:bg-white/15 lg:inline-block" aria-hidden="true" />

      <button
        type="button"
        data-tour="theme-toggle"
        onClick={onToggleThemeWithCurtain}
        aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
        title={theme === 'dark' ? t.themeToLightTitle : t.themeToDarkTitle}
        className="group/theme liquid-glass-btn relative flex h-5 w-5 items-center justify-center rounded-full text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
      >
        <span className="theme-glyph-curr absolute flex items-center justify-center">
          {uiSkin === 'default' ? (
            <span aria-hidden="true">{theme === 'dark' ? '🌙' : '☀️'}</span>
          ) : theme === 'dark' ? (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11.6 8.6A4.8 4.8 0 0 1 5.4 2.4a4.9 4.9 0 1 0 6.2 6.2Z" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="7" cy="7" r="2.6" />
              <path d="M7 1.5v1.3M7 11.2v1.3M1.5 7h1.3M11.2 7h1.3M3.1 3.1l.9.9M10 10l.9.9M10.9 3.1l-.9.9M4 10l-.9.9" />
            </svg>
          )}
        </span>
        <span className="theme-glyph-next absolute flex items-center justify-center">
          {uiSkin === 'default' ? (
            <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
          ) : theme === 'dark' ? (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="text-amber-400">
              <circle cx="7" cy="7" r="2.6" />
              <path d="M7 1.5v1.3M7 11.2v1.3M1.5 7h1.3M11.2 7h1.3M3.1 3.1l.9.9M10 10l.9.9M10.9 3.1l-.9.9M4 10l-.9.9" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-indigo-500">
              <path d="M11.6 8.6A4.8 4.8 0 0 1 5.4 2.4a4.9 4.9 0 1 0 6.2 6.2Z" />
            </svg>
          )}
        </span>
      </button>

      <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />

      <button
        type="button"
        onClick={onToggleLocale}
        aria-label="Switch language"
        title={t.langToggleTitle}
        className="group/lang liquid-glass-btn relative inline-flex h-5 min-w-[2.2rem] items-center justify-center overflow-hidden rounded-full px-1.5 font-mono text-[11px] font-bold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
      >
        <span className="lang-curr inline-flex items-center gap-0.5">
          {uiSkin === 'default' ? <span aria-hidden="true">🌐</span> : null}
          <span>{locale === 'en' ? 'EN' : '繁中'}</span>
        </span>
        <span aria-hidden="true" className="lang-next absolute inset-0 flex items-center justify-center">
          {locale === 'en' ? '中文' : 'EN'}
        </span>
      </button>

      <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />

      <button
        type="button"
        onClick={onOpenExportStudio}
        aria-label={locale === 'en' ? 'Export & Download' : '匯出與下載'}
        title={locale === 'en' ? 'Export images (PNG / SVG) & Download Center' : '匯出圖片與下載中心'}
        className="group/dl liquid-glass-btn flex h-5 items-center gap-1 rounded-full px-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
      >
        {uiSkin === 'default' ? (
          <span aria-hidden="true" className="dl-arrow-part inline-block">
            📥
          </span>
        ) : (
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="dl-arrow-part" d="M7 2v7.2M4.2 6.5 7 9.3l2.8-2.8" />
            <path d="M2.5 11.8h9" />
          </svg>
        )}
      </button>

      <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />

      <button
        type="button"
        data-tour="help-button"
        onClick={onOpenHelpManual}
        aria-label={locale === 'en' ? 'Open user manual' : '開啟操作說明書'}
        title={locale === 'en' ? 'User Manual & Info Switches' : '操作說明書與資訊開關'}
        className={`group/help liquid-glass-btn relative flex h-5 w-5 items-center justify-center rounded-full font-mono text-xs font-extrabold transition ${
          helpButtonPulse
            ? 'animate-pulse bg-amber-400/30 text-amber-700 ring-2 ring-amber-400 dark:bg-amber-400/25 dark:text-amber-200 dark:ring-amber-300'
            : 'text-zinc-800 hover:bg-zinc-900/10 dark:text-zinc-100 dark:hover:bg-white/15'
        }`}
      >
        <span aria-hidden="true" className="micro-particle-1 absolute left-0 top-0 font-mono text-[9px] font-bold text-zinc-500 dark:text-zinc-300">
          ?
        </span>
        <span aria-hidden="true" className="micro-particle-2 absolute right-0 top-0 font-mono text-[8px] font-bold text-zinc-400 dark:text-zinc-400">
          ?
        </span>
        {uiSkin === 'default' ? <span aria-hidden="true">❓</span> : '?'}
      </button>

      <span className="h-3.5 w-px bg-zinc-300/70 dark:bg-white/15" aria-hidden="true" />

      <button
        type="button"
        data-tour="settings-button"
        onClick={onOpenSettings}
        aria-label={locale === 'en' ? 'Settings' : '設定'}
        title={locale === 'en' ? 'Settings & Developer Options' : '系統設定（含開發人員選項）'}
        className="group/gear liquid-glass-btn flex h-5 w-5 items-center justify-center rounded-full text-zinc-800 hover:bg-zinc-900/10 dark:text-zinc-100 dark:hover:bg-white/15"
      >
        {uiSkin === 'default' ? (
          <span aria-hidden="true" className="gear-spin-icon inline-block">
            ⚙️
          </span>
        ) : (
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="gear-spin-icon">
            <circle cx="8" cy="8" r="2.3" />
            <path d="M13.2 9.5a1.2 1.2 0 0 0 .2 1.3l.04.04a1.4 1.4 0 1 1-2 2l-.04-.04a1.2 1.2 0 0 0-1.3-.2 1.2 1.2 0 0 0-.7 1.1v.12a1.4 1.4 0 1 1-2.8 0v-.06a1.2 1.2 0 0 0-.8-1.1 1.2 1.2 0 0 0-1.3.2l-.04.04a1.4 1.4 0 1 1-2-2l.04-.04a1.2 1.2 0 0 0 .2-1.3 1.2 1.2 0 0 0-1.1-.7H2.1a1.4 1.4 0 1 1 0-2.8h.06a1.2 1.2 0 0 0 1.1-.8 1.2 1.2 0 0 0-.2-1.3l-.04-.04a1.4 1.4 0 1 1 2-2l.04.04a1.2 1.2 0 0 0 1.3.2h.05a1.2 1.2 0 0 0 .7-1.1V2.1a1.4 1.4 0 1 1 2.8 0v.06a1.2 1.2 0 0 0 .7 1.1 1.2 1.2 0 0 0 1.3-.2l.04-.04a1.4 1.4 0 1 1 2 2l-.04.04a1.2 1.2 0 0 0-.2 1.3v.05a1.2 1.2 0 0 0 1.1.7h.12a1.4 1.4 0 1 1 0 2.8h-.06a1.2 1.2 0 0 0-1.1.7Z" />
          </svg>
        )}
      </button>
    </div>
  );
}
