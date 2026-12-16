import { useEffect, useRef, useState } from 'react';
import { DevOptionsSection } from './DevOptionsSection';
import { usePreferences } from './preferences';
import { RELEASE_NOTES } from './releaseNotes';
import { SettingsAppearanceSection } from './shell-parts/SettingsAppearanceSection';
import { SettingsBrandFooter } from './shell-parts/SettingsBrandFooter';
import { SettingsPerformanceBetaSection } from './shell-parts/SettingsPerformanceBetaSection';

export type SettingsTab = 'appearance' | 'interface' | 'perf' | 'changelog';

const SETTINGS_TABS: ReadonlyArray<{
  readonly id: SettingsTab;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'appearance', zh: '外觀風格', en: 'Appearance' },
  { id: 'interface', zh: '介面\n與進階', en: 'Interface' },
  { id: 'perf', zh: '效能與 Beta', en: 'Perf / Beta' },
  { id: 'changelog', zh: '更新日誌', en: 'Changelog' },
];

interface SettingsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly initialSection?: SettingsTab;
  readonly onOpenButtonLab: () => void;
  readonly onOpenNodeLab: () => void;
  readonly onOpenThemeLab: () => void;
  readonly onOpenPerfSandbox: () => void;
  readonly onOpenWhaleLab: () => void;
  readonly onOpenArchInspector: () => void;
  readonly onToggleThemeWithCurtain: () => void;
  readonly onOpenStartupGuide: () => void;
}

export function SettingsModal({
  open,
  onClose,
  initialSection = 'appearance',
  onOpenButtonLab,
  onOpenNodeLab,
  onOpenThemeLab,
  onOpenPerfSandbox,
  onOpenWhaleLab,
  onOpenArchInspector,
  onToggleThemeWithCurtain,
  onOpenStartupGuide,
}: SettingsModalProps) {
  const {
    locale,
    beginnerHints,
    showCanvasLegend,
    showOnboardingOnStartup,
    toggleBeginnerHints,
    toggleCanvasLegend,
    setShowOnboardingOnStartup,
  } = usePreferences();
  const isEn = locale === 'en';
  const [section, setSection] = useState<SettingsTab>(initialSection);
  const [tabDir, setTabDir] = useState<'next' | 'prev'>('next');
  const contentScrollRef = useRef<HTMLDivElement | null>(null);

  const handleSelectSection = (nextSection: SettingsTab) => {
    const curIdx = SETTINGS_TABS.findIndex((t) => t.id === section);
    const nextIdx = SETTINGS_TABS.findIndex((t) => t.id === nextSection);
    setTabDir(nextIdx >= curIdx ? 'next' : 'prev');
    setSection(nextSection);
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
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

  const activeIdx = SETTINGS_TABS.findIndex((t) => t.id === section);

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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Preferences · v{RELEASE_NOTES[0]?.version}
            </p>
            <h2 className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Settings' : '系統設定'}
            </h2>
          </div>

          <div className="flex flex-1 items-center gap-2">
            <div
              data-sound-layer="tab"
              className="relative inline-grid grid-cols-4 rounded-lg bg-zinc-200/80 p-0.5 dark:bg-zinc-800"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/4)] rounded-md bg-white shadow-xs dark:bg-zinc-700"
                style={{
                  transform: `translateX(${Math.max(0, activeIdx) * 100}%)`,
                  transition: 'transform 280ms var(--ease-spring)',
                }}
              />
              {SETTINGS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectSection(tab.id)}
                  className={`relative z-10 whitespace-pre-line px-2.5 py-1 text-[11px] leading-tight font-bold transition-colors ${
                    section === tab.id
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {isEn ? tab.en : tab.zh}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ml-auto shrink-0 rounded-md px-2 py-1 font-mono text-xs font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              ESC
            </button>
          </div>
        </div>

        <div ref={contentScrollRef} className="flex-1 overflow-y-auto overflow-x-clip p-5 text-xs">
          <div
            key={section}
            className={tabDir === 'next' ? 'cbs-settings-tab-enter-next' : 'cbs-settings-tab-enter-prev'}
          >
          {section === 'appearance' ? (
            <SettingsAppearanceSection onToggleThemeWithCurtain={onToggleThemeWithCurtain} />
          ) : null}

          {section === 'perf' ? <SettingsPerformanceBetaSection /> : null}

          {section === 'interface' ? (
            <div className="space-y-3.5">
              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {isEn ? 'Workspace & Guidance' : '畫布輔助與新手導覽'}
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
                    <div>
                      <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                        {isEn ? 'Canvas Corner Legend' : '畫布左下資訊圖例'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-500">
                        {isEn ? 'Show quick node/edge legend on all canvases.' : '在全站 5 大畫布左下角顯示操作圖例。'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleCanvasLegend}
                      aria-pressed={showCanvasLegend}
                      className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                        showCanvasLegend
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {showCanvasLegend ? 'ON' : 'OFF'}
                    </button>
                  </div>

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
                      className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold transition ${
                        beginnerHints
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {beginnerHints ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-zinc-800 dark:text-zinc-100">
                          {isEn ? 'Show Welcome Guide on Startup' : '啟動時顯示歡迎導覽'}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                          {isEn
                            ? 'Skip the startup modal next time; reopen the welcome guide menu anytime below.'
                            : '關閉後下次開啟不自動提示，仍可隨時於此重新開啟歡迎導覽選單。'}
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
                          onOpenStartupGuide();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700/60 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                      >
                        <span>{isEn ? 'Reopen Welcome Guide Menu' : '重新查看歡迎導覽選單'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {isEn ? 'Advanced & Diagnostics' : '進階實驗與系統診斷'}
                </p>
                <DevOptionsSection
                  isEn={isEn}
                  onClose={onClose}
                  onOpenButtonLab={onOpenButtonLab}
                  onOpenNodeLab={onOpenNodeLab}
                  onOpenThemeLab={onOpenThemeLab}
                  onOpenPerfSandbox={onOpenPerfSandbox}
                  onOpenWhaleLab={onOpenWhaleLab}
                  onOpenArchInspector={onOpenArchInspector}
                />
              </div>
            </div>
          ) : null}

          {section === 'changelog' ? (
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
          ) : null}
          </div>
        </div>

        <SettingsBrandFooter locale={locale} />
      </div>
    </div>
  );
}
