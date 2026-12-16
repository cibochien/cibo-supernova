import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { usePreferences } from './preferences';
import { playSoftSnap, playWhaleSong } from './sound';
import {
  dispatchGlobalPlaybackSpeed,
  dispatchSupernovaFitAll,
  STARLIGHT_EGG_EVENT,
} from './supernovaEvents';
import { SupernovaWhaleOverlay } from './SupernovaWhaleOverlay';

const StarryWhaleFlybyOverlay = lazy(() =>
  import('../ui/visuals/StarryWhaleFlybyOverlay').then((m) => ({
    default: m.StarryWhaleFlybyOverlay,
  })),
);

const SWISS_SPEED_PRESETS: ReadonlyArray<{ readonly label: string; readonly speedMs: number }> = [
  { label: '0.5x', speedMs: 1100 },
  { label: '1.0x', speedMs: 550 },
  { label: '1.5x', speedMs: 367 },
  { label: '2.0x', speedMs: 275 },
  { label: '3.0x', speedMs: 183 },
];

export interface ThemeDelightOverlayProps {
  readonly onOpenCommandPalette: () => void;
}

/**
 * 各主題專屬實用微互動與 Supernova 鯨魚星空彩蛋浮層：
 * - 🐋 全主題／Apple：連點 5 下 cibo 鋼印，超新星鯨魚低鳴挾帶紫藍星空飛越並全場歸位
 * - ⌨️ Linear Geist：底部中置終端 HUD，點擊開啟 ⌘K 極速指令列
 * - ⚙️ Swiss 工業：底部棘輪齒輪，每點 45° 步進切換全站動畫倍速（0.5x ~ 3.0x）
 * - 📐 經典 Slate：底部「講義白紙」高對比模式一鍵切換，方便考卷／筆記截圖
 */
type WhaleEggState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'classic-2d'; readonly seq: number }
  | { readonly kind: 'starry-3d'; readonly seq: number };

