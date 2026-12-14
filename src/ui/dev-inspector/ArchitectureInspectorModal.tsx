import { useEffect, useState } from 'react';
import { ARCHITECTURE_REGISTRY } from '../../logic/dev-inspector/architectureRegistry';
import langStatsJson from '../../logic/dev-inspector/langStats.generated.json';
import { LANGUAGE_META } from '../../logic/dev-inspector/langStatsCore';
import type { LanguageStats, LiveStatusKind } from '../../logic/dev-inspector/types';
import { usePreferences } from '../../shell/preferences';
import { DsDictionaryDrawer } from './DsDictionaryDrawer';
import { InfoPopoverButton } from './InfoPopoverButton';
import { LangPieChartSvg } from './LangPieChartSvg';

export interface ArchitectureInspectorModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onBackToSettings?: () => void;
  readonly activePaneCount: number;
  readonly registeredToolCount: number;
}

const STATS = langStatsJson as LanguageStats;

function formatLiveStatus(
  status: LiveStatusKind,
  activePaneCount: number,
  registeredToolCount: number,
  isEn: boolean,
): string {
  if (status.kind === 'static') return status.label;
  if (status.metricKey === 'activePanes') {
    return isEn ? `Live: ${activePaneCount} active pane(s)` : `即時：目前開啟 ${activePaneCount} 格視窗`;
  }
  return isEn ? `Live: ${registeredToolCount} tools registered` : `即時：已註冊 ${registeredToolCount} 項工具`;
}

/**
 * 開發者選項：系統架構與資料結構監測面板（Architecture Inspector）。
 * 唯讀檢視專案語言佔比、大部件資料結構與小部件下鑽，零侵入核心演算法。
 */
export function ArchitectureInspectorModal({
  open,
  onClose,
  onBackToSettings,
  activePaneCount,
  registeredToolCount,
}: ArchitectureInspectorModalProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [expandedId, setExpandedId] = useState<string | null>(ARCHITECTURE_REGISTRY[0]?.id ?? null);
  const [dictOpen, setDictOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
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
      aria-label={isEn ? 'Architecture Inspector' : '系統架構與資料結構監測面板'}
      onClick={onClose}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter liquid-glass flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200/80 shadow-2xl dark:border-zinc-800/80"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400">
              Developer Inspector · Read-Only · Zero-Invasion
            </p>
            <h2 className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'System Architecture & Data Structure Inspector' : '系統架構與資料結構監測面板'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDictOpen((prev) => !prev)}
              aria-expanded={dictOpen}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                dictOpen
                  ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500 dark:text-zinc-950'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
              }`}
            >
              {isEn ? '📖 DS Dictionary' : '📖 資料結構字典'}
            </button>
            {onBackToSettings ? (
              <button
                type="button"
                onClick={onBackToSettings}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {isEn ? '← Settings' : '← 返回設定'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {isEn ? 'Close' : '關閉'}
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs">
          {dictOpen ? <DsDictionaryDrawer isEn={isEn} /> : null}
          <LangPieChartSvg stats={STATS} isEn={isEn} />

          <div className="space-y-2.5">
            {ARCHITECTURE_REGISTRY.map((macro) => {
              const isOpen = expandedId === macro.id;
              const langMeta = LANGUAGE_META[macro.primaryLanguage];
              return (
                <div
                  key={macro.id}
                  className="rounded-xl border border-zinc-200 bg-white transition dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setExpandedId(isOpen ? null : macro.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedId(isOpen ? null : macro.id);
                      }
                    }}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {macro.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] dark:border-zinc-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: langMeta.color }}
                          />
                          {langMeta.label}
                        </span>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {formatLiveStatus(macro.liveStatus, activePaneCount, registeredToolCount, isEn)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[10px]">
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200">
                          DS · {macro.dataStructure}
                        </span>
                        <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200">
                          Time · {macro.timeComplexity}
                        </span>
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200">
                          Space · {macro.spaceComplexity}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <InfoPopoverButton
                        title={macro.name}
                        explanation={macro.explanation}
                        isEn={isEn}
                      />
                      <span className="font-mono text-[10px] text-zinc-400">
                        {isOpen ? '▲' : '▼'} {macro.microComponents.length}
                      </span>
                    </div>
                  </div>

                  {isOpen ? (
                    <div className="space-y-1.5 border-t border-zinc-200/80 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/40">
                      {macro.microComponents.map((micro) => {
                        const mLang = LANGUAGE_META[micro.language];
                        return (
                          <div
                            key={micro.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200/80 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-zinc-800 dark:text-zinc-100">
                                  {micro.name}
                                </span>
                                <span className="font-mono text-[10px] text-zinc-400">
                                  {micro.filePath}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[10px]">
                                <span
                                  className="font-bold"
                                  style={{ color: mLang.color }}
                                >
                                  {mLang.label}
                                </span>
                                <span className="rounded border border-emerald-200 bg-emerald-50/90 px-1.5 py-0.5 font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                                  DS · {micro.dataStructure}
                                </span>
                                <span className="rounded border border-sky-200 bg-sky-50/90 px-1.5 py-0.5 font-semibold text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200">
                                  Time · {micro.timeComplexity}
                                </span>
                                <span className="rounded border border-amber-200 bg-amber-50/90 px-1.5 py-0.5 font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
                                  Space · {micro.spaceComplexity}
                                </span>
                              </div>
                            </div>
                            <InfoPopoverButton
                              title={micro.name}
                              explanation={micro.explanation}
                              isEn={isEn}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
