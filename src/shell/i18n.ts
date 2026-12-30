export type Locale = 'zh-TW' | 'en';
export type Theme = 'light' | 'dark';

export interface ShellMessages {
  readonly appTitle: string;
  readonly appSubtitle: string;
  readonly mountedTools: string;
  readonly categoryTreesAndGraphs: string;
  readonly categoryGeneral: string;
  readonly navAriaLabel: string;
  readonly installButton: string;
  readonly installBadgeDesktop: string;
  readonly installBadgeWeb: string;
  readonly emptyWorkspace: string;
  readonly modalAriaLabel: string;
  readonly modalTitle: string;
  readonly modalDesktopBadge: string;
  readonly modalSubtitle: string;
  readonly modalClose: string;
  readonly modalFutureLabel: string;
  readonly modalReleasesLink: string;
  readonly pwaAcceptedTip: string;
  readonly pwaManualTip: string;
  readonly ciReadyFallbackTip: string;
  readonly downloadStartedPrefix: string;
  readonly themeToDark: string;
  readonly themeToLight: string;
  readonly themeToDarkTitle: string;
  readonly themeToLightTitle: string;
  readonly langToggleLabel: string;
  readonly langToggleTitle: string;
  readonly splitViewEnable: string;
  readonly splitViewDisable: string;
  readonly splitViewTitle: string;
  readonly paneLeftLabel: string;
  readonly paneRightLabel: string;
  readonly splitTargetLabel: string;
  readonly splitResizeAriaLabel: string;
  readonly sidebarToggleTitle: string;
  readonly cleanPreviewEnable: string;
  readonly cleanPreviewDisable: string;
  readonly cleanPreviewTitle: string;
}

export const SHELL_MESSAGES: Record<Locale, ShellMessages> = {
  'zh-TW': {
    appTitle: '演算法視覺化工具箱',
    appSubtitle: '資料結構互動教學',
    mountedTools: '已掛載工具',
    categoryTreesAndGraphs: '樹與圖形資料結構',
    categoryGeneral: '其他工具',
    navAriaLabel: '工具選單',
    installButton: '下載與安裝中心',
    installBadgeDesktop: '桌面版已就緒',
    installBadgeWeb: 'PWA / macOS / Win / APK / Linux',
    emptyWorkspace: '尚未掛載任何工具。',
    modalAriaLabel: '下載與安裝 Cibo Supernova',
    modalTitle: '下載與安裝 Cibo Supernova',
    modalDesktopBadge: '目前已於桌面版執行',
    modalSubtitle:
      '支援免安裝 PWA 離線 App，以及 macOS（.dmg）、Windows（.exe）、Android（.apk）與 Linux（.AppImage）獨立離線安裝包。',
    modalClose: '✕ 關閉',
    modalFutureLabel: 'iOS / iPadOS 行動端提示：',
    modalReleasesLink: '前往 GitHub Releases 檢視所有版本 ↗',
    pwaAcceptedTip: '已開始安裝至您的裝置！',
    pwaManualTip:
      'Chrome / Edge 請點網址列右側「安裝」圖示；macOS Safari 請點選上方選單「檔案 → 加入 Dock」即可變成獨立程式。',
    ciReadyFallbackTip:
      '此平台已透過 GitHub Actions 跨平台管線就緒，推送版本標籤後即可自動產出安裝檔。',
    downloadStartedPrefix: '已開始下載',
    themeToDark: '深色',
    themeToLight: '淺色',
    themeToDarkTitle: '切換深色模式（黑化）',
    themeToLightTitle: '切換淺色模式',
    langToggleLabel: 'EN',
    langToggleTitle: '切換繁體中文 / English',
    splitViewEnable: '雙視窗',
    splitViewDisable: '單視窗',
    splitViewTitle: '切換單／雙分割視窗（並排多工對照）',
    paneLeftLabel: '圖一',
    paneRightLabel: '圖二',
    splitTargetLabel: '切換對象',
    splitResizeAriaLabel: '拖曳調整左右視窗比例',
    sidebarToggleTitle: '收合／展開左側工具欄（留更多空間給畫布）',
    cleanPreviewEnable: '純淨預覽',
    cleanPreviewDisable: '退出純淨',
    cleanPreviewTitle: '一鍵隱藏所有面板、抽屜與圖例，呈現最乾淨的畫布預覽',
  },
  en: {
    appTitle: 'Algorithm Visualizer Toolbox',
    appSubtitle: 'Interactive Data Structures',
    mountedTools: 'Mounted Tools',
    categoryTreesAndGraphs: 'Trees & Graphs',
    categoryGeneral: 'General Tools',
    navAriaLabel: 'Tool menu',
    installButton: 'Downloads & Install',
    installBadgeDesktop: 'Desktop Ready',
    installBadgeWeb: 'PWA / macOS / Win / APK / Linux',
    emptyWorkspace: 'No tools mounted yet.',
    modalAriaLabel: 'Download and install Cibo Supernova',
    modalTitle: 'Download & Install Cibo Supernova',
    modalDesktopBadge: 'Running on Desktop',
    modalSubtitle:
      'Supports instant offline PWA install, plus standalone macOS (.dmg), Windows (.exe), Android (.apk), and Linux (.AppImage) packages.',
    modalClose: '✕ Close',
    modalFutureLabel: 'iOS / iPadOS tip:',
    modalReleasesLink: 'View all releases on GitHub ↗',
    pwaAcceptedTip: 'Installation started on your device!',
    pwaManualTip:
      'In Chrome / Edge, click the Install icon in the address bar; in macOS Safari, use File → Add to Dock.',
    ciReadyFallbackTip:
      'This platform is ready in GitHub Actions and will build automatically on the next release tag.',
    downloadStartedPrefix: 'Started downloading',
    themeToDark: 'Dark',
    themeToLight: 'Light',
    themeToDarkTitle: 'Switch to dark mode',
    themeToLightTitle: 'Switch to light mode',
    langToggleLabel: '中文',
    langToggleTitle: 'Switch Traditional Chinese / English',
    splitViewEnable: 'Split',
    splitViewDisable: 'Single',
    splitViewTitle: 'Toggle single / split dual-pane workspace',
    paneLeftLabel: 'View 1',
    paneRightLabel: 'View 2',
    splitTargetLabel: 'Target',
    splitResizeAriaLabel: 'Drag to resize split panes',
    sidebarToggleTitle: 'Collapse / expand left sidebar for more canvas space',
    cleanPreviewEnable: 'Clean View',
    cleanPreviewDisable: 'Exit Clean',
    cleanPreviewTitle: 'Hide all panels, drawers, and legends for the cleanest canvas preview',
  },
};

export const TOOL_NAME_EN: Record<string, { readonly name: string; readonly description: string }> = {
  'tree-visualizer': {
    name: 'Tree Visualizer',
    description: 'Binary trees, traversals, search, heaps & LCRS/linked-list views',
  },
  'graph-visualizer': {
    name: 'Graph Visualizer',
    description: 'BFS, DFS, Dijkstra & Prim/Kruskal MST with Queue, Stack, Heap & Union-Find',
  },
  'free-tree': {
    name: 'Free General Tree',
    description: 'Drag nodes freely to build arbitrary general trees with one-click auto layout',
  },
  'code-tutorial': {
    name: 'Code Tutorial',
    description: 'Beginner-friendly interactive DS coding sandbox with live output & AI tutor prompts',
  },
  'app-simulator': {
    name: 'App Simulator',
    description: 'Real-world Huffman lossless compression & Trie live search autocomplete',
  },
};
