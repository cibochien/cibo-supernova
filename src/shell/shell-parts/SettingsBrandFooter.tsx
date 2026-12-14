import { useRef, useState } from 'react';
import { APP_VERSION } from '../downloads';
import { buildGithubIssueUrl, TROUBLESHOOTING_DOC_URL } from '../errorCodes';
import type { Locale } from '../i18n';
import { triggerStarlightEasterEgg } from '../supernovaEvents';

interface SettingsBrandFooterProps {
  readonly locale: Locale;
}

export function SettingsBrandFooter({ locale }: SettingsBrandFooterProps) {
  const isEn = locale === 'en';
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

  const resetMagnet = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.currentTarget.firstElementChild;
    if (target instanceof HTMLElement) target.style.transform = '';
  };

  return (
    <>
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
          onPointerLeave={resetMagnet}
          onPointerUp={resetMagnet}
          onPointerCancel={resetMagnet}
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
    </>
  );
}
