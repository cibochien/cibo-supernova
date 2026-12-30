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
                src="./icon.svg?v=0.9.0"
                alt=""
                aria-hidden="true"
                className="h-5 w-5 shrink-0 rounded-md shadow-xs"
              />
              <span>Cibo Supernova</span>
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
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-xs dark:bg-indigo-500">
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
