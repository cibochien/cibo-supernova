/**
 * 全功能操作說明目錄（單一資料來源，雙語同步）
 * 涵蓋本工具全部核心功能的操作步驟、示意圖類型、搜尋關鍵字與零資料污染跳轉定位點。
 */

export type FeatureCategory =
  | 'all'
  | 'tree'
  | 'free-tree'
  | 'graph'
  | 'code-tutorial'
  | 'app-sim'
  | 'workspace';

export type FeatureDiagramKind =
  | 'node-add-edit'
  | 'tree-views'
  | 'nlr-focus'
  | 'rule-guard'
  | 'free-forest'
  | 'cross-paste'
  | 'graph-algo'
  | 'graph-drag-link'
  | 'code-lab'
  | 'app-sim-export'
  | 'live-demo'
  | 'multi-pane'
  | 'clean-export'
  | 'theme-glass'
  | 'shortcuts';

export interface FeatureCatalogItem {
  readonly id: string;
  readonly category: Exclude<FeatureCategory, 'all'>;
  readonly diagram: FeatureDiagramKind;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly summaryZh: string;
  readonly summaryEn: string;
  readonly stepsZh: readonly string[];
  readonly stepsEn: readonly string[];
  readonly keywords: readonly string[];
  readonly toolId?:
    | 'tree-visualizer'
    | 'free-tree'
    | 'graph-visualizer'
    | 'code-tutorial'
    | 'app-simulator';
  readonly locatorSelector: string;
  readonly tipZh: string;
  readonly tipEn: string;
}

