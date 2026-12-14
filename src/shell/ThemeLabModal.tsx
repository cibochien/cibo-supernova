import { useEffect, useRef, useState } from 'react';
import { usePreferences } from './preferences';
import { playSoftSnap, playUiClick } from './sound';

interface ThemeLabModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onBackToSettings?: () => void;
}

type TransitionStyle = 'curtain' | 'circle' | 'glass' | 'sweep' | 'vertical-wash';

const STYLES: ReadonlyArray<{ readonly id: TransitionStyle; readonly zh: string; readonly en: string }> = [
  { id: 'curtain', zh: '日出／夜幕簾幕', en: 'Sunrise / Nightfall' },
  { id: 'circle', zh: '圓形光圈擴散', en: 'Radial Reveal' },
  { id: 'glass', zh: '液態玻璃柔切', en: 'Liquid Blur Fade' },
  { id: 'sweep', zh: '對角流光掃描', en: 'Diagonal Sweep' },
  { id: 'vertical-wash', zh: '上染黑／下亮白', en: 'Top Dark / Bottom Light' },
];

export function ThemeLabModal({ open, onClose, onBackToSettings }: ThemeLabModalProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';

  const [sandboxDark, setSandboxDark] = useState<boolean>(false);
  const [style, setStyle] = useState<TransitionStyle>('circle');
  const [durationMs, setDurationMs] = useState<number>(600);
  const [animating, setAnimating] = useState<{
    readonly seq: number;
    readonly toDark: boolean;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!open) return null;

  const triggerToggle = () => {
    const nextDark = !sandboxDark;
    playSoftSnap(0.75);
    setAnimating((prev) => ({ seq: (prev?.seq ?? 0) + 1, toDark: nextDark }));
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSandboxDark(nextDark);
      timerRef.current = window.setTimeout(() => {
        setAnimating(null);
        timerRef.current = null;
      }, Math.round(durationMs * 0.55));
    }, Math.round(durationMs * 0.45));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Theme Transition Sandbox' : '黑白模式切換沙盒'}
      onClick={onClose}
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-3 backdrop-blur-xs sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring liquid-glass flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200/80 shadow-2xl dark:border-zinc-700/80"
      >
        <div className="flex items-center justify-between border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800/80">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
              Developer Sandbox · Zero Main-App Impact
            </p>
            <h2 className="mt-0.5 text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Light / Dark Transition Sandbox' : '黑白模式切換沙盒（不影響主程式主題）'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onBackToSettings ? (
              <button
                type="button"
                onClick={onBackToSettings}
                className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {isEn ? '← Settings' : '← 返回設定'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {isEn ? 'Close' : '關閉'}
            </button>
          </div>
        </div>

        <div className="space-y-2.5 border-b border-zinc-200/60 bg-white/50 px-5 py-3 text-xs dark:border-zinc-800/70 dark:bg-zinc-900/40">
          <div className="flex flex-wrap items-center gap-1.5">
            {STYLES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playUiClick();
                  setStyle(item.id);
                }}
                className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                  style === item.id
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-zinc-300 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {isEn ? item.en : item.zh}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-300">
              <span>{isEn ? 'Duration:' : '過場時長：'}</span>
              {[350, 600, 950].map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setDurationMs(ms);
                  }}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                    durationMs === ms
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-zinc-300 text-zinc-500 dark:border-zinc-700'
                  }`}
                >
                  {ms}ms
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={triggerToggle}
              className="btn-craft-linear rounded-lg border border-indigo-600 bg-indigo-600 px-3.5 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-indigo-500"
            >
              {sandboxDark
                ? isEn
                  ? '☀ Switch to Light'
                  : '☀ 切換為淺色'
                : isEn
                  ? '☾ Switch to Dark'
                  : '☾ 切換為深色'}
            </button>
          </div>
        </div>

        <div className="p-4">
          {/* 獨立沙盒模擬畫布 */}
          <div
            className={`relative h-[250px] w-full overflow-hidden rounded-2xl border transition-colors duration-300 ${
              sandboxDark
                ? 'border-slate-700 bg-slate-950 text-slate-100'
                : 'border-slate-200 bg-slate-50 text-slate-900'
            }`}
          >
            {/* 模擬頂部列 */}
            <div
              className={`flex items-center justify-between border-b px-4 py-2.5 text-xs ${
                sandboxDark
                  ? 'border-slate-800 bg-slate-900/80'
                  : 'border-slate-200/80 bg-white/80'
              }`}
            >
              <span className="font-bold">Cibo Supernova · Sandbox Preview</span>
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-500">
                {sandboxDark ? 'DARK' : 'LIGHT'}
              </span>
            </div>

            {/* 模擬內容區 */}
            <div className="grid h-[calc(100%-41px)] grid-cols-3 gap-3 p-4">
              <div
                className={`rounded-xl border p-3 ${
                  sandboxDark
                    ? 'border-slate-800 bg-slate-900/70'
                    : 'border-slate-200 bg-white/90'
                }`}
              >
                <div className="text-[11px] font-bold opacity-70">Control Panel</div>
                <div className="mt-2 h-2 w-4/5 rounded bg-current opacity-15" />
                <div className="mt-1.5 h-2 w-3/5 rounded bg-current opacity-15" />
                <div className="mt-4 h-7 w-full rounded-lg bg-indigo-500/20" />
              </div>
              <div
                className={`col-span-2 flex items-center justify-center gap-5 rounded-xl border ${
                  sandboxDark
                    ? 'border-slate-800 bg-slate-900/50'
                    : 'border-slate-200 bg-white/70'
                }`}
              >
                {['50', '25', '75'].map((v) => (
                  <div
                    key={v}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border text-sm font-bold shadow-sm ${
                      sandboxDark
                        ? 'border-slate-600 bg-slate-800 text-white'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  >
                    {v}
                  </div>
                ))}
              </div>
            </div>

            {/* 過場動畫疊層（純 GPU O(1)） */}
            {animating ? (
              <div
                key={animating.seq}
                aria-hidden="true"
                style={{ animationDuration: `${durationMs}ms` }}
                className={`pointer-events-none absolute inset-0 z-20 ${
                  style === 'curtain'
                    ? animating.toDark
                      ? 'theme-curtain-nightfall'
                      : 'theme-curtain-sunrise'
                    : style === 'vertical-wash'
                      ? animating.toDark
                        ? 'theme-curtain-wash-down'
                        : 'theme-curtain-wash-up'
                      : style === 'sweep'
                        ? 'theme-curtain-diagonal-sweep'
                        : style === 'circle'
                          ? 'animate-backdrop-fade bg-radial from-indigo-400/55 via-slate-900/45 to-transparent backdrop-blur-md'
                          : 'animate-backdrop-fade bg-white/35 backdrop-blur-xl dark:bg-slate-950/45'
                }`}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
