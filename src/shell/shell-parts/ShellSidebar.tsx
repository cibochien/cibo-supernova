import { useEffect, useState } from 'react';
import { APP_VERSION } from '../downloads';
import { TOOL_NAME_EN, type ShellMessages } from '../i18n';
import type { UiSkin } from '../preferences';
import type { ToolDefinition } from '../types';

const SKIN_OPTIONS: ReadonlyArray<{
  readonly id: UiSkin;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'default', zh: '經典 Slate', en: 'Classic' },
  { id: 'apple', zh: 'Apple 玻璃', en: 'Apple Glass' },
  { id: 'geist', zh: 'Linear 極致', en: 'Linear Geist' },
  { id: 'swiss', zh: 'Swiss 工業', en: 'Swiss Orange' },
];

interface ShellSidebarProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly tools: readonly ToolDefinition[];
  readonly activeToolId: string | undefined;
  readonly onSelectTool: (toolId: string) => void;
  readonly locale: 'zh-TW' | 'en';
  readonly uiSkin: UiSkin;
  readonly onSelectUiSkin: (skin: UiSkin) => void;
  readonly onOpenInstall: () => void;
  readonly onOpenSettings: () => void;
  readonly t: ShellMessages;
}

function SidebarThemeEasterEgg({
  uiSkin,
  active,
}: {
  readonly uiSkin: UiSkin;
  readonly active: boolean;
}) {
  const [fps, setFps] = useState<number>(60);

  useEffect(() => {
    if (!active || uiSkin !== 'geist') return;
    let frames = 0;
    let last = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - last;
      if (elapsed >= 500) {
        setFps(Math.min(120, Math.max(1, Math.round((frames * 1000) / elapsed))));
        frames = 0;
        last = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, uiSkin]);

  if (uiSkin === 'default') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="ml-1.5 shrink-0">
        <path fill="#4285F4" d="M21.8 12.23c0-.72-.06-1.42-.19-2.09H12v3.96h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.51Z" />
        <path fill="#34A853" d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.91.61-2.08.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.64A10.22 10.22 0 0 0 12 22Z" />
        <path fill="#FBBC05" d="M6.26 13.73a6.14 6.14 0 0 1 0-3.46V7.63H2.85a10.22 10.22 0 0 0 0 8.74l3.41-2.64Z" />
        <path fill="#EA4335" d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 3 14.76 2 12 2A10.22 10.22 0 0 0 2.85 7.63l3.41 2.64C7.07 7.85 9.33 6.05 12 6.05Z" />
      </svg>
    );
  }

  if (uiSkin === 'apple') {
    return (
      <svg width="13" height="14" viewBox="0 0 16 18" fill="currentColor" aria-hidden="true" className="ml-1.5 shrink-0 text-slate-700/80 dark:text-slate-200/85">
        <path d="M11.6 9.5c0-1.9 1.5-2.8 1.6-2.9-.9-1.3-2.2-1.5-2.7-1.5-1.1-.1-2.2.7-2.8.7-.6 0-1.5-.7-2.4-.6-1.2 0-2.4.7-3 1.9-1.3 2.3-.3 5.6.9 7.4.6.9 1.3 1.9 2.3 1.8.9 0 1.3-.6 2.4-.6 1.1 0 1.5.6 2.4.6 1 0 1.6-.9 2.2-1.8.7-1 1-2 1-2.1-.1 0-1.9-.7-1.9-2.9ZM9.7 3.8c.5-.6.9-1.5.8-2.3-.7 0-1.7.5-2.2 1.1-.5.5-.9 1.4-.8 2.2.8.1 1.7-.4 2.2-1Z" />
      </svg>
    );
  }

  if (uiSkin === 'geist') {
    return (
      <span
        aria-label={`Live frame rate ${fps} FPS`}
        className="ml-1.5 inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-300 bg-zinc-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold leading-none text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-emerald-300"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>{fps} FPS</span>
      </span>
    );
  }

  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="cbs-swiss-gear-spin ml-1.5 shrink-0">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function ShellSidebar({
  open,
  onClose,
  tools,
  activeToolId,
  onSelectTool,
  locale,
  uiSkin,
  onSelectUiSkin,
  onOpenInstall,
  onOpenSettings,
  t,
}: ShellSidebarProps) {
  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px] transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        data-sound-layer="shell"
        style={{ transitionTimingFunction: 'var(--ease-snappy)' }}
        className={`cbs-diamond-surface fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 dark:border-slate-700 dark:bg-slate-900 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              <img
                src="./icon.svg?v=0.9.1"
                alt=""
                aria-hidden="true"
                className="h-5 w-5 shrink-0 rounded-md shadow-xs"
              />
              <span className="cbs-brand-wordmark">Cibo Supernova</span>
              <SidebarThemeEasterEgg uiSkin={uiSkin} active={open} />
            </p>
            <h1 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.appTitle}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.appSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modalClose}
            className="rounded-lg px-2 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3" aria-label={t.navAriaLabel}>
          <div className="mb-2 flex items-center justify-between gap-2 px-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-400">
              {t.categoryTreesAndGraphs} ({tools.length})
            </p>
            <span className="cbs-version-badge rounded-full border border-indigo-500/30 bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-xs dark:bg-indigo-500">
              v{APP_VERSION}
            </span>
          </div>
          <ul className="space-y-1.5">
            {tools.map((tool) => {
              const isActive = tool.id === activeToolId;
              const localizedTool = locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
              return (
                <li key={tool.id}>
                  <button
                    type="button"
                    onPointerEnter={() => tool.preload?.()}
                    onFocus={() => tool.preload?.()}
                    onClick={() => {
                      onSelectTool(tool.id);
                      onClose();
                    }}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-950 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100'
                        : 'border-slate-300 bg-slate-50/70 text-slate-950 hover:border-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold">
                        {localizedTool?.name ?? tool.name}
                      </span>
                    </div>
                    <p
                      className={`mt-1 line-clamp-2 text-[11px] leading-relaxed ${
                        isActive
                          ? 'text-indigo-900 dark:text-indigo-200'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {localizedTool?.description ?? tool.shortDescription}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          data-sound-layer="tab"
          className="border-t border-slate-200 px-3 py-2.5 dark:border-slate-700"
        >
          <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {locale === 'en' ? 'Visual Theme (Light / Dark Ready)' : '介面視覺主題（相容深淺色切換）'}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {SKIN_OPTIONS.map((skin) => (
              <button
                key={skin.id}
                type="button"
                onClick={() => onSelectUiSkin(skin.id)}
                className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition ${
                  uiSkin === skin.id
                    ? 'border-zinc-900 bg-zinc-900 text-white shadow-xs dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {locale === 'en' ? skin.en : skin.zh}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-slate-200 p-3 dark:border-slate-700">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInstall();
            }}
            className="btn-craft-sheen flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          >
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 2v7.2M4.2 6.5 7 9.3l2.8-2.8M2.5 11.8h9" />
            </svg>
            <span>{t.installButton}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="group/gear flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-transparent px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="gear-spin-icon">
              <circle cx="8" cy="8" r="2.3" />
              <path d="M13.2 9.5a1.2 1.2 0 0 0 .2 1.3l.04.04a1.4 1.4 0 1 1-2 2l-.04-.04a1.2 1.2 0 0 0-1.3-.2 1.2 1.2 0 0 0-.7 1.1v.12a1.4 1.4 0 1 1-2.8 0v-.06a1.2 1.2 0 0 0-.8-1.1 1.2 1.2 0 0 0-1.3.2l-.04.04a1.4 1.4 0 1 1-2-2l.04-.04a1.2 1.2 0 0 0 .2-1.3 1.2 1.2 0 0 0-1.1-.7H2.1a1.4 1.4 0 1 1 0-2.8h.06a1.2 1.2 0 0 0 1.1-.8 1.2 1.2 0 0 0-.2-1.3l-.04-.04a1.4 1.4 0 1 1 2-2l.04.04a1.2 1.2 0 0 0 1.3.2h.05a1.2 1.2 0 0 0 .7-1.1V2.1a1.4 1.4 0 1 1 2.8 0v.06a1.2 1.2 0 0 0 .7 1.1 1.2 1.2 0 0 0 1.3-.2l.04-.04a1.4 1.4 0 1 1 2 2l-.04.04a1.2 1.2 0 0 0-.2 1.3v.05a1.2 1.2 0 0 0 1.1.7h.12a1.4 1.4 0 1 1 0 2.8h-.06a1.2 1.2 0 0 0-1.1.7Z" />
            </svg>
            <span>{locale === 'en' ? 'Settings' : '系統設定'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
