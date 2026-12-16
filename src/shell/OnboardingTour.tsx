import { useEffect, useRef, useState } from 'react';
import type { ManualMainTab } from './HelpManualModal';
import { usePreferences } from './preferences';
import { StartupStyleShowcase } from './shell-parts/StartupStyleShowcase';

interface TourStep {
  readonly selector: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly descZh: string;
  readonly descEn: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    selector: '[data-tour="tools-nav"]',
    titleZh: '四大核心演算法工具',
    titleEn: 'Four Core Algorithm Tools',
    descZh:
      '在這裡切換「二元樹視覺化」、「自由一般樹」、「圖論演算法」與「應用層面模擬（Huffman 壓縮 / Trie 補全）」。',
    descEn:
      'Switch between Binary Tree, Free General Tree, Graph Algorithms, and App Simulator (Huffman / Trie).',
  },
  {
    selector: '[data-tour="workspace-canvas"]',
    titleZh: '互動演算法畫布',
    titleEn: 'Interactive Algorithm Canvas',
    descZh:
      '滑鼠停在節點上可快速 + 新增或 × 刪除、長按 2 秒直接改資料；支援拖曳平移、滾輪縮放與逐步動畫播放。',
    descEn:
      'Hover nodes to quick-add or delete, hold 2s to edit directly, and pan/zoom or step through algorithm playback.',
  },
  {
    selector: '[data-tour="layout-switch"]',
    titleZh: '1 ～ 4 多工分割視窗',
    titleEn: '1–4 Multi-Pane Workspace',
    descZh:
      '可自由切換 1、2、3、4 視窗同時對照不同資料結構或演算法，並支援多視窗同步播放與一鍵匯出。',
    descEn:
      'Split into 1–4 panes to compare data structures side-by-side with synchronized playback and export.',
  },
  {
    selector: '[data-tour="theme-toggle"]',
    titleZh: '深淺色與視覺風格',
    titleEn: 'Light / Dark & Visual Themes',
    descZh:
      '一鍵切換深淺模式；搭配系統設定可自由切換經典、Apple 液態玻璃、Linear 與 Swiss 四大主題。',
    descEn:
      'Toggle light/dark mode instantly, or switch among Classic, Apple Liquid Glass, Linear, and Swiss themes in Settings.',
  },
  {
    selector: '[data-tour="help-button"]',
    titleZh: '操作說明書（說明欄）',
    titleEn: 'User Manual (Help Panel)',
    descZh:
      '忘記快捷鍵或功能怎麼用？隨時點選這裡的「?」說明欄即可開啟完整雙語說明書與畫布圖例開關。',
    descEn:
      'Click the "?" Help button anytime to open the bilingual manual and toggle canvas legends.',
  },
  {
    selector: '[data-tour="settings-button"]',
    titleZh: '系統設定與啟動導覽開關',
    titleEn: 'Settings & Startup Guide Toggle',
    descZh:
      '可調整液態玻璃風格與深淺度；若之後想重新開啟「啟動歡迎導覽」或再次重玩聚光燈互動教學，都在這裡切換！',
    descEn:
      'Customize Liquid Glass style/depth, re-enable the startup welcome modal, or replay this spotlight tour anytime.',
  },
];

const TOOL_HIGHLIGHTS: ReadonlyArray<{
  readonly zh: string;
  readonly en: string;
  readonly tipZh: string;
  readonly tipEn: string;
}> = [
  {
    zh: '二元樹',
    en: 'Binary Tree',
    tipZh: '支援 BST、Max/Min-Heap、LCRS 轉換、NLR 著色與鏈結串列同步視圖。',
    tipEn: 'BST, Heap, LCRS conversion, NLR coloring, and synced Linked List view.',
  },
  {
    zh: '自由樹',
    en: 'Free Tree',
    tipZh: '不限分枝數與森林模式，支援拉線防成環與一鍵跨工具貼上。',
    tipEn: 'Unrestricted branching & forests with cycle-guarded drag linking.',
  },
  {
    zh: '圖論',
    en: 'Graph',
    tipZh: 'BFS/DFS、Dijkstra、Kruskal MST，支援課本記法 (v, a) / <v, a> 生圖。',
    tipEn: 'BFS/DFS, Dijkstra, Kruskal MST, plus textbook (v, a) / <v, a> input.',
  },
  {
    zh: '應用模擬',
    en: 'App Sim',
    tipZh: 'Huffman 無損壓縮與 Trie 自動補全，支援一鍵將樹匯入畫布渲染。',
    tipEn: 'Interactive Huffman & Trie with one-click export to main canvases.',
  },
];