export function ThemeDelightOverlay({ onOpenCommandPalette }: ThemeDelightOverlayProps) {
  const { uiSkin, locale, theme } = usePreferences();
  const isEn = locale === 'en';
  const [whaleEgg, setWhaleEgg] = useState<WhaleEggState>({ kind: 'idle' });
  const [swissSpeedIdx, setSwissSpeedIdx] = useState<number>(1);
  const [swissGearStep, setSwissGearStep] = useState<number>(0);
  const [examPaperMode, setExamPaperMode] = useState<boolean>(false);

  const handle3dComplete = useCallback(() => {
    setWhaleEgg({ kind: 'idle' });
  }, []);

  useEffect(() => {
    let fitTimer: number | null = null;
    let dismissTimer: number | null = null;
    let seqCounter = 0;

    const onEgg = () => {
      seqCounter += 1;
      const use3d = Math.random() < 0.5;
      if (dismissTimer !== null) {
        window.clearTimeout(dismissTimer);
        dismissTimer = null;
      }

      if (use3d) {
        setWhaleEgg({ kind: 'starry-3d', seq: seqCounter });
      } else {
        setWhaleEgg({ kind: 'classic-2d', seq: seqCounter });
        playWhaleSong(0.85);
        dismissTimer = window.setTimeout(() => {
          setWhaleEgg({ kind: 'idle' });
          dismissTimer = null;
        }, 5600);
      }

      if (fitTimer !== null) window.clearTimeout(fitTimer);
      fitTimer = window.setTimeout(() => {
        dispatchSupernovaFitAll();
        fitTimer = null;
      }, use3d ? 2400 : 1350);
    };

    window.addEventListener(STARLIGHT_EGG_EVENT, onEgg);
    return () => {
      window.removeEventListener(STARLIGHT_EGG_EVENT, onEgg);
      if (fitTimer !== null) window.clearTimeout(fitTimer);
      if (dismissTimer !== null) window.clearTimeout(dismissTimer);
    };
  }, []);

  useEffect(() => {
    const active = uiSkin === 'default' && examPaperMode;
    document.documentElement.dataset.examPaper = active ? 'true' : 'false';
    return () => {
      document.documentElement.dataset.examPaper = 'false';
    };
  }, [uiSkin, examPaperMode]);

  const currentSwissPreset = SWISS_SPEED_PRESETS[swissSpeedIdx] ?? {
    label: '1.0x',
    speedMs: 550,
  };

  return (
    <>
      <SupernovaWhaleOverlay
        seq={whaleEgg.kind === 'classic-2d' ? whaleEgg.seq : 0}
        isEn={isEn}
      />
      {whaleEgg.kind === 'starry-3d' ? (
        <Suspense fallback={null}>
          <StarryWhaleFlybyOverlay
            key={whaleEgg.seq}
            active
            theme={theme}
            onComplete={handle3dComplete}
          />
        </Suspense>
      ) : null}

      {uiSkin === 'geist' ? (
        <div className="pointer-events-none fixed bottom-2 right-3 z-30 hidden md:flex">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title={isEn ? 'Open Command Palette (⌘K / Ctrl+K)' : '開啟極速指令列（⌘K / Ctrl+K）'}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-zinc-300/80 bg-zinc-950/88 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-zinc-200 shadow-md backdrop-blur-md transition hover:border-emerald-400/70 hover:text-white dark:border-zinc-700/90"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            <span>GEIST //</span>
            <span className="text-zinc-300">
              {isEn ? 'Command Palette' : '極速指令列'}
            </span>
            <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] text-emerald-300">
              ⌘K
            </kbd>
          </button>
        </div>
      ) : null}

      {uiSkin === 'swiss' ? (
        <div className="pointer-events-none fixed bottom-2 right-3 z-30 hidden md:flex">
          <button
            type="button"
            data-skip-ui-click="true"
            onClick={() => {
              const nextIdx = (swissSpeedIdx + 1) % SWISS_SPEED_PRESETS.length;
              setSwissSpeedIdx(nextIdx);
              setSwissGearStep((prev) => prev + 1);
              const preset = SWISS_SPEED_PRESETS[nextIdx];
              if (preset) dispatchGlobalPlaybackSpeed(preset.speedMs);
              playSoftSnap(0.7);
            }}
            title={
              isEn
                ? 'Swiss Speed Dial · Click to cycle playback speed (0.5x–3.0x)'
                : 'Swiss 機械倍速旋鈕・點擊步進切換播放速度（0.5x～3.0x）'
            }
            className="pointer-events-auto inline-flex items-center gap-2 rounded-sm border border-zinc-900 bg-white/95 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.12em] text-zinc-900 shadow-sm transition hover:border-orange-600 dark:border-zinc-400 dark:bg-zinc-900/95 dark:text-zinc-100"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
              className="text-orange-600 transition-transform duration-200 ease-out"
              style={{ transform: `rotate(${swissGearStep * 45}deg)` }}
            >
              <circle cx="12" cy="12" r="3.5" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
            </svg>
            <span>SWISS SPEED · {currentSwissPreset.label}</span>
          </button>
        </div>
      ) : null}

      {uiSkin === 'default' ? (
        <div className="pointer-events-none fixed bottom-2 right-3 z-30 hidden md:flex">
          <button
            type="button"
            onClick={() => setExamPaperMode((prev) => !prev)}
            title={
              isEn
                ? 'Toggle high-contrast white paper mode for exams & handouts'
                : '切換講義／考卷高對比純白紙面模式（截圖最清晰）'
            }
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold shadow-sm transition ${
              examPaperMode
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300/90 bg-white/90 text-slate-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-300'
            }`}
          >
            <span>📐</span>
            <span>
              {examPaperMode
                ? isEn
                  ? 'Exam Paper: ON'
                  : '講義白紙：開'
                : isEn
                  ? 'Exam Paper'
                  : '講義白紙'}
            </span>
          </button>
        </div>
      ) : null}
    </>
  );
}