export const FEATURE_CATALOG: readonly FeatureCatalogItem[] = [
  {
    id: 'tree-hover-add-edit',
    category: 'tree',
    diagram: 'node-add-edit',
    titleZh: '靈動島懸停新增與長按 2 秒改值',
    titleEn: 'Hover + / × Add & 2s Long-Press Edit',
    summaryZh: '免切分頁直接在畫布節點上新增子節點、刪除節點或修改數值。',
    summaryEn: 'Add children, delete nodes, or edit values directly on the canvas.',
    stepsZh: [
      '滑鼠停在任一節點上，懸停左／右「+」泡泡即浮現虛影預覽。',
      '點擊「+」輸入數值即可新增子節點；點「×」立即刪除。',
      '長按節點 2 秒（或直接雙擊）即可就地修改節點資料。',
    ],
    stepsEn: [
      'Hover any node and rest on left/right "+" bubbles for ghost preview.',
      'Click "+" and type a value to add; click "×" to delete.',
      'Long-press a node for 2s (or double-click) to edit its value inline.',
    ],
    keywords: ['新增', '刪除', '長按', '改值', '虛影', '靈動島', 'add', 'edit', 'hover', 'ghost'],
    toolId: 'tree-visualizer',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '移到任一二元樹節點上，點「+」新增子節點或長按 2 秒改值！',
    tipEn: 'Hover any tree node to click "+" or hold 2s to edit inline!',
  },
  {
    id: 'tree-four-views',
    category: 'tree',
    diagram: 'tree-views',
    titleZh: '二元樹・指標結構・鏈結串列・LCRS 四視圖',
    titleEn: '4 Views: Tree, Pointers, Linked List & LCRS',
    summaryZh: '同一組樹資料可一鍵切換 4 種經典資料結構呈現方式。',
    summaryEn: 'Inspect the same tree in 4 synchronized classic representations.',
    stepsZh: [
      '在二元樹工具上方切換「二元樹 / 二元樹指標 / 單向鏈結串列 / LCRS 一般樹」。',
      'LCRS 視圖上方控制列預設收合以放大多工畫布，點擊即可展開編輯與 4 階段轉換。',
      '可在「建立樹」使用隨機產樹（不重複整數）或匯入檔案／AI 提示詞建樹。',
    ],
    stepsEn: [
      'Switch views at the top: Binary Tree, Pointers (L/Val/R), Singly Linked List, or LCRS.',
      'LCRS top bar collapses by default for cleaner split panes; click to expand full controls.',
      'Use Random Tree or File/AI Prompt Import under "Build Tree".',
    ],
    keywords: ['視圖', '鏈結串列', '指標', 'lcrs', '隨機', '匯入', 'linked list', 'pointer'],
    toolId: 'tree-visualizer',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '可在畫布上方切換四種資料結構視圖，懸停會同步亮起路徑！',
    tipEn: 'Switch among 4 views above the canvas; hover highlights paths in sync!',
  },
  {
    id: 'tree-nlr-focus',
    category: 'tree',
    diagram: 'nlr-focus',
    titleZh: '走訪播放・NLR 分類著色與動態聚焦子樹',
    titleEn: 'Traversal Playback, NLR Coloring & Subtree Focus',
    summaryZh: '逐步觀察前／中／後序與層序走訪，並用顏色區分 N/L/R 角色。',
    summaryEn: 'Step through Pre/In/Post/Level traversals with N/L/R role coloring.',
    stepsZh: [
      '切到「走訪」頁籤選擇前序 / 中序 / 後序 / 層序，按 Space 播放或 ←/→ 單步。',
      '開啟「NLR 分類著色」或「層級著色」觀察巢狀子樹結構。',
      '開啟「🎯 動態聚焦子樹」，點擊序列中任一節點即可單獨高亮該子樹。',
    ],
    stepsEn: [
      'Open "Traversal", pick Pre/In/Post/Level, press Space to play or ←/→ to step.',
      'Toggle NLR or Level coloring to inspect nested subtrees.',
      'Enable Subtree Focus and click any sequence badge to isolate its subtree.',
    ],
    keywords: ['走訪', '前序', '中序', '後序', '層序', 'nlr', '子樹', '播放', 'traversal', 'bfs', 'dfs'],
    toolId: 'tree-visualizer',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '切到「走訪」頁籤即可播放動畫、開啟 NLR 著色與點擊聚焦子樹！',
    tipEn: 'Switch to Traversal tab to play steps, enable NLR colors, or focus subtrees!',
  },
  {
    id: 'tree-rule-guard',
    category: 'tree',
    diagram: 'rule-guard',
    titleZh: 'BST / Heap 規則防呆與不合理操作定義卡',
    titleEn: 'BST & Heap Validation + Rule Definition Card',
    summaryZh: '直接編輯 BST 或 Max/Min-Heap 時自動防呆並解釋違反的課本定義。',
    summaryEn: 'Auto-validates BST ordering and Heap shape with textbook explanations.',
    stepsZh: [
      '將樹型設為 BST、Max-Heap 或 Min-Heap。',
      '若直接修改出違反順序或完全二元樹規則的數值，畫布上方會跳出規則橫幅。',
      '點擊橫幅「錯在哪？看規則定義」展開數學公式與白話解釋。',
    ],
    stepsEn: [
      'Select BST, Max-Heap, or Min-Heap mode.',
      'Invalid direct edits trigger a rule violation banner above the canvas.',
      'Click "Why? View Rule Definition" for formulas and plain explanations.',
    ],
    keywords: ['bst', 'heap', '堆積', '規則', '防呆', '定義', '二元搜尋樹', 'validation'],
    toolId: 'tree-visualizer',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '在 BST / Heap 模式改值時，系統會自動防呆並附上規則定義卡！',
    tipEn: 'Direct edits in BST/Heap mode auto-validate with rule definition cards!',
  },
  {
    id: 'free-tree-forest',
    category: 'free-tree',
    diagram: 'free-forest',
    titleZh: '自由一般樹：森林模式・框選拖移與拉線防成環',
    titleEn: 'Free General Tree: Forest, Marquee Select & Drag Link',
    summaryZh: '不限子節點數量，可畫多棵樹並自由拉線重組父子關係。',
    summaryEn: 'Unlimited branching and forests with safe cycle-guarded drag linking.',
    stepsZh: [
      '雙擊畫布空白處或點「＋ 新樹」建立多棵獨立樹（森林）。',
      '左鍵拖曳可框選多個節點整批移動、複製或按 Delete 刪除；右鍵／中鍵拖曳平移畫布。',
      '懸停節點拖曳左下角 🔗 把手拉線到另一節點，系統自動防止成環。',
    ],
    stepsEn: [
      'Double-click blank space or click "+ New Tree" to build a forest.',
      'Left-drag marquee-selects multiple nodes; right/middle-drag pans.',
      'Hover a node and drag its bottom-left 🔗 handle onto another node safely.',
    ],
    keywords: ['自由樹', '一般樹', '森林', '框選', '拉線', '防成環', 'free tree', 'forest', 'marquee'],
    toolId: 'free-tree',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '雙擊空白可建新樹，左鍵框選多節點、懸停左下 🔗 可拉線接父節點！',
    tipEn: 'Double-click blank to add a tree, left-drag to box-select, or drag 🔗 to link!',
  },
  {
    id: 'cross-tool-paste',
    category: 'free-tree',
    diagram: 'cross-paste',
    titleZh: '跨工具複製貼上（自由樹 → 二元樹 LCRS）',
    titleEn: 'Cross-Tool Copy & Paste (Free Tree → LCRS)',
    summaryZh: '把自由一般樹一鍵複製並貼到二元樹工具中直接轉換成 LCRS 二元樹。',
    summaryEn: 'Copy any Free Tree and paste it into Binary Tree as an LCRS tree.',
    stepsZh: [
      '在「自由一般樹」點擊上方「複製樹結構」。',
      '切到「二元樹視覺化」的 LCRS 視圖，點「貼上自由樹」。',
      '或開雙視窗模式左右對照，即時觀察一般樹如何轉成左子右兄二元樹。',
    ],
    stepsEn: [
      'Click "Copy Tree" in Free General Tree.',
      'Switch to Binary Tree → LCRS view and click "Paste Free Tree".',
      'Combine with 2-Pane Split View to compare side-by-side.',
    ],
    keywords: ['複製', '貼上', '跨工具', 'lcrs', '左子右兄', 'copy', 'paste'],
    toolId: 'free-tree',
    locatorSelector: '[data-tour="tools-nav"]',
    tipZh: '在自由樹複製後切到二元樹 LCRS 視圖，一鍵即可貼上轉換！',
    tipEn: 'Copy in Free Tree, then switch to Binary Tree LCRS view to paste!',
  },
  {
    id: 'graph-algos-notation',
    category: 'graph',
    diagram: 'graph-algo',
    titleZh: '圖論課本級八大演算法與 (v, a) / <v, a> 生圖',
    titleEn: '8 Textbook Graph Algorithms & (v, a) / <v, a> Input',
    summaryZh: '涵蓋 BFS/DFS、Dijkstra、Prim/Kruskal/Sollin MST、AOV 拓撲、AOE 關鍵路徑與連通性 (CC/SCC)。',
    summaryEn: 'Run BFS/DFS, Dijkstra, Prim/Kruskal/Sollin MST, AOV, AOE (CPM), and CC/Tarjan SCC.',
    stepsZh: [
      '透過 4 類分組選擇器挑選走訪、最短路徑、最小生成樹、拓撲／關鍵路徑或連通性分析。',
      '在模擬頁或編輯頁輸入課本記法如 (A, B, 4) 或有向 <A, B, 3>，一鍵產生圖形。',
      '畫布疊層即時標示關鍵路徑、拒絕成環紅虛線、連通分量色塊與點邊集合 G=(V,E)。',
    ],
    stepsEn: [
      'Choose from 4 grouped categories: Traversal, Shortest Path, MST (incl. Sollin), AOV/AOE, and CC/SCC.',
      'Enter textbook notation like (A, B, 4) or <A, B, 3> to generate graphs instantly.',
      'Canvas overlays highlight critical paths, rejected cycle edges, components, and G=(V,E).',
    ],
    keywords: [
      '圖論',
      'bfs',
      'dfs',
      'dijkstra',
      'prim',
      'kruskal',
      'sollin',
      'boruvka',
      'mst',
      'aov',
      'aoe',
      'cpm',
      'tarjan',
      'scc',
      '課本',
      '記法',
      'graph',
    ],
    toolId: 'graph-visualizer',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '已切至圖論工具！可執行八大課本演算法或輸入 (A, B, 4) / <A, B> 記法生圖。',
    tipEn: 'In Graph tool: run 8 textbook algorithms or type (A, B, 4) / <A, B> notation!',
  },
  {
    id: 'graph-drag-link',
    category: 'graph',
    diagram: 'graph-drag-link',
    titleZh: '圖論節點零延遲拖曳與左下 ↗ 拉線建邊',
    titleEn: 'Zero-Lag Node Drag & Bottom-Left ↗ Edge Handle',
    summaryZh: '播放中也能自由拖動節點位置，懸停拉線直接連接兩點。',
    summaryEn: 'Drag nodes freely even mid-playback, or drag ↗ handles to add edges.',
    stepsZh: [
      '直接拖曳任一圖論節點調整排版，演算法步驟與播放進度完全不中斷。',
      '滑鼠停在節點上，拖曳左下角「↗」接點到另一節點即可快速建邊（自動防自環與重複邊）。',
      '頂部右側長按「清空」膠囊可安全重設整張畫布。',
    ],
    stepsEn: [
      'Drag any node to rearrange layout without interrupting playback.',
      'Hover a node and drag its bottom-left "↗" handle to connect edges safely.',
      'Hold the top-right Clear pill to safely wipe the canvas.',
    ],
    keywords: ['拖曳', '拉線', '建邊', '清空', '長按', 'drag', 'edge', 'connect'],
    toolId: 'graph-visualizer',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '拖曳節點可即時排版，懸停左下 ↗ 把手可直接拉線建邊！',
    tipEn: 'Drag nodes freely or pull the bottom-left ↗ handle to connect edges!',
  },
  {
    id: 'app-sim-import',
    category: 'app-sim',
    diagram: 'app-sim-export',
    titleZh: '應用層面模擬（Huffman 壓縮 / Trie 補全）一鍵渲染',
    titleEn: 'App Simulator (Huffman / Trie) One-Click Render',
    summaryZh: '體驗無損壓縮與即時搜尋補全，並把產生的樹一鍵匯入主畫布。',
    summaryEn: 'Simulate Huffman coding & Trie autocomplete, then export trees to canvas.',
    stepsZh: [
      '切到「應用層面模擬」，輸入任意文字觀看 Huffman 編碼樹與壓縮率，或試玩 Trie 自動補全。',
      '點擊「一鍵匯入至二元樹 / 自由樹畫布」按鈕。',
      '系統自動跳轉並渲染排版出你剛剛產生的真實編碼樹／字典樹。',
    ],
    stepsEn: [
      'Open App Simulator to test Huffman compression or Trie autocomplete.',
      'Click the one-click export button to send the tree to Binary or Free Tree.',
      'The target canvas automatically renders and centers your generated tree.',
    ],
    keywords: ['應用模擬', 'huffman', 'trie', '霍夫曼', '壓縮', '補全', '自動完成', '一鍵'],
    toolId: 'app-simulator',
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '在應用模擬輸入文字後，點一鍵匯入即可把真實 Huffman／Trie 樹渲染到畫布！',
    tipEn: 'Type text in App Simulator, then click one-click export to render on canvas!',
  },
  {
    id: 'workspace-multi-pane',
    category: 'workspace',
    diagram: 'multi-pane',
    titleZh: '1～4 多工分割視窗・共用控制列與同步播放',
    titleEn: '1–4 Multi-Pane Split View & Synced Playback',
    summaryZh: '最多同時開 4 個視窗對照不同演算法，並支援拖曳比例與同步播放。',
    summaryEn: 'Compare up to 4 panes side-by-side with resizable dividers and sync play.',
    stepsZh: [
      '點右上角佈局圖示切換 1 / 2 / 3 / 4 圖模式。',
      '拖曳視窗之間的分隔線即可自由調整寬高比例。',
      '3/4 圖模式下，點擊任一格子（亮綠燈）即成為焦點，控制列自動投射到頂部共用列。',
    ],
    stepsEn: [
      'Click the top-right layout switcher for 1, 2, 3, or 4 panes.',
      'Drag dividers between panes to resize freely.',
      'In 3/4-pane mode, click any pane (green dot) to project its controls to the top bar.',
    ],
    keywords: ['多視窗', '分割', '同步播放', '多工', '焦點', 'pane', 'split', 'layout'],
    locatorSelector: '[data-tour="layout-switch"]',
    tipZh: '點這裡切換 1 / 2 / 3 / 4 多工分割視窗，並可拖曳分隔線對照學習！',
    tipEn: 'Click here to switch between 1, 2, 3, or 4 multi-pane layouts!',
  },
  {
    id: 'workspace-clean-export',
    category: 'workspace',
    diagram: 'clean-export',
    titleZh: '純淨預覽模式與統一匯出高解析 SVG / PNG',
    titleEn: 'Clean Preview Mode & Crisp SVG / PNG Export',
    summaryZh: '一鍵隱藏控制列放大畫布，或將多視窗畫面匯出成講義／簡報圖檔。',
    summaryEn: 'Maximize canvas space or export crisp SVG/PNG images for slides and notes.',
    stepsZh: [
      '點右上角「✨」進入純淨預覽；再次點擊目前頁籤也可收合上方工具面板。',
      '點匯出按鈕開啟 Export Studio，可選擇單一或全部視窗匯出高解析 SVG / PNG。',
      '經典 Slate 主題底部另提供「講義白紙」高對比純白截圖模式。',
    ],
    stepsEn: [
      'Click "✨" for Clean Preview, or click the active tab again to collapse toolbars.',
      'Open Export Studio to export single or all panes as crisp SVG or PNG.',
      'Classic Slate also includes an Exam Paper high-contrast white mode at the bottom.',
    ],
    keywords: ['純淨預覽', '匯出', 'svg', 'png', '截圖', '白紙', 'export', 'clean'],
    locatorSelector: '[data-tour="workspace-canvas"]',
    tipZh: '點右上角 ✨ 可進純淨預覽，或開匯出視窗存成高解析 SVG / PNG！',
    tipEn: 'Use top-right ✨ for Clean Preview or Export Studio for crisp SVG / PNG!',
  },
  {
    id: 'workspace-themes-glass',
    category: 'workspace',
    diagram: 'theme-glass',
    titleZh: '四大視覺風格全站對齊・深淺過場與液態玻璃光學',
    titleEn: '4 Unified Visual Themes, Transitions & Liquid Glass',
    summaryZh: '全站五大工具（含程式教學與應用模擬）皆同步對齊四大風格與三種液態玻璃光學。',
    summaryEn: 'All 5 tools (including Code Lab & App Sim) align with 4 themes and Liquid Glass optics.',
    stepsZh: [
      '點右上角日／月圖示體驗主題專屬深淺切換過場，介面與卡片風格全站即時同步。',
      '點右上角「⚙ 系統設定 → 外觀風格」切換經典 Slate、Apple、Linear 極客與 Swiss 工業風。',
      '每個主題皆有專屬節點懸停／長按動效（水波紋 / 12 角星環 / 12 齒機械齒輪）與彩蛋。',
    ],
    stepsEn: [
      'Click Sun/Moon for themed transitions; every tool and card updates in lockstep.',
      'Open Settings (⚙) → Appearance for Classic, Apple Glass, Linear Geist, and Swiss themes.',
      'Each theme features unique hover & hold rings (Ripples, 12-point Star, 12-tooth Gear).',
    ],
    keywords: ['主題', '風格', '深色', '淺色', '液態玻璃', 'apple', 'linear', 'swiss', 'theme'],
    locatorSelector: '[data-tour="settings-button"]',
    tipZh: '點這裡開啟「系統設定 → 外觀風格」，即可切換四大主題與液態玻璃質感！',
    tipEn: 'Open Settings (⚙) → Appearance here to customize themes & Liquid Glass!',
  },
  {
    id: 'workspace-shortcuts',
    category: 'workspace',
    diagram: 'shortcuts',
    titleZh: '⌘K 極速指令列與全站鍵盤快捷鍵',
    titleEn: '⌘K Command Palette & Global Keyboard Shortcuts',
    summaryZh: '隨時按下 ⌘K / Ctrl+K 快速切換工具、主題、匯出或召喚彩蛋。',
    summaryEn: 'Press ⌘K / Ctrl+K anytime to jump tools, layouts, themes, or export.',
    stepsZh: [
      '任意頁面按 ⌘K（Windows 為 Ctrl+K）開啟極速指令列；極客主題另支援按 / 開啟。',
      '動畫播放中：Space 播放／暫停、← / → 單步、R 重設、Esc 取消選取或關閉彈窗。',
      '支援跨視窗 Cmd/Ctrl + C / V 複製貼上節點與樹結構。',
    ],
    stepsEn: [
      'Press ⌘K (or Ctrl+K) anywhere for Command Palette (or "/" in Linear Geist).',
      'Playback keys: Space Play/Pause, ← / → Step, R Reset, Esc Close/Clear.',
      'Use Cmd/Ctrl + C / V to copy/paste nodes or trees across panes.',
    ],
    keywords: ['快捷鍵', '指令列', 'cmd+k', 'ctrl+k', 'space', 'esc', 'shortcut', 'command'],
    locatorSelector: '[data-tour="tools-nav"]',
    tipZh: '隨時按 ⌘K（或 Ctrl+K）可秒開指令列，Space 播放／暫停、←/→ 單步！',
    tipEn: 'Press ⌘K / Ctrl+K for Command Palette, Space to play, and ←/→ to step!',
  },
];