interface StartupGuideModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onOpenManual: (tab?: ManualMainTab) => void;
  readonly onStartTour: () => void;
  readonly onOpenPerfSettings?: () => void;
}

export function StartupGuideModal({
  open,
  onClose,
  onOpenManual,
  onStartTour,
  onOpenPerfSettings,
}: StartupGuideModalProps) {
  const {
    theme,
    locale,
    devicePerfTier,
    effectivePerfTier,
    showOnboardingOnStartup,
    toggleTheme,
    toggleLocale,
    setShowOnboardingOnStartup,
  } = usePreferences();
  const isEn = locale === 'en';

  if (!open) return null;

  const perfSummary =
    devicePerfTier === 'high'
      ? isEn
        ? 'High-performance device detected'
        : '系統評估：高效能裝置'
      : devicePerfTier === 'low'
        ? isEn
          ? 'Low-power device detected (auto-protected)'
          : '系統評估：效能偏低（建議維持自動／輕量）'
        : isEn
          ? 'Standard device detected'
          : '系統評估：標準效能裝置';

  const modeSummary =
    effectivePerfTier === 'lite'
      ? isEn
        ? 'Lite'
        : '節省效能'
      : effectivePerfTier === 'full'
        ? isEn
          ? 'Full Glass'
          : '高階玻璃'
        : isEn
          ? 'Standard'
          : '標準玻璃';

  return (
    <div
      className="cbs-modal-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-zinc-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Welcome Guide' : '歡迎使用導覽'}
    >
      <div className="cbs-modal-sheet-enter liquid-glass flex max-h-[90vh] w-full max-w-2xl flex-col overflow-y-auto rounded-3xl border border-slate-300/80 p-5 text-slate-900 shadow-2xl dark:border-zinc-700/80 dark:text-zinc-100 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-indigo-100/90 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
              Cibo Supernova
            </span>
            <h2 className="mt-1.5 text-lg font-bold tracking-tight text-slate-950 dark:text-zinc-50 sm:text-xl">
              {isEn ? 'Welcome! Choose how to start' : '歡迎使用！選擇你的上手方式'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isEn ? 'Toggle light or dark mode' : '切換深淺色模式'}
              className="liquid-glass-soft inline-flex items-center gap-1 rounded-full border border-slate-300/70 px-2.5 py-1 text-[11px] font-semibold text-slate-800 transition hover:border-indigo-400 dark:border-zinc-600/80 dark:text-zinc-100"
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
              <span>{theme === 'dark' ? (isEn ? 'Light' : '淺色') : isEn ? 'Dark' : '深色'}</span>
            </button>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={isEn ? 'Switch language' : '切換中英文'}
              className="liquid-glass-soft rounded-full border border-slate-300/70 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-800 transition hover:border-indigo-400 dark:border-zinc-600/80 dark:text-zinc-100"
            >
              {isEn ? '繁中' : 'EN'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : '關閉'}
              className="liquid-glass-soft rounded-full border border-zinc-300/80 px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-100/80 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800/80"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenManual('quickstart');
            }}
            className="group flex flex-col items-start rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500 hover:bg-white hover:shadow-md dark:border-zinc-700/80 dark:bg-zinc-900/70 dark:hover:border-indigo-400"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-slate-200 text-slate-900 dark:bg-zinc-100/15 dark:text-zinc-100" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <span className="mt-2 text-sm font-bold text-slate-950 dark:text-zinc-100">
              {isEn ? '1. Read the Manual' : '1. 自己看說明書'}
            </span>
            <span className="mt-0.5 text-[11px] leading-relaxed text-slate-700 dark:text-zinc-400">
              {isEn
                ? 'Quick start, shortcuts, multi-view tips, and per-tool guides.'
                : '快速瀏覽操作說明書、快捷鍵、多視窗與各工具重點。'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onStartTour();
            }}
            className="group flex flex-col items-start rounded-2xl border border-indigo-300 bg-indigo-50 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500 hover:bg-indigo-100/70 hover:shadow-md dark:border-indigo-400/40 dark:bg-indigo-500/15"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-200/80 text-indigo-800 dark:bg-indigo-400/20 dark:text-indigo-300" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9.5" />
                <polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" />
              </svg>
            </span>
            <span className="mt-2 text-sm font-bold text-indigo-950 dark:text-indigo-200">
              {isEn ? '2. Spotlight Tour' : '2. 聚光燈互動教學'}
            </span>
            <span className="mt-0.5 text-[11px] leading-relaxed text-indigo-950/85 dark:text-indigo-200/80">
              {isEn
                ? 'Spotlight each core area step-by-step to learn the interface.'
                : '聚光燈逐一照亮核心介面，帶你快速認識每個主要功能！'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenManual('glossary');
            }}
            className="group flex flex-col items-start rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-100/70 hover:shadow-md dark:border-emerald-400/35 dark:bg-emerald-500/10"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-200/80 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7.5" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </span>
            <span className="mt-2 text-sm font-bold text-emerald-950 dark:text-emerald-200">
              {isEn ? '3. Visual Glossary' : '3. 名詞解釋百科'}
            </span>
            <span className="mt-0.5 text-[11px] leading-relaxed text-emerald-950/85 dark:text-emerald-200/80">
              {isEn
                ? 'Visual cards for BST, Heap, LCRS & Graphs. Reopen anytime via "?" → Glossary.'
                : '圖解 BST／Heap／LCRS 與圖論術語，忘記隨時點右上「? → 名詞圖解」或與定義速查連動。'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenManual('demo');
            }}
            className="group flex flex-col items-start rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-amber-500 hover:bg-amber-100/70 hover:shadow-md dark:border-amber-400/35 dark:bg-amber-500/10"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            </span>
            <span className="mt-2 text-sm font-bold text-amber-950 dark:text-amber-200">
              {isEn ? '4. Auto Feature Demo' : '4. 自動示範動畫'}
            </span>
            <span className="mt-0.5 text-[11px] leading-relaxed text-amber-950/85 dark:text-amber-200/80">
              {isEn
                ? 'Watch virtual cursor demos of node add, long-press edit & multi-view.'
                : '觀看虛擬滑鼠自動示範新增節點、長按編輯、拉線與多視窗操作。'}
            </span>
          </button>
        </div>

        <StartupStyleShowcase />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300/70 bg-slate-100/70 px-3.5 py-2 text-[11px] dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-1.5 text-slate-700 dark:text-zinc-300">
            <span className="font-semibold">{perfSummary}</span>
            <span className="text-slate-400 dark:text-zinc-500">·</span>
            <span>
              {isEn ? `Current: ${modeSummary}` : `目前效果：${modeSummary}`}
            </span>
          </div>
          {onOpenPerfSettings ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPerfSettings();
              }}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {isEn ? 'Change in Settings →' : '前往設定更改 →'}
            </button>
          ) : null}
        </div>

        <div className="mt-3 rounded-xl border border-slate-300/70 bg-slate-100/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={!showOnboardingOnStartup}
              onChange={(e) => setShowOnboardingOnStartup(!e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
            <span>{isEn ? "Don't show this on startup next time" : '下次開啟軟體時不再提示'}</span>
          </label>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700 dark:text-zinc-400">
            {isEn
              ? 'Note: You can always open the manual from the "?" Help button at the top-right, or re-enable this startup guide in Settings.'
              : '備註：之後若要查看說明書，請點選右上角「?」說明欄；「下次不再提示」開關也可隨時至「系統設定」中重新開啟。'}
          </p>
        </div>
      </div>
    </div>
  );
}

