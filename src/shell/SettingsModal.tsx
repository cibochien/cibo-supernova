import { useEffect, useState } from 'react';
import { usePreferences, type UiSkin } from './preferences';
import { RELEASE_NOTES } from './releaseNotes';

interface SettingsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onOpenButtonLab: () => void;
}

const SKIN_CHOICES: ReadonlyArray<{ readonly id: UiSkin; readonly zh: string; readonly en: string }> = [
  { id: 'default', zh: '經典 Slate', en: 'Classic Slate' },
  { id: 'apple', zh: 'Apple 紙白', en: 'Apple Paper' },
  { id: 'geist', zh: 'Linear 極致', en: 'Linear Geist' },
  { id: 'swiss', zh: 'Swiss 工業', en: 'Swiss Orange' },
];

export function SettingsModal({ open, onClose, onOpenButtonLab }: SettingsModalProps) {
  const {
    locale,
    theme,
    uiSkin,
    beginnerHints,
    toggleTheme,
    toggleLocale,
    setUiSkin,
    toggleBeginnerHints,
  } = usePreferences();
  const isEn = locale === 'en';
  const [section, setSection] = useState<'general' | 'changelog'>('general');
  const [devExpanded, setDevExpanded] = useState<boolean>(false);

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
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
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
                      onClick={toggleTheme}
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

              {/* 開發人員選項（收納所有實驗性功能與 UI 試錯工具） */}
              <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  data-sound-layer="tab"
                  onClick={() => setDevExpanded((prev) => !prev)}
                  aria-expanded={devExpanded}
                  className="flex w-full items-center justify-between bg-zinc-50 px-3 py-2.5 text-left transition hover:bg-zinc-100 dark:bg-zinc-900/80 dark:hover:bg-zinc-900"
                >
                  <span className="font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-200">
                    {isEn ? 'Developer Options' : '開發人員選項'}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {devExpanded ? '▴' : '▾'}
                  </span>
                </button>
                {devExpanded ? (
                  <div className="animate-modal-spring space-y-2 border-t border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                          {isEn ? 'UI Craft & Animation Lab' : 'UI 動效與按鍵實驗室'}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {isEn
                            ? 'Sandbox for testing button physics, Liquid Glass, and audio layers.'
                            : '測試按鍵手感、液態玻璃、分層音效與實驗性元件。'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenButtonLab();
                        }}
                        className="btn-craft-linear shrink-0 rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-1.5 font-mono text-[11px] font-bold text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                      >
                        OPEN
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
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
      </div>
    </div>
  );
}
