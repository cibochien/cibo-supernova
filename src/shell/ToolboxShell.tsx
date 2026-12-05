import { useEffect, useState } from 'react';
import {
  FUTURE_PLATFORMS,
  getPlatformDownloads,
  isRunningInTauriDesktop,
  RELEASES_PAGE_URL,
  type PlatformDownloadItem,
} from './downloads';
import { SHELL_MESSAGES, TOOL_NAME_EN } from './i18n';
import { usePreferences } from './preferences';
import type { ToolDefinition } from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToolboxShellProps {
  readonly tools: readonly ToolDefinition[];
}

export function ToolboxShell({ tools }: ToolboxShellProps) {
  const { theme, locale, toggleTheme, toggleLocale } = usePreferences();
  const t = SHELL_MESSAGES[locale];
  const [activeToolId, setActiveToolId] = useState<string>(tools[0]?.id ?? '');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState<boolean>(false);
  const [installTip, setInstallTip] = useState<string | null>(null);

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setInstallTip(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handlePwaInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        setInstallTip(t.pwaAcceptedTip);
      }
      return;
    }
    setInstallTip(t.pwaManualTip);
  };

  const activeTool = tools.find((tool) => tool.id === activeToolId) ?? tools[0];
  const ActiveComponent = activeTool?.component;

  const isDesktopApp = isRunningInTauriDesktop();
  const platformDownloads = getPlatformDownloads(locale);

  async function handlePlatformAction(item: PlatformDownloadItem) {
    if (item.id === 'pwa') {
      await handlePwaInstall();
      return;
    }
    if (item.availability === 'ci-ready') {
      setInstallTip(item.note ?? t.ciReadyFallbackTip);
      return;
    }
    if (item.downloadUrl) {
      const anchor = document.createElement('a');
      anchor.href = item.downloadUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      if (item.filename) {
        anchor.download = item.filename;
      }
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      const targetName = item.filename ?? item.name;
      setInstallTip(
        item.note
          ? `${t.downloadStartedPrefix} ${targetName}. ${item.note}`
          : `${t.downloadStartedPrefix} ${targetName}.`,
      );
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 text-slate-900">
      {/* Left Sidebar: Tool Lobby */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Cibo Supernova
          </p>
          <h1 className="mt-0.5 text-lg font-bold text-slate-900">
            {t.appTitle}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {t.appSubtitle}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3" aria-label={t.navAriaLabel}>
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-400">
            {t.categoryTreesAndGraphs} ({tools.length})
          </p>
          <ul className="space-y-1.5">
            {tools.map((tool) => {
              const isActive = tool.id === activeTool?.id;
              const localizedTool = locale === 'en' ? TOOL_NAME_EN[tool.id] : undefined;
              return (
                <li key={tool.id}>
                  <button
                    type="button"
                    onClick={() => setActiveToolId(tool.id)}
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
                      {tool.badge ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {tool.badge}
                        </span>
                      ) : null}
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

        {/* 下載與安裝中心入口 */}
        <div className="border-t border-slate-200 p-3">
          <button
            type="button"
            onClick={() => setInstallModalOpen(true)}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            ⬇ {t.installButton}
          </button>
        </div>
      </aside>

      {/* Right Main Area: Active Tool Workspace */}
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* 右上角：深色模式（黑化）與中英切換開關 */}
        <div className="fixed right-3 top-2.5 z-40 flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2 py-1 shadow-sm backdrop-blur">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            title={theme === 'dark' ? t.themeToLightTitle : t.themeToDarkTitle}
            className={`rounded-full px-2 py-0.5 text-xs font-semibold transition ${
              theme === 'dark'
                ? 'text-slate-200 hover:bg-slate-700 hover:text-white'
                : 'text-slate-700 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {theme === 'dark' ? `☀️ ${t.themeToLight}` : `🌙 ${t.themeToDark}`}
          </button>
          <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
          <button
            type="button"
            onClick={toggleLocale}
            aria-label="Switch language"
            title={t.langToggleTitle}
            className="rounded-full px-2 py-0.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-slate-700"
          >
            🌐 {t.langToggleLabel}
          </button>
        </div>

        {ActiveComponent ? (
          <ActiveComponent />
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-slate-500">
            {t.emptyWorkspace}
          </div>
        )}
      </main>

      {/* 三合一安裝下載中心彈窗 */}
      {installModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.modalAriaLabel}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setInstallModalOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setInstallModalOpen(false);
            }
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {t.modalTitle}
                  </h2>
                  {isDesktopApp ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {t.modalDesktopBadge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {t.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                className="shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                {t.modalClose}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {platformDownloads.map((item) => {
                const isPrimary = item.id === 'pwa';
                const isAvailable = item.availability === 'available';
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl p-4 ${
                      isPrimary
                        ? 'border-2 border-indigo-200 bg-indigo-50/40'
                        : isAvailable
                          ? 'border border-emerald-200 bg-emerald-50/30'
                          : 'border border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isPrimary
                            ? 'bg-indigo-600 text-white'
                            : isAvailable
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                      <h3 className="mt-2 text-sm font-bold text-slate-900">{item.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePlatformAction(item)}
                      className={`mt-4 w-full rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        isPrimary
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : isAvailable
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.actionLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <span className="font-semibold text-slate-700">{t.modalFutureLabel}</span>
              {FUTURE_PLATFORMS.map((fp) => (
                <span
                  key={fp.id}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600"
                >
                  {fp.label} ({fp.format})
                </span>
              ))}
            </div>

            {installTip ? (
              <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/90 dark:text-white">
                {installTip}
              </div>
            ) : null}

            <div className="mt-3 text-right">
              <a
                href={RELEASES_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-300"
              >
                {t.modalReleasesLink}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
