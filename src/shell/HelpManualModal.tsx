import { useEffect, useState } from 'react';
import {
  dispatchStartLiveDemo,
  LIVE_DEMO_SCENARIOS,
} from './shell-parts/liveDemoEngine';
import { GlossarySandboxPanel } from '../ui/glossary/GlossarySandboxPanel';
import type { ManualTabTarget } from '../ui/glossary/glossaryData';
import { AllFeaturesPanel } from '../ui/manual-catalog/AllFeaturesPanel';
import type { FeatureCatalogItem } from '../ui/manual-catalog/featureCatalogData';
import {
  ToolGuidesSubPanel,
  type ToolGuideSubTab,
} from '../ui/manual-catalog/ToolGuidesSubPanel';
import { dispatchLocateFeature } from './FeatureLocatorOverlay';
import { usePreferences } from './preferences';
import { ThemeIcon, type ThemeIconName } from './ThemeIcon';

export type ManualMainTab = 'quickstart' | 'all-features' | 'glossary' | 'guides';

interface HelpManualModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly activeToolId?: string;
  readonly onSelectTool?: (toolId: string) => void;
  readonly onReplayTour?: () => void;
  readonly initialTab?: ManualMainTab;
}

const MAIN_TABS: ReadonlyArray<{
  readonly id: ManualMainTab;
  readonly icon: ThemeIconName;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'quickstart', icon: 'bolt', zh: '快速上手', en: 'Quick Start' },
  { id: 'guides', icon: 'compass', zh: '自動演示與指南', en: 'Auto Demo & Guides' },
  { id: 'glossary', icon: 'book', zh: '名詞圖解', en: 'Glossary' },
  { id: 'all-features', icon: 'library', zh: '所有功能', en: 'All Features' },
];

