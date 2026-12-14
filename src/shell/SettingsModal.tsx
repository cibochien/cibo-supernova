import { useEffect, useRef, useState } from 'react';
import { DevOptionsSection } from './DevOptionsSection';
import { APP_VERSION } from './downloads';
import { buildGithubIssueUrl, TROUBLESHOOTING_DOC_URL } from './errorCodes';
import {
  DEFAULT_GLASS_DEPTH,
  usePreferences,
  type GlassStyle,
  type UiSkin,
} from './preferences';
import { RELEASE_NOTES } from './releaseNotes';
import { triggerStarlightEasterEgg } from './supernovaEvents';

interface SettingsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onOpenButtonLab: () => void;
  readonly onOpenNodeLab: () => void;
  readonly onOpenThemeLab: () => void;
  readonly onOpenPerfSandbox: () => void;
  readonly onOpenArchInspector: () => void;
  readonly onToggleThemeWithCurtain: () => void;
  readonly onReplayTour: () => void;
}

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

export function SettingsModal({
  open,
  onClose,
  onOpenButtonLab,
  onOpenNodeLab,
  onOpenThemeLab,
  onOpenPerfSandbox,
  onOpenArchInspector,
  onToggleThemeWithCurtain,
  onReplayTour,
}: SettingsModalProps) {
  const {
    locale,
    theme,
    uiSkin,
    beginnerHints,
    glassDepth,
    glassStyle,
    showOnboardingOnStartup,
    toggleLocale,
    setUiSkin,
    toggleBeginnerHints,
    setGlassDepth,
    setGlassStyle,
    setShowOnboardingOnStartup,
  } = usePreferences();
  const isEn = locale === 'en';
  const [section, setSection] = useState<'general' | 'changelog'>('general');
  const [sealTaps, setSealTaps] = useState<number>(0);
  const sealTimerRef = useRef<number | null>(null);

  const handleSealClick = () => {
    if (sealTimerRef.current !== null) window.clearTimeout(sealTimerRef.current);
    const next = sealTaps + 1;
    if (next >= 5) {
      setSealTaps(0);
      triggerStarlightEasterEgg();
      return;
    }
    setSealTaps(next);
    sealTimerRef.current = window.setTimeout(() => {
      setSealTaps(0);
      sealTimerRef.current = null;
    }, 1800);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Settings' : '設定'}
      onClick={onClose}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter liquid-glass flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-200/80 shadow-2xl dark:border-zinc-800/80"
      >
        {/* 頂部標題 + 分頁滑動膠囊 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Preferences · v{RELEASE_NOTES[0]?.version}
            </p>
            <h2 className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Settings' : '系統設定'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div
              data-sound-layer="tab"
              className="relative inline-grid grid-cols-2 rounded-lg bg-zinc-200/80 p-0.5 dark:bg-zinc-800"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/2)] rounded-md bg-white shadow-xs dark:bg-zinc-700"
                style={{
                  transform: `translateX(${section === 'general' ? 0 : 100}%)`,
                  transition: 'transform 280ms var(--ease-spring)',
                }}
              />
              <button
                type="button"
                onClick={() => setSection('general')}
                className={`relative z-10 px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  section === 'general'
                    ? 'text-zinc-950 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {isEn ? 'General' : '一般設定'}
              </button>
              <button
                type="button"
                onClick={() => setSection('changelog')}
                className={`relative z-10 px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  section === 'changelog'
                    ? 'text-zinc-950 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {isEn ? 'Changelog' : '更新日誌'}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-2 py-1 font-mono text-xs font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              ESC
            </button>
          </div>
        </div>

        {/* 內容區 */}
        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {section === 'general' ? (
            <div className="space-y-4">
              {/* 外觀與主題 */}
              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {isEn ? 'Appearance & Theme' : '外觀與視覺主題'}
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
                <div className="mt-2.5 flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 dark:border-zinc-800">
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
                <div className="mt-2.5 rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {isEn ? 'Liquid Glass Opacity' : '液態玻璃深淺度'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                        {Math.round(glassDepth * 100)}%
                      </span>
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
                    onChange={(e) => setGlassDepth(Number(e.target.value) / 100)}
                    aria-label={isEn ? 'Liquid Glass Opacity' : '液態玻璃深淺度'}
                    className="mt-2 h-1.5 w-full cursor-pointer accent-zinc-900 dark:accent-zinc-100"
                  />
                  {/* 液態玻璃光學風格切換（原生液態 / 微色散水晶 / 極簡柔霧） */}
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
                  {/* 即時玻璃通透／磨砂預覽條（讓滑桿拉動當下肉眼立即有感） */}
                  <div className="relative mt-2.5 flex h-10 items-center justify-center overflow-hidden rounded-lg border border-zinc-200/80 bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500 dark:border-zinc-700/80">
                    <span className="pointer-events-none absolute left-4 h-6 w-6 rounded-full bg-amber-300/90" />
                    <span className="pointer-events-none absolute right-6 h-7 w-7 rounded-lg bg-emerald-300/90 rotate-12" />
                    <div className="liquid-glass relative z-10 flex items-center gap-2 rounded-full px-3.5 py-1 text-[10px] font-bold text-zinc-900 dark:text-zinc-100">
                      <span>{isEn ? 'Live Glass Preview' : '即時液態玻璃預覽'}</span>
                      <span className="font-mono opacity-75">
                        blur {Math.round(4 + glassDepth * 30)}px
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 輔助提示 */}
              <div className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
                <div>
                  <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                    {isEn ? 'Beginner Hover Hints' : '新手懸停提示'}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {isEn
                      ? 'Show quick tooltips on selected advanced buttons.'
                      : '僅於精選進階按鍵顯示微提示，不干擾畫布節點。'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleBeginnerHints}
                  aria-pressed={beginnerHints}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                    beginnerHints
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {beginnerHints ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* 啟動歡迎導覽與黑畫面教學開關 */}
              <div className="rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                      {isEn ? 'Show Welcome Guide on Startup' : '啟動時顯示歡迎導覽'}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                      {isEn
                        ? 'Turn off to skip the startup modal next time. You can still open the manual via "?" at top-right or replay the tour here.'
                        : '關閉後下次開啟不自動提示；之後仍可點右上角「?」說明欄查說明書，或隨時於此重新開啟。'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOnboardingOnStartup(!showOnboardingOnStartup)}
                    aria-pressed={showOnboardingOnStartup}
                    className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                      showOnboardingOnStartup
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {showOnboardingOnStartup ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReplayTour();
                    }}
                    className="rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700/60 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                  >
                    {isEn ? '🎮 Replay Interactive Spotlight Tour' : '🎮 立即重玩黑畫面互動教學'}
                  </button>
                </div>
              </div>

              {/* 開發人員選項（附密碼鎖與開鎖／上鎖／錯誤搖晃動畫） */}
              <DevOptionsSection
                isEn={isEn}
                onClose={onClose}
                onOpenButtonLab={onOpenButtonLab}
                onOpenNodeLab={onOpenNodeLab}
                onOpenThemeLab={onOpenThemeLab}
                onOpenPerfSandbox={onOpenPerfSandbox}
                onOpenArchInspector={onOpenArchInspector}
              />
            </div>
          ) : (
            <div className="space-y-3">
              {RELEASE_NOTES.map((entry, idx) => (
                <article
                  key={entry.version}
                  className={`rounded-xl border p-3 ${
                    idx === 0
                      ? 'border-zinc-900/80 bg-zinc-50 dark:border-zinc-200/70 dark:bg-zinc-900'
                      : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-950">
                        v{entry.version}
                      </span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        {isEn ? entry.titleEn : entry.titleZh}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                      {entry.date}
                    </span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {(isEn ? entry.highlightsEn : entry.highlightsZh).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* 當前版本與維運通道小字列（置於品牌鋼印正上方，鋼印維持最底層） */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 bg-white/60 px-5 py-1.5 font-mono text-[10px] text-zinc-400 dark:border-zinc-800/70 dark:bg-zinc-950/60 dark:text-zinc-500">
          <div className="flex items-center gap-2">
            <span>{isEn ? 'Version' : '當前版本'}</span>
            <span className="font-bold text-zinc-600 dark:text-zinc-300">v{APP_VERSION}</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={TROUBLESHOOTING_DOC_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-700 hover:underline dark:hover:text-zinc-200"
            >
              {isEn ? 'Troubleshooting ↗' : '排查手冊 ↗'}
            </a>
            <a
              href={buildGithubIssueUrl({ locale })}
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-700 hover:underline dark:hover:text-zinc-200"
            >
              {isEn ? 'Report Issue ↗' : '問題回報 ↗'}
            </a>
          </div>
        </div>

        {/* 永遠固定於設定最下方的品牌鋼印與版權列 */}
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-zinc-200/80 bg-zinc-50/70 px-5 py-3 dark:border-zinc-800/80 dark:bg-zinc-900/60">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-black tracking-[0.14em] text-zinc-900 dark:text-zinc-100">
                cibo
              </span>
              <span className="rounded border border-zinc-300/90 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                OFFICIAL SEAL
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                @CBS nova
              </span>
              <span>·</span>
              <span>© 2026 cibo. All rights reserved.</span>
            </div>
          </div>
          <div
            onPointerMove={(e) => {
              const target = e.currentTarget.firstElementChild;
              if (!(target instanceof HTMLElement)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) return;
              const mx = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
              const my = ((e.clientY - rect.top) / rect.height - 0.5) * 20;
              target.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) scale(1.06)`;
            }}
            onPointerLeave={(e) => {
              const target = e.currentTarget.firstElementChild;
              if (target instanceof HTMLElement) target.style.transform = '';
            }}
            onPointerUp={(e) => {
              const target = e.currentTarget.firstElementChild;
              if (target instanceof HTMLElement) target.style.transform = '';
            }}
            onPointerCancel={(e) => {
              const target = e.currentTarget.firstElementChild;
              if (target instanceof HTMLElement) target.style.transform = '';
            }}
            className="-m-3 shrink-0 p-3"
          >
            <button
              type="button"
              onClick={handleSealClick}
              title={
                sealTaps >= 2
                  ? isEn
                    ? `${5 - sealTaps} more tap(s)… ✨`
                    : `再點 ${5 - sealTaps} 下… ✨`
                  : 'cibo @CBS nova'
              }
              className="group relative block rounded-xl transition-transform duration-200 ease-[var(--ease-spring)] active:scale-95"
            >
              <img
                src="./cibo-whale-seal.jpg"
                alt="cibo @CBS nova"
                className="h-12 w-12 rounded-xl border border-indigo-200/80 object-cover shadow-md transition-shadow duration-200 group-hover:shadow-[0_0_16px_rgba(168,85,247,0.45)] dark:border-indigo-400/40"
              />
              {sealTaps >= 3 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 -right-1.5 rounded-full bg-violet-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow"
                >
                  ✨
                </span>
              ) : null}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
