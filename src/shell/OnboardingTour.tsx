import { useEffect, useState } from 'react';
import { usePreferences } from './preferences';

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
      '可調整液態玻璃風格與深淺度；若之後想重新開啟「啟動歡迎導覽」或再次重玩黑畫面教學，都在這裡切換！',
    descEn:
      'Customize Liquid Glass style/depth, re-enable the startup welcome modal, or replay this spotlight tour anytime.',
  },
];

interface StartupGuideModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onOpenManual: () => void;
  readonly onStartTour: () => void;
}

export function StartupGuideModal({
  open,
  onClose,
  onOpenManual,
  onStartTour,
}: StartupGuideModalProps) {
  const { locale, showOnboardingOnStartup, setShowOnboardingOnStartup } = usePreferences();
  const isEn = locale === 'en';

  if (!open) return null;

  return (
    <div
      className="cbs-modal-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Welcome Guide' : '歡迎使用導覽'}
    >
      <div className="cbs-modal-sheet-enter liquid-glass flex w-full max-w-xl flex-col overflow-hidden rounded-3xl p-6 text-zinc-900 shadow-2xl dark:text-zinc-100">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Cibo Supernova
            </span>
            <h2 className="mt-2 text-xl font-bold tracking-tight">
              {isEn ? 'Welcome! Choose how to get started' : '歡迎使用！選擇你的上手方式'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {isEn
                ? 'Explore trees, graphs, and real-world data structures visually. Pick a quick guide below or jump straight in.'
                : '透過互動畫布與即時動畫探索二元樹、自由樹、圖論與實戰應用。選擇下方任一導覽快速上手，或直接開始使用。'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : '關閉'}
            className="rounded-lg border border-zinc-300/80 px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenManual();
            }}
            className="group flex flex-col items-start rounded-2xl border border-zinc-200/90 bg-white/75 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-zinc-700/80 dark:bg-zinc-900/70 dark:hover:border-indigo-400"
          >
            <span className="text-2xl" aria-hidden="true">
              📖
            </span>
            <span className="mt-2.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Read the Manual Myself' : '自己看說明書'}
            </span>
            <span className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'Open the full structured user manual with shortcuts, canvas tips, and tool overview.'
                : '直接開啟完整圖文操作說明書，自由瀏覽快捷鍵、畫布互動與各工具重點。'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onStartTour();
            }}
            className="group flex flex-col items-start rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500 hover:bg-indigo-500/15 hover:shadow-md dark:border-indigo-400/40 dark:bg-indigo-500/15"
          >
            <span className="text-2xl" aria-hidden="true">
              🎮
            </span>
            <span className="mt-2.5 text-sm font-bold text-indigo-700 dark:text-indigo-200">
              {isEn ? 'Interactive Spotlight Tour' : '黑畫面互動教學'}
            </span>
            <span className="mt-1 text-[11px] leading-relaxed text-indigo-900/75 dark:text-indigo-200/80">
              {isEn
                ? 'Dim the screen and spotlight every core feature step-by-step.'
                : '全畫面暗幕聚光燈，逐一高亮介紹每個主要功能！'}
            </span>
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-zinc-200/80 bg-zinc-50/75 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={!showOnboardingOnStartup}
              onChange={(e) => setShowOnboardingOnStartup(!e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
            <span>{isEn ? "Don't show this on startup next time" : '下次開啟軟體時不再提示'}</span>
          </label>
          <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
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

export function SpotlightTourOverlay({ open, onClose }: SpotlightTourOverlayProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const updateRect = () => {
      const step = TOUR_STEPS[stepIndex];
      const el = step ? document.querySelector(step.selector) : null;
      if (el instanceof HTMLElement) {
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [open, stepIndex]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  if (!step) return null;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const pad = 8;

  const spotlightStyle = rect
    ? {
        top: Math.max(4, rect.top - pad),
        left: Math.max(4, rect.left - pad),
        width: Math.max(36, rect.width + pad * 2),
        height: Math.max(32, rect.height + pad * 2),
      }
    : null;

  const cardTop = rect
    ? rect.bottom + 18 + 180 < window.innerHeight
      ? rect.bottom + 18
      : Math.max(16, rect.top - 196)
    : Math.max(24, window.innerHeight / 2 - 90);

  const cardLeft = rect
    ? Math.min(Math.max(16, rect.left), Math.max(16, window.innerWidth - 360))
    : Math.max(16, window.innerWidth / 2 - 170);

  return (
    <div
      className="cbs-modal-backdrop-enter fixed inset-0 z-[80]"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Interactive Tutorial' : '互動黑畫面教學'}
    >
      {/* 暗幕背景與高亮度平滑移動聚光燈鏤空框 */}
      {spotlightStyle ? (
        <div
          style={{
            top: `${spotlightStyle.top}px`,
            left: `${spotlightStyle.left}px`,
            width: `${spotlightStyle.width}px`,
            height: `${spotlightStyle.height}px`,
            boxShadow:
              '0 0 0 3px rgba(255, 255, 255, 0.95), 0 0 28px 6px rgba(129, 140, 248, 0.85), 0 0 0 9999px rgba(9, 9, 11, 0.8)',
            transition: 'all 340ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="pointer-events-none fixed rounded-2xl ring-2 ring-amber-300"
        />
      ) : (
        <div className="fixed inset-0 bg-zinc-950/80" />
      )}

      {/* 步驟氣泡說明卡 */}
      <div
        key={stepIndex}
        style={{
          top: `${cardTop}px`,
          left: `${cardLeft}px`,
          transition: 'top 320ms cubic-bezier(0.22, 1, 0.36, 1), left 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="cbs-modal-sheet-enter fixed w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border-2 border-indigo-400/85 bg-zinc-900/95 p-4 text-zinc-100 shadow-[0_20px_50px_rgba(0,0,0,0.65),0_0_24px_rgba(129,140,248,0.35)] ring-1 ring-white/20 backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-300">
            {stepIndex + 1} / {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-semibold text-zinc-400 hover:text-white"
          >
            {isEn ? 'Skip Tour' : '跳過教學'}
          </button>
        </div>

        <h3 className="mt-2 text-sm font-bold text-white">
          {isEn ? step.titleEn : step.titleZh}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-300">
          {isEn ? step.descEn : step.descZh}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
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
            className="rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-400"
          >
            {isLast ? (isEn ? 'Finish' : '完成教學') : isEn ? 'Next →' : '下一步 →'}
          </button>
        </div>
      </div>
    </div>
  );
}
