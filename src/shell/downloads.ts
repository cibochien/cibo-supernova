import pkg from '../../package.json';
import type { Locale } from './i18n';

export type PlatformId = 'pwa' | 'macos' | 'windows' | 'android' | 'linux' | 'ios';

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
 * 跨平台下載與安裝清單（資料驅動，涵蓋 PWA、macOS、Windows、Android APK 與 Linux AppImage）。
 */
export function getPlatformDownloads(locale: Locale): readonly PlatformDownloadItem[] {
  if (locale === 'en') {
    return [
      {
        id: 'pwa',
        name: 'Web App Install (PWA)',
        badge: 'All Devices · Recommended',
        description:
          'Instant zero-download install on Desktop, Android Chrome, and iOS Safari. Auto-updates and works offline.',
        actionLabel: 'Install as App',
        availability: 'available',
      },
      {
        id: 'macos',
        name: 'macOS Installer (.dmg)',
        badge: 'Apple Silicon · Ready',
        description:
          'Lightweight native desktop app built with Rust + Tauri v2. Drag to Applications to run offline.',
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
      {
        id: 'android',
        name: 'Android Package (.apk)',
        badge: 'Android 7.0+ · Offline APK',
        description:
          'Self-contained offline Android APK for phones and tablets (or use Chrome "Install as App" above).',
        actionLabel: 'Download Android (.apk)',
        availability: 'available',
        downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_android.apk`,
        filename: `Cibo-Supernova-${APP_VERSION}-Android.apk`,
        note: 'If prompted by Android Play Protect / unknown sources, allow install to open offline.',
      },
      {
        id: 'linux',
        name: 'Linux Bundle (.AppImage)',
        badge: 'x86_64 · Portable',
        description:
          'Portable Linux AppImage built with Rust + Tauri v2 for Ubuntu, Debian, Fedora, and Arch.',
        actionLabel: 'Download Linux (.AppImage)',
        availability: 'available',
        downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_amd64.AppImage`,
        filename: `Cibo-Supernova-${APP_VERSION}-Linux.AppImage`,
        note: 'Run `chmod +x` on the downloaded .AppImage file before launching.',
      },
    ];
  }

  return [
    {
      id: 'pwa',
      name: '網頁一鍵安裝 (PWA)',
      badge: '全平台通用・最推薦',
      description: '支援電腦、Android 手機與 iPad/iPhone 免下載安裝，自動同步最新版且斷網可離線執行。',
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
    {
      id: 'android',
      name: 'Android 安裝包 (.apk)',
      badge: 'Android 7.0+・離線 APK',
      description: '內嵌完整前端引擎的獨立離線 Android 安裝包，適合手機與平板直接安裝學習。',
      actionLabel: '下載 Android (.apk)',
      availability: 'available',
      downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_android.apk`,
      filename: `Cibo-Supernova-${APP_VERSION}-Android.apk`,
      note: '首次安裝自簽章 APK 若遇系統詢問，請允許「安裝未知應用程式」或「仍要安裝」。',
    },
    {
      id: 'linux',
      name: 'Linux 免安裝包 (.AppImage)',
      badge: 'x86_64・可攜式',
      description: '使用 Rust + Tauri v2 打包的 Linux 單檔執行包，支援 Ubuntu / Debian / Fedora。',
      actionLabel: '下載 Linux (.AppImage)',
      availability: 'available',
      downloadUrl: `${RELEASE_DOWNLOAD_BASE}/Cibo.Supernova_${APP_VERSION}_amd64.AppImage`,
      filename: `Cibo-Supernova-${APP_VERSION}-Linux.AppImage`,
      note: '下載後請先執行 `chmod +x` 賦予執行權限即可直接啟動。',
    },
  ];
}

export const PLATFORM_DOWNLOADS: readonly PlatformDownloadItem[] = getPlatformDownloads('zh-TW');

export const FUTURE_PLATFORMS: ReadonlyArray<{
  readonly id: PlatformId;
  readonly label: string;
  readonly format: string;
}> = [
  { id: 'ios', label: 'iOS / iPadOS', format: 'Safari 分享 → 加入主畫面（離線可用） / .ipa 規劃中' },
];

export function isRunningInTauriDesktop(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return '__TAURI_INTERNALS__' in window;
}
