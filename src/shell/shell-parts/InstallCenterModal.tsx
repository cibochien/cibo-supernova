import { useState } from 'react';
import {
  FUTURE_PLATFORMS,
  RELEASES_PAGE_URL,
  type PlatformDownloadItem,
} from '../downloads';
import type { ShellMessages } from '../i18n';
import { usePreferences } from '../preferences';

const MACOS_XATTR_CMD = 'xattr -cr "/Applications/Cibo Supernova.app"';

interface InstallCenterModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly isDesktopApp: boolean;
  readonly platformDownloads: readonly PlatformDownloadItem[];
  readonly installTip: string | null;
  readonly onSetInstallTip: (tip: string) => void;
  readonly onPlatformAction: (item: PlatformDownloadItem) => Promise<void>;
  readonly t: ShellMessages;
}

function PlatformOsLogo({ id, size = 18 }: { readonly id: string; readonly size?: number }) {
  if (id.includes('mac') || id.includes('ios')) {
    return (
      <svg width={size + 2} height={size + 2} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M16.37 12.66c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.4-2.45-1.59-2.98-1.61-1.26-.13-2.48.75-3.12.75-.65 0-1.64-.73-2.7-.71-1.38.02-2.66.81-3.37 2.05-1.45 2.51-.37 6.22 1.03 8.25.69 1 1.5 2.11 2.58 2.07 1.04-.04 1.43-.67 2.69-.67 1.25 0 1.61.67 2.7.65 1.12-.02 1.82-1.01 2.5-2.01.79-1.15 1.11-2.27 1.13-2.33-.03-.01-2.2-.84-2.22-3.34zM14.33 6.6c.57-.69.96-1.65.85-2.6-.82.03-1.82.55-2.41 1.24-.52.6-.98 1.58-.86 2.51.92.07 1.85-.46 2.42-1.15z" />
      </svg>
    );
  }
  if (id.includes('android')) {
    return (
      <svg width={size + 2} height={size + 2} viewBox="0 0 24 24" fill="currentColor" className="text-emerald-600 dark:text-emerald-400" aria-hidden="true">
        <path d="M17.6 9.48 19.44 6.3a.5.5 0 0 0-.86-.5l-1.88 3.25a9.4 9.4 0 0 0-9.4 0L5.42 5.8a.5.5 0 1 0-.86.5L6.4 9.48A8.6 8.6 0 0 0 2.5 16.5h19a8.6 8.6 0 0 0-3.9-7.02zM8.5 14a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2zm7 0a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2z" />
      </svg>
    );
  }
  if (id.includes('win')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M3 5.5 10.8 4.4v7.1H3V5.5zm8.7-1.2L21 3v8.5h-9.3V4.3zM3 12.5h7.8v7.1L3 18.5v-6zm8.7 0H21V21l-9.3-1.3v-7.2z" />
      </svg>
    );
  }
  if (id.includes('linux')) {
    return (
      <svg width={size + 2} height={size + 2} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {/* 經典 Linux 企鵝（Tux）向量圖示 */}
        <path
          d="M12 2.5c-2.6 0-4.2 1.8-4.2 4.6 0 1.4.4 2.4-.7 3.9-1.1 1.5-2.1 3.3-1.8 5.4.2 1.6 1.2 2.9 2.7 3.5h8c1.5-.6 2.5-1.9 2.7-3.5.3-2.1-.7-3.9-1.8-5.4-1.1-1.5-.7-2.5-.7-3.9 0-2.8-1.6-4.6-4.2-4.6z"
          fill="currentColor"
        />
        {/* 白色肚子 */}
        <ellipse cx="12" cy="14.6" rx="3.7" ry="4.5" fill="#ffffff" />
        {/* 雙眼 */}
        <circle cx="10.4" cy="6.6" r="1.05" fill="#ffffff" />
        <circle cx="13.6" cy="6.6" r="1.05" fill="#ffffff" />
        <circle cx="10.6" cy="6.6" r="0.5" fill="#18181b" />
        <circle cx="13.4" cy="6.6" r="0.5" fill="#18181b" />
        {/* 橘色嘴巴與雙腳 */}
        <path d="M10.4 8.4c.5-.4 2.7-.4 3.2 0 .3.25.2.9-.4 1.2-.7.35-1.7.35-2.4 0-.6-.3-.7-.95-.4-1.2z" fill="#f59e0b" />
        <ellipse cx="9.1" cy="20.2" rx="2.2" ry="1.15" fill="#f59e0b" />
        <ellipse cx="14.9" cy="20.2" rx="2.2" ry="1.15" fill="#f59e0b" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

export function InstallCenterModal({
  open,
  onClose,
  isDesktopApp,
  platformDownloads,
  installTip,
  onSetInstallTip,
  onPlatformAction,
  t,
}: InstallCenterModalProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [copiedCmd, setCopiedCmd] = useState(false);

  if (!open) return null;

  const handleCopyMacCmd = async () => {
    try {
      await navigator.clipboard.writeText(MACOS_XATTR_CMD);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      onSetInstallTip(
        isEn
          ? `Copy failed. Run manually: ${MACOS_XATTR_CMD}`
          : `無法自動複製，請手動執行：${MACOS_XATTR_CMD}`,
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.modalAriaLabel}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div
        className="cbs-modal-sheet-enter liquid-glass max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200/80 p-6 shadow-2xl dark:border-slate-700/80"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t.modalTitle}</h2>
              {isDesktopApp ? (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {t.modalDesktopBadge}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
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
                className={`liquid-glass-soft cbs-diamond-surface flex flex-col justify-between rounded-2xl p-4 ${
                  isPrimary ? 'ring-1 ring-zinc-900/20 dark:ring-zinc-100/20' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900/5 text-zinc-800 ring-1 ring-zinc-900/10 dark:bg-white/10 dark:text-zinc-100 dark:ring-white/15">
                      <PlatformOsLogo id={item.id} />
                    </div>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        isPrimary
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : isAvailable
                            ? 'bg-emerald-600/90 text-white'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.description}
                  </p>
                </div>
                {item.id !== 'pwa' && item.downloadUrl && isAvailable ? (
                  <a
                    href={item.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      const targetName = item.filename ?? item.name;
                      onSetInstallTip(
                        item.note
                          ? `${t.downloadStartedPrefix} ${targetName}. ${item.note}`
                          : `${t.downloadStartedPrefix} ${targetName}.`,
                      );
                    }}
                    className="btn-craft-linear mt-4 block w-full rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                  >
                    {item.actionLabel}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onPlatformAction(item)}
                    className={`mt-4 w-full rounded-lg px-3 py-2 text-xs font-semibold ${
                      isPrimary
                        ? 'btn-craft-sheen bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white'
                        : 'btn-craft-linear border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    {item.actionLabel}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{t.modalFutureLabel}</span>
          {FUTURE_PLATFORMS.map((fp) => (
            <span
              key={fp.id}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <PlatformOsLogo id={fp.id} size={12} />
              <span>{fp.label} ({fp.format})</span>
            </span>
          ))}
        </div>

        <details className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-slate-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-slate-200">
          <summary className="cursor-pointer select-none font-semibold text-amber-900 dark:text-amber-300">
            {isEn
              ? 'First-time install: "Unidentified Developer" warning guide'
              : '首次安裝若跳出「未知開發者」提示（免卡關指南）'}
          </summary>
          <div className="mt-2 space-y-2 leading-relaxed">
            <p className="text-slate-600 dark:text-slate-300">
              {isEn
                ? 'Cibo Supernova is a free, open-source desktop build by CiBo without a paid Apple/Windows signing certificate. Your OS may show a standard warning on first launch.'
                : 'Cibo Supernova 為 CiBo 免費開源版本，未購買付費簽章憑證，首次開啟時系統可能會顯示安全提醒：'}
            </p>
            <div className="rounded-md border border-slate-200/80 bg-white/80 p-2 dark:border-slate-700/80 dark:bg-slate-900/70">
              <div className="font-semibold text-slate-800 dark:text-slate-100">macOS</div>
              <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                {isEn
                  ? 'Go to System Settings → Privacy & Security → Open Anyway, or run in Terminal after moving to Applications:'
                  : '前往「系統設定 → 隱私權與安全性 → 仍要打開」，或在拖入應用程式後於終端機執行：'}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  {MACOS_XATTR_CMD}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyMacCmd()}
                  className="shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {copiedCmd ? (isEn ? 'Copied' : '已複製') : isEn ? 'Copy' : '一鍵複製'}
                </button>
              </div>
            </div>
            <div className="rounded-md border border-slate-200/80 bg-white/80 p-2 dark:border-slate-700/80 dark:bg-slate-900/70">
              <div className="font-semibold text-slate-800 dark:text-slate-100">Windows</div>
              <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                {isEn
                  ? 'Click "More info" → "Run anyway" in SmartScreen, and optionally verify the installer hash against SHA256SUMS.txt on the GitHub Releases page.'
                  : '於 SmartScreen 視窗點擊「其他資訊 → 仍要執行」，並可核對 GitHub 發佈頁隨附的 SHA256SUMS.txt 校驗值確認檔案完整。'}
              </p>
            </div>
          </div>
        </details>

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
  );
}
