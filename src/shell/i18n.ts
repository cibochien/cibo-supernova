export type Locale = 'zh-TW' | 'en';
export type Theme = 'light' | 'dark';

export interface ShellMessages {
  readonly appTitle: string;
  readonly appSubtitle: string;
  readonly mountedTools: string;
  readonly installButton: string;
  readonly installBadgeDesktop: string;
  readonly installBadgeWeb: string;
  readonly emptyWorkspace: string;
  readonly modalTitle: string;
  readonly modalDesktopBadge: string;
  readonly modalSubtitle: string;
  readonly modalClose: string;
  readonly modalFutureLabel: string;
  readonly themeToDark: string;
  readonly themeToLight: string;
  readonly langToggleLabel: string;
}

export const SHELL_MESSAGES: Record<Locale, ShellMessages> = {
  'zh-TW': {
    appTitle: '演算法視覺化工具箱',
    appSubtitle: '積木式模組架構・隨時擴充新工具',
    mountedTools: '已掛載工具',
    installButton: '下載與安裝中心',
    installBadgeDesktop: '桌面版已就緒',
    installBadgeWeb: '網頁 / macOS / Windows',
    emptyWorkspace: '尚未掛載任何工具。',
    modalTitle: '下載與安裝 Cibo Supernova',
    modalDesktopBadge: '目前已於桌面版執行',
    modalSubtitle:
      '支援免安裝 PWA 離線 App、macOS（.dmg）與 Windows（.exe）原生桌面包，架構並預留 Linux / Android / iOS 擴充。',
    modalClose: '✕ 關閉',
    modalFutureLabel: '未來擴充支援：',
    themeToDark: '深色',
    themeToLight: '淺色',
    langToggleLabel: 'EN',
  },
  en: {
    appTitle: 'Algorithm Visualizer Toolbox',
    appSubtitle: 'Modular architecture · Easy to extend',
    mountedTools: 'Mounted Tools',
    installButton: 'Downloads & Install',
    installBadgeDesktop: 'Desktop Ready',
    installBadgeWeb: 'Web / macOS / Windows',
    emptyWorkspace: 'No tools mounted yet.',
    modalTitle: 'Download & Install Cibo Supernova',
    modalDesktopBadge: 'Running on Desktop',
    modalSubtitle:
      'Supports offline PWA install, native macOS (.dmg) and Windows (.exe) packages, with Linux / Android / iOS planned.',
    modalClose: '✕ Close',
    modalFutureLabel: 'Planned platforms:',
    themeToDark: 'Dark',
    themeToLight: 'Light',
    langToggleLabel: '中文',
  },
};

export const TOOL_NAME_EN: Record<string, { readonly name: string; readonly description: string }> = {
  'tree-visualizer': {
    name: 'Tree Visualizer',
    description: 'Binary tree builder, traversals, search, heap & LCRS conversion',
  },
};
