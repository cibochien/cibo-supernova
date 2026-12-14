import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_WHALE_CONFIG,
  MAX_WHALE_POINTS,
  type WhaleConfigOverride,
  type WhaleThemeMode,
} from '../../logic/visuals/starry-whale/whaleConfig';
import { usePreferences } from '../../shell/preferences';
import { playWhaleSong } from '../../shell/sound';
import { StarryWhaleCanvas } from './StarryWhaleCanvas';
import { StarryWhaleFlybyOverlay } from './StarryWhaleFlybyOverlay';

interface StarryWhaleLabModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onBackToSettings?: () => void;
}

export function StarryWhaleLabModal({
  open,
  onClose,
  onBackToSettings,
}: StarryWhaleLabModalProps) {
  const { locale, theme } = usePreferences();
  const isEn = locale === 'en';
  const [themeOverride, setThemeOverride] = useState<WhaleThemeMode | null>(null);
  const previewTheme: WhaleThemeMode = themeOverride ?? theme;
  const [interactive, setInteractive] = useState(true);
  const [showSkin, setShowSkin] = useState(true);
  const [showMeteors, setShowMeteors] = useState(true);
  const [flybyActive, setFlybyActive] = useState(false);
  const [waveFreq, setWaveFreq] = useState(DEFAULT_WHALE_CONFIG.motion.waveFreq);
  const [tailAmp, setTailAmp] = useState(DEFAULT_WHALE_CONFIG.motion.tailAmp);
  const [lineWidth, setLineWidth] = useState(DEFAULT_WHALE_CONFIG.emboss.lineWidth);
  const [twinkleSpeed, setTwinkleSpeed] = useState(DEFAULT_WHALE_CONFIG.starfield.twinkleSpeed);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !flybyActive) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flybyActive, open, onClose]);

  const override = useMemo<WhaleConfigOverride>(
    () => ({
      motion: { waveFreq, tailAmp },
      emboss: { lineWidth },
      starfield: { twinkleSpeed },
    }),
    [lineWidth, tailAmp, twinkleSpeed, waveFreq],
  );

  if (!open) return null;

  const resetParams = () => {
    setThemeOverride(null);
    setWaveFreq(DEFAULT_WHALE_CONFIG.motion.waveFreq);
    setTailAmp(DEFAULT_WHALE_CONFIG.motion.tailAmp);
    setLineWidth(DEFAULT_WHALE_CONFIG.emboss.lineWidth);
    setTwinkleSpeed(DEFAULT_WHALE_CONFIG.starfield.twinkleSpeed);
    setInteractive(true);
    setShowSkin(true);
    setShowMeteors(true);
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? '3D Starry Whale Lab' : '3D 星空鯨魚鋼印實驗室'}
        onClick={onClose}
        className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="cbs-modal-sheet-enter liquid-glass flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-zinc-200/80 shadow-2xl dark:border-zinc-800/80"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-500">
                Visual Prototype · O(1) · &le; {MAX_WHALE_POINTS} pts
              </p>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                {isEn ? 'Embossed 3D Starry Whale Lab' : '鋼印質感・3D 星空鯨魚實驗室'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {onBackToSettings ? (
                <button
                  type="button"
                  onClick={onBackToSettings}
                  className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {isEn ? '← Settings' : '← 返回設定'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isEn ? 'Close' : '關閉'}
              </button>
            </div>
          </div>

          <div className="space-y-3.5 overflow-y-auto px-5 py-4 text-xs">
            <div className="flex flex-col items-center gap-3">
              <StarryWhaleCanvas
                width={420}
                height={240}
                theme={previewTheme}
                configOverride={override}
                interactive={interactive}
                showSkin={showSkin}
                showMeteors={showMeteors}
                className="max-w-full"
              />
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFlybyActive(true)}
                  className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white shadow-xs transition hover:bg-indigo-500"
                >
                  {isEn ? '🌊 3D Screen Orbit' : '🌊 啟動 3D 繞畫面一圈'}
                </button>
                <button
                  type="button"
                  onClick={() => playWhaleSong(0.88)}
                  className="rounded-lg border border-violet-400/70 bg-violet-500/10 px-3 py-1 font-semibold text-violet-700 transition hover:bg-violet-500/20 dark:text-violet-200"
                >
                  {isEn ? '🔊 Whale Call' : '🔊 試聽鯨魚鳴叫'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setThemeOverride((prev) => ((prev ?? theme) === 'dark' ? 'light' : 'dark'))
                  }
                  className="rounded-lg border border-zinc-300 bg-white/80 px-2.5 py-1 font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  {previewTheme === 'dark' ? (isEn ? 'Dark' : '深色星光') : isEn ? 'Light' : '淺色鋼印'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSkin((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold ${
                    showSkin
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-zinc-300 text-zinc-500 dark:border-zinc-700'
                  }`}
                >
                  {isEn ? `Skin: ${showSkin ? 'ON' : 'OFF'}` : `鯨魚皮：${showSkin ? '開' : '關'}`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMeteors((v) => !v)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold ${
                    showMeteors
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-zinc-300 text-zinc-500 dark:border-zinc-700'
                  }`}
                >
                  {isEn ? `Meteors: ${showMeteors ? 'ON' : 'OFF'}` : `伴隨流星：${showMeteors ? '開' : '關'}`}
                </button>
                <button
                  type="button"
                  onClick={() => setInteractive((v) => !v)}
                  className="rounded-lg border border-zinc-300 px-2.5 py-1 font-semibold text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  {isEn ? `Parallax ${interactive ? 'ON' : 'OFF'}` : `視差：${interactive ? '開' : '關'}`}
                </button>
                <button
                  type="button"
                  onClick={resetParams}
                  className="rounded-lg border border-zinc-300 px-2.5 py-1 font-semibold text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400"
                >
                  {isEn ? 'Reset' : '重設'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/50">
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>{isEn ? 'Swim Frequency' : '游動頻率'}</span>
                  <span>{waveFreq.toFixed(2)}</span>
                </div>
                <input type="range" min={0.5} max={3.8} step={0.05} value={waveFreq} onChange={(e) => setWaveFreq(Number(e.target.value))} className="w-full accent-indigo-500" />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>{isEn ? 'Tail Amplitude' : '擺尾幅度'}</span>
                  <span>{tailAmp.toFixed(2)}</span>
                </div>
                <input type="range" min={0.06} max={0.36} step={0.01} value={tailAmp} onChange={(e) => setTailAmp(Number(e.target.value))} className="w-full accent-indigo-500" />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>{isEn ? 'Emboss Stroke' : '鋼印線寬'}</span>
                  <span>{lineWidth.toFixed(2)}px</span>
                </div>
                <input type="range" min={0.5} max={1.8} step={0.05} value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))} className="w-full accent-indigo-500" />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>{isEn ? 'Star Twinkle' : '星點閃爍'}</span>
                  <span>{twinkleSpeed.toFixed(1)}</span>
                </div>
                <input type="range" min={0.6} max={5.0} step={0.2} value={twinkleSpeed} onChange={(e) => setTwinkleSpeed(Number(e.target.value))} className="w-full accent-indigo-500" />
              </label>
            </div>
          </div>
        </div>
      </div>
      <StarryWhaleFlybyOverlay
        active={flybyActive}
        theme={previewTheme}
        onComplete={() => setFlybyActive(false)}
      />
    </>
  );
}