export function HelpManualModal({
  open,
  onClose,
  activeToolId,
  onSelectTool,
  onReplayTour,
  initialTab = 'quickstart',
}: HelpManualModalProps) {
  const { locale, beginnerHints, toggleBeginnerHints, showCanvasLegend, toggleCanvasLegend } =
    usePreferences();
  const isEn = locale === 'en';
  const [selectedTab, setSelectedTab] = useState<{
    readonly base: ManualMainTab;
    readonly current: ManualMainTab;
  }>({ base: initialTab, current: initialTab });
  const tab: ManualMainTab = selectedTab.base === initialTab ? selectedTab.current : initialTab;
  const setTab = (next: ManualMainTab) => setSelectedTab({ base: initialTab, current: next });
  const [guideSubTab, setGuideSubTab] = useState<ToolGuideSubTab>('tree');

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

  const jumpFromGlossary = (target: ManualTabTarget) => {
    if (target === 'quickstart') {
      setTab('quickstart');
      return;
    }
    setTab('guides');
    setGuideSubTab(target);
  };

  const handleLocateFeature = (item: FeatureCatalogItem) => {
    if (item.toolId && onSelectTool && activeToolId !== item.toolId) {
      onSelectTool(item.toolId);
    }
    onClose();
    dispatchLocateFeature({
      selector: item.locatorSelector,
      title: isEn ? item.titleEn : item.titleZh,
      tip: isEn ? item.tipEn : item.tipZh,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'User Manual' : '操作說明書'}
      onClick={onClose}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-700">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900 dark:text-slate-100">
              <ThemeIcon name="book" className="h-4 w-4 shrink-0" />
              <span>{isEn ? 'Cibo Supernova — User Manual' : 'Cibo Supernova — 操作說明書'}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Quick start, auto demos, visual glossary, and per-tool guides.'
                : '快速上手、自動示範、名詞圖解百科與各工具重點指南。'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close manual' : '關閉說明書'}
            title="ESC"
            className="rounded-lg px-2 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* 精簡 4 顆主分頁列 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-wrap gap-1">
            {MAIN_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  tab === item.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <ThemeIcon name={item.icon} />
                <span>{isEn ? item.en : item.zh}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleCanvasLegend}
              aria-pressed={showCanvasLegend}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                showCanvasLegend
                  ? 'border-emerald-500/80 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isEn ? `Legend ${showCanvasLegend ? 'ON' : 'OFF'}` : `圖例：${showCanvasLegend ? '開' : '關'}`}
            </button>
            <button
              type="button"
              onClick={toggleBeginnerHints}
              aria-pressed={beginnerHints}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                beginnerHints
                  ? 'border-indigo-500/80 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isEn ? `Hints ${beginnerHints ? 'ON' : 'OFF'}` : `提示：${beginnerHints ? '開' : '關'}`}
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {tab === 'quickstart' ? (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    {isEn ? '1. Build & Switch Views' : '1. 建樹與四種視圖'}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {isEn
                      ? 'Use Random Tree or File/AI Import, then toggle Binary Tree, Pointers, Linked List, and LCRS views.'
                      : '用真隨機產樹或檔案／AI 提示詞建樹，隨時切換二元樹、指標結構、鏈結串列與 LCRS。'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    {isEn ? '2. Ghost Add & 2s Edit' : '2. 虛影新增與長按改值'}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {isEn
                      ? 'Hover "+" for ghost node preview, click "×" to delete, hold 2s to edit with BST/Heap rule guards.'
                      : '懸停節點「+」浮現虛影預覽新增、「×」刪除、長按 2 秒改值，BST／Heap 自動規則防呆。'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    {isEn ? '3. NLR Focus & Multi-View' : '3. 走訪著色與多工對照'}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {isEn
                      ? 'Toggle NLR coloring & Subtree Focus in Traversal, press Space to play, or split into 1–4 panes.'
                      : '走訪頁可開 NLR 著色與動態聚焦子樹，按 Space 播放，並支援 1～4 視窗複製貼上與匯出。'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2.5 dark:border-indigo-800/60 dark:bg-indigo-950/35">
                <p className="text-slate-700 dark:text-slate-200">
                  {isEn
                    ? '💡 Click the active tab again to collapse toolbars, or replay the spotlight tour anytime.'
                    : '💡 再點一次目前頁籤可收合面板放大畫布；需要引導也可隨時重玩聚光燈互動教學。'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('guides')}
                    className="cbs-diamond-surface inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-300/80 bg-white/90 px-3 py-1.5 text-[11px] font-bold text-indigo-700 shadow-xs transition hover:border-indigo-500 hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-900/80 dark:text-indigo-300"
                  >
                    <span>{isEn ? 'Watch Live Auto-Demo →' : '前往實機自動演示 →'}</span>
                  </button>
                  {onReplayTour ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onReplayTour();
                      }}
                      className="cbs-diamond-surface inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-indigo-500"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9.5" />
                        <polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" />
                      </svg>
                      <span>{isEn ? 'Replay Spotlight Tour' : '立即重玩聚光燈互動教學'}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {tab === 'all-features' ? (
            <AllFeaturesPanel isEn={isEn} onLocateFeature={handleLocateFeature} />
          ) : null}

          {tab === 'glossary' ? (
            <GlossarySandboxPanel
              isEn={isEn}
              activeToolId={activeToolId}
              onJumpToManualTab={jumpFromGlossary}
              onJumpToTool={
                onSelectTool
                  ? (toolId) => {
                      onSelectTool(toolId);
                      onClose();
                    }
                  : undefined
              }
            />
          ) : null}

          {tab === 'guides' ? (
            <div className="space-y-4">
              <div className="cbs-diamond-surface rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-3.5 dark:border-indigo-500/30 dark:bg-indigo-950/35">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                      {isEn
                        ? 'Live Interactive Auto-Demo (Real Canvas)'
                        : '實機自動操作演示（幽靈游標＋聚光燈即時解說）'}
                    </h4>
                    <p className="mt-0.5 text-[11px] text-indigo-900/75 dark:text-indigo-200/75">
                      {isEn
                        ? 'Click any scenario to close this guide and watch the real UI operate step-by-step (press ESC anytime to stop).'
                        : '點擊任一劇本將自動關閉說明書並於真實畫布逐步演示（隨時按 ESC 或點擊空白處即可中止）。'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {LIVE_DEMO_SCENARIOS.map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        dispatchStartLiveDemo(scenario.id);
                      }}
                      title={isEn ? scenario.labelEn : scenario.labelZh}
                      className="cbs-marquee-host cbs-diamond-surface btn-craft-linear flex items-center justify-between gap-2.5 rounded-xl border border-indigo-300/80 bg-white/90 px-3 py-2.5 text-left text-xs font-semibold text-slate-900 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-500 hover:shadow-md dark:border-indigo-500/40 dark:bg-slate-900/80 dark:text-slate-100"
                    >
                      <span className="cbs-marquee-viewport min-w-0 flex-1">
                        <span className="cbs-marquee-track">
                          {isEn ? scenario.labelEn : scenario.labelZh}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                        {isEn ? scenario.badgeEn : scenario.badgeZh}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <ToolGuidesSubPanel
                isEn={isEn}
                subTab={guideSubTab}
                onChangeSubTab={setGuideSubTab}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
