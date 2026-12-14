export type DemoScenarioId =
  | 'dynamic-island-add'
  | 'long-press-edit'
  | 'traversal-focus'
  | 'free-tree-link'
  | 'graph-app-export';

export interface DemoStep {
  readonly cursorX: number;
  readonly cursorY: number;
  readonly clicking?: boolean;
  readonly holding?: boolean;
  readonly captionZh: string;
  readonly captionEn: string;
  readonly phase: 'idle' | 'hover' | 'stretch' | 'ghost' | 'commit' | 'warn';
}

export interface DemoScenario {
  readonly id: DemoScenarioId;
  readonly tabZh: string;
  readonly tabEn: string;
  readonly badgeZh: string;
  readonly badgeEn: string;
  readonly steps: readonly DemoStep[];
}

export const DEMO_SCENARIOS: readonly DemoScenario[] = [
  {
    id: 'dynamic-island-add',
    tabZh: '靈動島新增節點',
    tabEn: 'Dynamic Island Add',
    badgeZh: '液態分離＋虛化預覽',
    badgeEn: 'Liquid Split + Ghost',
    steps: [
      {
        cursorX: 160,
        cursorY: 44,
        phase: 'hover',
        captionZh: '1. 滑鼠懸停父節點，浮出「+」快速新增泡泡',
        captionEn: '1. Hover parent node to reveal the "+" quick-add bubble',
      },
      {
        cursorX: 186,
        cursorY: 62,
        phase: 'stretch',
        captionZh: '2. 游標移至「+」，液滴如靈動島般拉絲分離滑向子節點位置',
        captionEn: '2. Hover "+": a liquid droplet stretches & separates like Dynamic Island',
      },
      {
        cursorX: 186,
        cursorY: 62,
        phase: 'ghost',
        captionZh: '3. 到定位後呈現半透明虛化模擬節點與虛線預覽邊（確認落點）',
        captionEn: '3. Ghost preview node & dashed edge show exact landing spot',
      },
      {
        cursorX: 186,
        cursorY: 62,
        clicking: true,
        phase: 'commit',
        captionZh: '4. 點擊確認，虛影瞬間實體化為正式新節點',
        captionEn: '4. Click to confirm: ghost solidifies into a real child node',
      },
    ],
  },
  {
    id: 'long-press-edit',
    tabZh: '長按蓄力編輯',
    tabEn: 'Hold-to-Edit',
    badgeZh: '2 秒綠圈讀秒',
    badgeEn: '2s Charge Ring',
    steps: [
      {
        cursorX: 160,
        cursorY: 54,
        phase: 'hover',
        captionZh: '1. 游標停在任一節點上，提示長按 2 秒可原地改值',
        captionEn: '1. Hover any node to see the hold-2s edit hint',
      },
      {
        cursorX: 160,
        cursorY: 54,
        holding: true,
        phase: 'stretch',
        captionZh: '2. 按住左鍵不放，亮綠蓄力圓環順時針填滿',
        captionEn: '2. Press & hold: bright green charge ring fills clockwise',
      },
      {
        cursorX: 160,
        cursorY: 96,
        clicking: true,
        phase: 'commit',
        captionZh: '3. 蓄力完成彈出液態玻璃輸入框，輸入新值（50 → 88）立即生效',
        captionEn: '3. Liquid Glass prompt pops up to edit value (50 → 88) in place',
      },
    ],
  },
  {
    id: 'traversal-focus',
    tabZh: '走訪與子樹聚焦',
    tabEn: 'Traversal & Focus',
    badgeZh: 'NLR 著色＋淡化',
    badgeEn: 'NLR + Subtree Dim',
    steps: [
      {
        cursorX: 160,
        cursorY: 42,
        clicking: true,
        phase: 'hover',
        captionZh: '1. 啟動前序走訪（N → L → R），根節點先亮起高亮環',
        captionEn: '1. Start Preorder (N → L → R): root highlights first',
      },
      {
        cursorX: 108,
        cursorY: 96,
        phase: 'stretch',
        captionZh: '2. 沿左子樹推進，已走訪節點轉為翡翠綠並聚焦當前子樹',
        captionEn: '2. Advance into left subtree: visited nodes turn emerald',
      },
      {
        cursorX: 214,
        cursorY: 96,
        phase: 'commit',
        captionZh: '3. 走訪完成觸發雙環完成光脈，點擊任一序列值可鎖定子樹',
        captionEn: '3. Completion wave fires; click any step chip to focus its subtree',
      },
    ],
  },
  {
    id: 'free-tree-link',
    tabZh: '自由樹拉線防環',
    tabEn: 'Free Tree Guard',
    badgeZh: '自動偵測成環',
    badgeEn: 'Cycle Prevention',
    steps: [
      {
        cursorX: 104,
        cursorY: 94,
        holding: true,
        phase: 'hover',
        captionZh: '1. 從子節點拉出連線把手，自由重新指定父節點',
        captionEn: '1. Drag link handle from a node to reparent freely',
      },
      {
        cursorX: 160,
        cursorY: 40,
        holding: true,
        phase: 'warn',
        captionZh: '2. 若拉回自身祖先將形成環，系統立即以紅虛線攔截並說明規則',
        captionEn: '2. Linking to an ancestor triggers red cycle-guard warning',
      },
      {
        cursorX: 230,
        cursorY: 54,
        clicking: true,
        phase: 'commit',
        captionZh: '3. 改連至另一棵合法樹根，安全合併為多叉樹並支援自動整理',
        captionEn: '3. Drop on a valid root to safely merge into a multi-way tree',
      },
    ],
  },
  {
    id: 'graph-app-export',
    tabZh: '圖論與應用匯入',
    tabEn: 'Graph & App Sim',
    badgeZh: '最短路徑＋一鍵渲染',
    badgeEn: 'Shortest Path + Send',
    steps: [
      {
        cursorX: 84,
        cursorY: 82,
        clicking: true,
        phase: 'hover',
        captionZh: '1. 選定起點執行 Dijkstra，優先展開權重最小鄰邊',
        captionEn: '1. Pick source for Dijkstra to relax minimum-weight frontier',
      },
      {
        cursorX: 164,
        cursorY: 40,
        phase: 'stretch',
        captionZh: '2. 活躍邊線呈現流光脈衝，即時更新各節點最短距離',
        captionEn: '2. Active edges pulse while shortest distances update live',
      },
      {
        cursorX: 244,
        cursorY: 82,
        clicking: true,
        phase: 'commit',
        captionZh: '3. 應用模擬（Huffman / Trie）同樣可一鍵匯入主畫布自動排版',
        captionEn: '3. App Sim (Huffman / Trie) also sends trees to main canvas in 1 click',
      },
    ],
  },
];
