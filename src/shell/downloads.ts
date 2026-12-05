import pkg from '../../package.json';
import type { Locale } from './i18n';

export type PlatformId = 'pwa' | 'macos' | 'windows' | 'linux' | 'android' | 'ios';

export type PlatformAvailability = 'available' | 'ci-ready' | 'planned';

export interface PlatformDownloadItem {
  readonly id: PlatformId;
  readonly name: string;
  readonly badge: string;
  readonly description: string;
  readonly actionLabel: string;
  readonly availability: PlatformAvailability;
  /** 相對於站台根目錄或外部 Release 下載連結（PWA 除外） */
  readonly downloadUrl?: string;
  readonly filename?: string;
  readonly note?: string;
}

export const APP_VERSION = pkg.version;

export const RELEASES_PAGE_URL = 'https://github.com/cibochien/cibo-supernova/releases';

const RELEASE_DOWNLOAD_BASE =
  `https://github.com/cibochien/cibo-supernova/releases/download/v${APP_VERSION}`;

/**
 * 跨平台下載與安裝清單（資料驅動，未來擴充 Linux / Android APK / iOS 只需更新此表）。
 */
export function getPlatformDownloads(locale: Locale): readonly PlatformDownloadItem[] {
  if (locale === 'en') {
    return [
      {
        id: 'pwa',
        name: 'Web App Install (PWA)',
        badge: 'Ready · Recommended',
        description:
          'Works across all platforms, always stays up to date, and runs offline in its own window.',
        actionLabel: 'Install as App',
        availability: 'available',
      },
      {
        id: 'macos',
        name: 'macOS Installer (.dmg)',
        badge: 'Apple Silicon · Ready',
        description:
          'Lightweight native app built with Rust + Tauri v2. Drag to Applications to run offline.',
        actionLabel: 'Download macOS (.dmg)',
        availability: 'available',
        downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_aarch64.dmg`,
        filename: `Cibo-Supernova-${APP_VERSION}-macOS.dmg`,
        note: 'For unsigned builds, right-click the app and choose "Open" on first launch.',
      },
      {
        id: 'windows',
        name: 'Windows Installer (.exe)',
        badge: 'Windows 10/11 · Ready',
        description:
          'Native NSIS installer built with Rust + Tauri v2. Double-click to install and run offline.',
        actionLabel: 'Download Windows (.exe)',
        availability: 'available',
        downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_x64-setup.exe`,
        filename: `Cibo-Supernova-${APP_VERSION}-Windows-Setup.exe`,
        note: 'If Windows Defender prompts on first launch, click "More info → Run anyway".',
      },
    ];
  }

  return [
    {
      id: 'pwa',
      name: '網頁一鍵安裝 (PWA)',
      badge: '立即可用・推薦',
      description: '全平台通用，自動跟隨線上最新版本，斷網也能離線獨立視窗執行。',
      actionLabel: '立即安裝成 App',
      availability: 'available',
    },
    {
      id: 'macos',
      name: 'macOS 安裝包 (.dmg)',
      badge: 'Apple Silicon・可下載',
      description: '使用 Rust + Tauri v2 打包的輕量原生程式，雙擊拖曳至應用程式資料夾即可離線執行。',
      actionLabel: '下載 macOS (.dmg)',
      availability: 'available',
      downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_aarch64.dmg`,
      filename: `Cibo-Supernova-${APP_VERSION}-macOS.dmg`,
      note: '未簽章版本首次開啟若遇系統提示，請右鍵點選「打開」。',
    },
    {
      id: 'windows',
      name: 'Windows 安裝包 (.exe)',
      badge: 'Windows 10/11・可下載',
      description: '使用 Rust + Tauri v2（NSIS）打包的原生安裝精靈，雙擊即可離線執行。',
      actionLabel: '下載 Windows (.exe)',
      availability: 'available',
      downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_x64-setup.exe`,
      filename: `Cibo-Supernova-${APP_VERSION}-Windows-Setup.exe`,
      note: '首次執行若出現 Windows Defender 提示，請點選「其他資訊 → 仍要執行」。',
    },
  ];
}

export const PLATFORM_DOWNLOADS: readonly PlatformDownloadItem[] = getPlatformDownloads('zh-TW');

export const FUTURE_PLATFORMS: ReadonlyArray<{
  readonly id: PlatformId;
  readonly label: string;
  readonly format: string;
}> = [
  { id: 'linux', label: 'Linux', format: '.AppImage / .deb' },
  { id: 'android', label: 'Android', format: '.apk' },
  { id: 'ios', label: 'iOS', format: '.ipa' },
];

export function isRunningInTauriDesktop(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return '__TAURI_INTERNALS__' in window;
}