interface SpotlightTourOverlayProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

interface SpotlightBox {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

function buildSpotlightOverlayPath(
  viewportW: number,
  viewportH: number,
  box: SpotlightBox | null,
  radius = 16,
): string {
  const outer = `M0 0 H${viewportW} V${viewportH} H0 Z`;
  if (!box) return outer;
  const r = Math.min(radius, box.width / 2, box.height / 2);
  const { left: x, top: y, width: w, height: h } = box;
  return `${outer} M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
}

function useAnimatedSpotlightBox(target: SpotlightBox | null): SpotlightBox | null {
  const [box, setBox] = useState<SpotlightBox | null>(target);
  const currentRef = useRef<SpotlightBox | null>(target);
  const hasTarget = target !== null;
  const tTop = target?.top ?? 0;
  const tLeft = target?.left ?? 0;
  const tWidth = target?.width ?? 0;
  const tHeight = target?.height ?? 0;

  useEffect(() => {
    if (!hasTarget) {
      currentRef.current = null;
      const frame = window.requestAnimationFrame(() => setBox(null));
      return () => window.cancelAnimationFrame(frame);
    }

    const nextTarget: SpotlightBox = { top: tTop, left: tLeft, width: tWidth, height: tHeight };
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = currentRef.current;

    if (!start || prefersReduced) {
      currentRef.current = nextTarget;
      const frame = window.requestAnimationFrame(() => setBox(nextTarget));
      return () => window.cancelAnimationFrame(frame);
    }

    const duration = 300;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next: SpotlightBox = {
        top: start.top + (nextTarget.top - start.top) * eased,
        left: start.left + (nextTarget.left - start.left) * eased,
        width: start.width + (nextTarget.width - start.width) * eased,
        height: start.height + (nextTarget.height - start.height) * eased,
      };
      currentRef.current = next;
      setBox(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasTarget, tTop, tLeft, tWidth, tHeight]);

  return box;
}

export function SpotlightTourOverlay({ open, onClose }: SpotlightTourOverlayProps) {
  if (!open) return null;
  return <SpotlightTourContent onClose={onClose} />;
}

function SpotlightTourContent({ onClose }: { readonly onClose: () => void }) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [stepIndex, setStepIndex] = useState(0);
  const [toolPreviewIdx, setToolPreviewIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const step = TOUR_STEPS[stepIndex];
    const el = step ? document.querySelector(step.selector) : null;
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }

    const updateRect = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const targetEl = step ? document.querySelector(step.selector) : null;
      if (targetEl instanceof HTMLElement) {
        setRect(targetEl.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };

    updateRect();
    const rafId = window.requestAnimationFrame(updateRect);
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [stepIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        setStepIndex((prev) => {
          if (prev + 1 >= TOUR_STEPS.length) {
            onClose();
            return prev;
          }
          return prev + 1;
        });
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const pad = 8;

  const viewportW = viewport.width;
  const viewportH = viewport.height;

  const targetSpotlight: SpotlightBox | null = rect
    ? (() => {
        const left = Math.max(4, rect.left - pad);
        const top = Math.max(4, rect.top - pad);
        const width = Math.min(Math.max(36, rect.width + pad * 2), Math.max(36, viewportW - left - 4));
        const height = Math.min(Math.max(32, rect.height + pad * 2), Math.max(32, viewportH - top - 4));
        return { top, left, width, height };
      })()
    : null;

  const spotlightStyle = useAnimatedSpotlightBox(targetSpotlight);

  if (!step) return null;

  const estimatedCardHeight = stepIndex === 0 ? 276 : 196;
  const isLargeCanvasTarget = rect !== null && rect.height > viewportH * 0.65;
  const rawCardTop = isLargeCanvasTarget
    ? viewportH - estimatedCardHeight - 28
    : rect
      ? rect.bottom + 18 + estimatedCardHeight < viewportH
        ? rect.bottom + 18
        : rect.top - estimatedCardHeight - 16
      : viewportH / 2 - estimatedCardHeight / 2;
  const cardTop = Math.min(Math.max(16, rawCardTop), Math.max(16, viewportH - estimatedCardHeight - 16));

  const cardLeft = isLargeCanvasTarget
    ? Math.max(16, viewportW - 368)
    : rect
      ? Math.min(Math.max(16, rect.left), Math.max(16, viewportW - 360))
      : Math.max(16, viewportW / 2 - 170);

  return (
    <div
      className="fixed inset-0 z-[80]"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Interactive Spotlight Tour' : '聚光燈互動教學'}
    >
      {/* 純向量 SVG evenodd 聚光燈暗幕（零 mask ID 依賴，由 rAF 與外框像素級同步插值） */}
      <svg
        className="pointer-events-none fixed inset-0 h-full w-full"
        width={viewportW}
        height={viewportH}
        viewBox={`0 0 ${viewportW} ${viewportH}`}
        aria-hidden="true"
      >
        <path
          d={buildSpotlightOverlayPath(viewportW, viewportH, spotlightStyle)}
          fill="rgba(9, 9, 11, 0.72)"
          fillRule="evenodd"
        />
      </svg>

      {/* 高亮發光外框：刻意使用 <span> 而非 <div>，避免被 src/index.css 的 `[role='dialog'] > div` 全域玻璃背景＋模糊樣式污染遮住亮窗 */}
      {spotlightStyle ? (
        <span
          aria-hidden="true"
          style={{
            top: `${spotlightStyle.top}px`,
            left: `${spotlightStyle.left}px`,
            width: `${spotlightStyle.width}px`,
            height: `${spotlightStyle.height}px`,
            boxShadow:
              '0 0 0 3px rgba(255, 255, 255, 0.96), 0 0 26px 6px rgba(129, 140, 248, 0.85)',
          }}
          className="pointer-events-none fixed block rounded-2xl bg-transparent ring-2 ring-amber-300"
        />
      ) : null}

      {/* 步驟氣泡說明卡（保留同一外殼實例，平滑滑動至下一個目標，不再切步閃爍重建） */}
      <div
        style={{
          top: `${cardTop}px`,
          left: `${cardLeft}px`,
          transition: 'top 300ms cubic-bezier(0.22, 1, 0.36, 1), left 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="fixed w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border-2 border-indigo-500/80 bg-white/95 p-4 text-zinc-900 shadow-[0_20px_50px_rgba(0,0,0,0.45),0_0_24px_rgba(129,140,248,0.35)] ring-1 ring-white/40 backdrop-blur-md dark:border-indigo-400/85 dark:bg-zinc-900/95 dark:text-zinc-100"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-300">
            {stepIndex + 1} / {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            {isEn ? 'Skip Tour' : '跳過教學'}
          </button>
        </div>

        <h3 className="mt-2 text-sm font-bold text-zinc-900 dark:text-white">
          {isEn ? step.titleEn : step.titleZh}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          {isEn ? step.descEn : step.descZh}
        </p>

        {stepIndex === 0 ? (
          <div className="mt-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-2 dark:border-indigo-500/30 dark:bg-indigo-950/40">
            <div className="grid grid-cols-4 gap-1">
              {TOOL_HIGHLIGHTS.map((item, idx) => {
                const active = toolPreviewIdx === idx;
                return (
                  <button
                    key={item.en}
                    type="button"
                    onClick={() => setToolPreviewIdx(idx)}
                    className={`rounded-lg px-1.5 py-1 text-[10px] font-bold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white/80 text-zinc-700 hover:bg-white dark:bg-zinc-900/70 dark:text-zinc-300'
                    }`}
                  >
                    {isEn ? item.en : item.zh}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-indigo-900 dark:text-indigo-200">
              {isEn
                ? (TOOL_HIGHLIGHTS[toolPreviewIdx]?.tipEn ?? '')
                : (TOOL_HIGHLIGHTS[toolPreviewIdx]?.tipZh ?? '')}
            </p>
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {isEn ? 'Back' : '上一步'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onClose();
              } else {
                setStepIndex((prev) => prev + 1);
              }
            }}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {isLast ? (isEn ? 'Finish' : '完成教學') : isEn ? 'Next →' : '下一步 →'}
          </button>
        </div>
      </div>
    </div>
  );
}
