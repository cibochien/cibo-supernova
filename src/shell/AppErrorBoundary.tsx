import { Component, type ReactNode } from 'react';
import { APP_VERSION } from './downloads';
import {
  buildGithubIssueUrl,
  ERROR_CODE_CATALOG,
  sanitizeDiagnosticText,
  TROUBLESHOOTING_DOC_URL,
} from './errorCodes';
import type { Locale } from './i18n';

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly hasError: boolean;
  readonly sanitizedMessage: string;
}

function readSafeLocale(): Locale {
  try {
    const raw = window.localStorage.getItem('cbs-nova-preferences-v1');
    if (raw && raw.includes('"locale":"en"')) {
      return 'en';
    }
  } catch {
    // 忽略儲存空間讀取異常
  }
  return 'zh-TW';
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  public override state: AppErrorBoundaryState = {
    hasError: false,
    sanitizedMessage: '',
  };

  public static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      sanitizedMessage: sanitizeDiagnosticText(error?.message || 'Unexpected render failure'),
    };
  }

  public override componentDidCatch(): void {
    // 僅透過狀態顯示脫敏錯誤碼，不向外傳送任何遙測資料
  }

  private readonly handleReload = (): void => {
    window.location.reload();
  };

  private readonly handleResetAndReload = (): void => {
    try {
      window.localStorage.removeItem('cbs-nova-preferences-v1');
    } catch {
      // 忽略儲存空間清除異常
    }
    window.location.reload();
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const locale = readSafeLocale();
    const isEn = locale === 'en';
    const entry = ERROR_CODE_CATALOG['CS-UI-001'];
    const issueUrl = buildGithubIssueUrl({
      code: 'CS-UI-001',
      summary: this.state.sanitizedMessage,
      locale,
    });

    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-rose-100 px-2 py-0.5 font-mono text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              {entry.code}
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              Cibo Supernova v{APP_VERSION}
            </span>
          </div>

          <h1 className="mt-3 text-lg font-bold">
            {isEn ? entry.titleEn : entry.titleZh}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            {isEn ? entry.hintEn : entry.hintZh}
          </p>

          {this.state.sanitizedMessage ? (
            <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              {this.state.sanitizedMessage}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {isEn ? 'Reload App' : '重新載入頁面'}
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {isEn ? 'Reset Preferences & Reload' : '重設偏好並重載'}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-zinc-200 pt-3 text-xs dark:border-zinc-800">
            <a
              href={TROUBLESHOOTING_DOC_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {isEn ? 'Troubleshooting Guide ↗' : '開啟排查手冊 ↗'}
            </a>
            <a
              href={issueUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-zinc-600 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              {isEn ? 'Report Issue (Sanitized) ↗' : '回報此問題（已脫敏）↗'}
            </a>
          </div>
        </div>
      </div>
    );
  }
}
