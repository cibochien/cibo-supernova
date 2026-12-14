import { APP_VERSION, isRunningInTauriDesktop } from './downloads';
import type { Locale } from './i18n';

export type AppErrorCode =
  | 'CS-BOOT-001'
  | 'CS-BOOT-002'
  | 'CS-CORE-001'
  | 'CS-CORE-002'
  | 'CS-UI-001'
  | 'CS-UI-002';

export interface ErrorCodeEntry {
  readonly code: AppErrorCode;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly hintZh: string;
  readonly hintEn: string;
}

export const GITHUB_ISSUES_NEW_URL =
  'https://github.com/cibochien/cibo-supernova/issues/new';

export const TROUBLESHOOTING_DOC_URL =
  'https://github.com/cibochien/cibo-supernova/blob/main/docs/TROUBLESHOOTING.md';

export const ERROR_CODE_CATALOG: Readonly<Record<AppErrorCode, ErrorCodeEntry>> = {
  'CS-BOOT-001': {
    code: 'CS-BOOT-001',
    titleZh: '桌面原生執行環境初始化失敗',
    titleEn: 'Desktop runtime initialization failed',
    hintZh: '請確認系統 WebView 元件完整並重新啟動程式，詳見排查手冊。',
    hintEn: 'Verify system WebView runtime availability and restart the app.',
  },
  'CS-BOOT-002': {
    code: 'CS-BOOT-002',
    titleZh: '前端根節點或離線資源載入異常',
    titleEn: 'Frontend mount or offline asset load error',
    hintZh: '請強制重新整理頁面或清除站台離線快取後再試。',
    hintEn: 'Hard-reload the page or clear offline site cache and retry.',
  },
  'CS-CORE-001': {
    code: 'CS-CORE-001',
    titleZh: '原生核心層發生非預期異常',
    titleEn: 'Unexpected native core panic',
    hintZh: '請重新啟動應用程式；若可重現，請附帶錯誤碼與操作步驟回報。',
    hintEn: 'Restart the app. If reproducible, report with this error code and steps.',
  },
  'CS-CORE-002': {
    code: 'CS-CORE-002',
    titleZh: '跨層資料解析或 IPC 通訊失敗',
    titleEn: 'Native IPC or payload parsing failed',
    hintZh: '系統已自動降級至前端引擎；若資料異常請檢查輸入格式。',
    hintEn: 'The app fell back to the frontend engine. Check input format if needed.',
  },
  'CS-UI-001': {
    code: 'CS-UI-001',
    titleZh: '畫面渲染發生未預期錯誤',
    titleEn: 'Unexpected UI rendering error',
    hintZh: '可先嘗試重新載入畫面；若持續發生，可重設本機偏好或透過下方連結回報。',
    hintEn: 'Try reloading first. If it persists, reset local preferences or file an issue.',
  },
  'CS-UI-002': {
    code: 'CS-UI-002',
    titleZh: '畫布互動或匯出操作失敗',
    titleEn: 'Canvas interaction or export failed',
    hintZh: '請縮小節點規模或切換瀏覽器後重試。',
    hintEn: 'Try reducing graph/tree size or retrying in a supported browser.',
  },
};

const MAX_DIAGNOSTIC_LENGTH = 280;

/**
 * 強制脫敏診斷文字：移除本機使用者路徑、Email 與查詢金鑰參數，杜絕本機指紋外洩。
 */
export function sanitizeDiagnosticText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\/Users\/[^/\s"')\]\\]+/g, '/Users/<user>')
    .replace(/\/home\/[^/\s"')\]\\]+/g, '/home/<user>')
    .replace(/[A-Za-z]:\\Users\\[^\\\s"')\]/]+/g, 'C:\\Users\\<user>')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>')
    .replace(/([?&](?:token|key|secret|auth|password)=)[^&\s]+/gi, '$1<redacted>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_DIAGNOSTIC_LENGTH);
}

/**
 * 回傳精簡且去指紋的執行環境摘要（不含詳細瀏覽器版本指紋）。
 */
export function detectRuntimePlatformSummary(): string {
  const mode = isRunningInTauriDesktop() ? 'Tauri Desktop' : 'Web / PWA';
  if (typeof navigator === 'undefined') {
    return `${mode} · Unknown OS`;
  }
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return `${mode} · Android`;
  if (/iPhone|iPad|iPod/i.test(ua)) return `${mode} · iOS/iPadOS`;
  if (/Mac OS X|Macintosh/i.test(ua)) return `${mode} · macOS`;
  if (/Windows/i.test(ua)) return `${mode} · Windows`;
  if (/Linux/i.test(ua)) return `${mode} · Linux`;
  return `${mode} · Other OS`;
}

export interface IssueReportOptions {
  readonly code?: AppErrorCode;
  readonly summary?: string;
  readonly locale?: Locale;
  readonly platform?: string;
}

/**
 * 產生預填且強制脫敏的 GitHub Issues 回報連結（僅帶入版本、OS、錯誤碼與脫敏摘要）。
 */
export function buildGithubIssueUrl(options: IssueReportOptions = {}): string {
  const isEn = options.locale === 'en';
  const code = options.code;
  const platform = options.platform ?? detectRuntimePlatformSummary();
  const cleanSummary = sanitizeDiagnosticText(options.summary ?? '');

  const title = code
    ? `[${code}] v${APP_VERSION} ${isEn ? 'Issue Report' : '問題回報'}`
    : `[Feedback] v${APP_VERSION} ${isEn ? 'Issue / Suggestion' : '問題回報與建議'}`;

  const lines = isEn
    ? [
        '### Environment (Auto-filled & Sanitized)',
        `- **Version**: \`v${APP_VERSION}\``,
        `- **Platform**: \`${platform}\``,
        ...(code ? [`- **Error Code**: \`${code}\``] : []),
        ...(cleanSummary ? [`- **Diagnostic Summary**: \`${cleanSummary}\``] : []),
        '',
        '### Steps to Reproduce / Description',
        '1. ',
        '2. ',
      ]
    : [
        '### 執行環境（自動預填並已脫敏）',
        `- **版本號**：\`v${APP_VERSION}\``,
        `- **執行平台**：\`${platform}\``,
        ...(code ? [`- **錯誤碼**：\`${code}\``] : []),
        ...(cleanSummary ? [`- **脫敏診斷摘要**：\`${cleanSummary}\``] : []),
        '',
        '### 重現步驟與問題描述',
        '1. ',
        '2. ',
      ];

  const params = new URLSearchParams({
    title,
    body: lines.join('\n'),
    labels: code ? 'bug' : 'feedback',
  });
  return `${GITHUB_ISSUES_NEW_URL}?${params.toString()}`;
}
