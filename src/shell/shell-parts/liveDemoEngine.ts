import { EXTRA_LIVE_DEMO_SCENARIOS } from './liveDemoNewScenarios';

export type LiveDemoScenarioId =
  | 'tree-add-edit'
  | 'heap-max-min'
  | 'traversal-nlr'
  | 'build-binary-tree'
  | 'free-tree-demo'
  | 'linked-list-view'
  | 'lcrs-convert'
  | 'copy-paste-sync'
  | 'graph-dijkstra-horowitz'
  | 'graph-mst-edit'
  | 'code-tutorial-js-run'
  | 'code-tutorial-c-arch'
  | 'app-sim-huffman-trie'
  | 'app-sim-import-canvas';
export type LiveDemoSpeed = 1 | 0.5 | 0.25;

export const LIVE_DEMO_SPEEDS: readonly LiveDemoSpeed[] = [1, 0.5, 0.25];

export function getNextLiveDemoSpeed(current: LiveDemoSpeed): LiveDemoSpeed {
  const idx = LIVE_DEMO_SPEEDS.indexOf(current);
  return LIVE_DEMO_SPEEDS[(idx + 1) % LIVE_DEMO_SPEEDS.length] ?? 1;
}

export const LIVE_DEMO_START_EVENT = 'cbs:start-live-demo';

export function dispatchStartLiveDemo(scenarioId: LiveDemoScenarioId): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ readonly scenarioId: LiveDemoScenarioId }>(LIVE_DEMO_START_EVENT, {
        detail: { scenarioId },
      }),
    );
  }
}

export type LiveDemoActionKind =
  | 'click'
  | 'type'
  | 'long-press'
  | 'ensure-checked'
  | 'drag-connect'
  | 'observe';
export type LiveDemoStepPace = 'fast' | 'normal';

export interface LiveDemoStep {
  readonly id: string;
  readonly selector: string;
  readonly action: LiveDemoActionKind;
  /** fast: 開關/分頁/收合輕量快節奏；normal: 核心視覺操作 */
  readonly pace?: LiveDemoStepPace;
  readonly optional?: boolean;
  /** 若此選擇器已存在於 DOM，代表目標面板已展開，跳過點擊避免 toggle 反關 */
  readonly ensureOpenPanelSelector?: string;
  /** drag-connect 專用：拖曳終點目標選擇器與起始把手選擇器 */
  readonly targetSelector?: string;
  readonly handleSelector?: string;
  readonly value?: string;
  readonly holdMs?: number;
  readonly delayAfterMs: number;
  readonly doingZh: string;
  readonly doingEn: string;
  readonly purposeZh: string;
  readonly purposeEn: string;
}

export interface LiveDemoScenario {
  readonly id: LiveDemoScenarioId;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly badgeZh: string;
  readonly badgeEn: string;
  readonly toolId: string;
  /** 若為 true，演示開始前自動確保畫布位於「標準樹狀圖」視圖 */
  readonly ensureStandardTreeView?: boolean;
  /** 若有值，演示進場前於背景靜默建立此層序樹（砍掉開頭手動打字前戲） */
  readonly silentSeedTree?: string;
  readonly steps: readonly LiveDemoStep[];
}

const CORE_LIVE_DEMO_SCENARIOS: readonly LiveDemoScenario[] = [
  {
    id: 'tree-add-edit',
    labelZh: '劇本 1｜BST 樹狀圖新增、搜尋與改值',
    labelEn: 'Demo 1 · BST Insert, Search & Edit',
    badgeZh: '~18 秒',
    badgeEn: '~18s',
    toolId: 'tree-visualizer',
    ensureStandardTreeView: true,
    silentSeedTree: '50, 30, 70, 20, 40, 60, 80',
    steps: [
      {
        id: 'open-mutate-tab',
        selector: '[data-demo-id="tree-tab-mutate"]',
        action: 'click',
        pace: 'fast',
        ensureOpenPanelSelector: '[data-demo-id="mutate-value-input"]',
        delayAfterMs: 420,
        doingZh: '切換至「3. BST / 堆積」動態增刪面板',
        doingEn: 'Switching to the "3. BST / Heap" mutation panel',
        purposeZh: '開啟二元搜尋樹與堆積的互動插入／刪除入口',
        purposeEn: 'Opens interactive BST and Heap insert/delete controls',
      },
      {
        id: 'select-bst',
        selector: '[data-demo-id="mutate-target-bst"]',
        action: 'click',
        pace: 'fast',
        delayAfterMs: 420,
        doingZh: '鎖定操作對象為「BST 二元搜尋樹」',
        doingEn: 'Selecting "BST" as the target structure',
        purposeZh: '依左小右大的 BST 規則自動配置新節點位置',
        purposeEn: 'Places new nodes dynamically using left < root < right rules',
      },
      {
        id: 'type-first',
        selector: '[data-demo-id="mutate-value-input"]',
        action: 'type',
        value: '42',
        delayAfterMs: 850,
        doingZh: '輸入第一筆新節點數值「42」',
        doingEn: 'Typing first new node value "42"',
        purposeZh: '準備將數值 42 交由 BST 插入演算法尋找落點',
        purposeEn: 'Prepares value 42 for BST insertion pathfinding',
      },
      {
        id: 'insert-first',
        selector: '[data-demo-id="mutate-insert-btn"]',
        action: 'click',
        delayAfterMs: 2600,
        doingZh: '點擊「+ 插入節點」掛載 42',
        doingEn: 'Clicking "+ Insert" to mount node 42',
        purposeZh: '觀察新節點沿比較路徑自動掛載至正確子樹位置',
        purposeEn: 'Shows how BST compares values and mounts the node automatically',
      },
      {
        id: 'type-second',
        selector: '[data-demo-id="mutate-value-input"]',
        action: 'type',
        value: '18',
        delayAfterMs: 850,
        doingZh: '再輸入第二筆節點數值「18」',
        doingEn: 'Typing second node value "18"',
        purposeZh: '連續插入第二顆節點以展示樹結構動態生長',
        purposeEn: 'Inserts a second node to demonstrate dynamic tree growth',
      },
      {
        id: 'insert-second',
        selector: '[data-demo-id="mutate-insert-btn"]',
        action: 'click',
        delayAfterMs: 2600,
        doingZh: '點擊「+ 插入節點」掛載 18',
        doingEn: 'Clicking "+ Insert" to mount node 18',
        purposeZh: '較小數值會往左子樹延伸，維持整體有序性',
        purposeEn: 'Smaller values branch leftward while preserving BST order',
      },
      {
        id: 'open-search-tab',
        selector: '[data-demo-id="tree-tab-animate"]',
        action: 'click',
        pace: 'fast',
        ensureOpenPanelSelector: '[data-demo-id="traversal-search-input"]',
        delayAfterMs: 420,
        doingZh: '切換至「2. 走訪與搜尋」面板',
        doingEn: 'Switching to "2. Traversal & Search" panel',
        purposeZh: '準備演示 BST 比較搜尋如何高速定位剛插入的節點',
        purposeEn: 'Prepares to demonstrate BST search locating the inserted node',
      },
      {
        id: 'type-bst-search',
        selector: '[data-demo-id="traversal-search-input"]',
        action: 'type',
        value: '42',
        delayAfterMs: 800,
        doingZh: '在搜尋框輸入剛新增的目標值「42」',
        doingEn: 'Typing target value "42" into the search box',
        purposeZh: '透過 BST 左小右大規則逐層剪枝，以 O(log n) 效率搜尋',
        purposeEn: 'Uses BST left < root < right pruning for O(log n) lookup',
      },
      {
        id: 'submit-bst-search',
        selector: '[data-demo-id="traversal-search-submit"]',
        action: 'click',
        delayAfterMs: 2400,
        doingZh: '點擊「搜尋」觀察 BST 比較路徑與命中高亮',
        doingEn: 'Clicking "Search" to watch BST comparison path and hit highlight',
        purposeZh: '清楚呈現每一步大小比較方向，最終精準命中節點 42',
        purposeEn: 'Highlights each comparison step until node 42 is matched',
      },
      {
        id: 'long-press-root',
        selector: '[data-demo-id="tree-canvas-root-node"]',
        action: 'long-press',
        holdMs: 2150,
        delayAfterMs: 700,
        doingZh: '長按畫布目標節點 2 秒開啟就地改值',
        doingEn: 'Holding canvas node for 2s to open inline editor',
        purposeZh: '免切分頁即可原地修改節點資料，即時檢驗樹結構狀態',
        purposeEn: 'Edits node data in-place with live structural validation',
      },
      {
        id: 'type-edit-value',
        selector: '[data-demo-id="tree-inline-edit-input"]',
        action: 'type',
        value: '55',
        delayAfterMs: 800,
        doingZh: '將節點資料修改為「55」',
        doingEn: 'Updating node value to "55"',
        purposeZh: '輸入新數值並準備套用至目前樹結構',
        purposeEn: 'Enters the new value to apply directly to the tree',
      },
      {
        id: 'submit-edit-value',
        selector: '[data-demo-id="tree-inline-edit-submit"]',
        action: 'click',
        delayAfterMs: 1800,
        doingZh: '確認儲存新值「55」並即時重繪樹狀圖',
        doingEn: 'Confirming "55" and re-rendering the tree live',
        purposeZh: '原地改值立即反映於畫布與所有同步視圖',
        purposeEn: 'In-place edits immediately update the canvas and synced views',
      },
    ],
  },
  {
    id: 'heap-max-min',
    labelZh: '劇本 2｜最大堆積與最小堆積',
    labelEn: 'Demo 2 · Max-Heap & Min-Heap',
    badgeZh: '~17 秒',
    badgeEn: '~17s',
    toolId: 'tree-visualizer',
    ensureStandardTreeView: true,
    silentSeedTree: '30, 15, 45, 10, 20, 40, 50',
    steps: [
      {
        id: 'open-mutate-heap',
        selector: '[data-demo-id="tree-tab-mutate"]',
        action: 'click',
        pace: 'fast',
        ensureOpenPanelSelector: '[data-demo-id="mutate-value-input"]',
        delayAfterMs: 420,
        doingZh: '開啟「3. BST / 堆積」操作面板',
        doingEn: 'Opening the "3. BST / Heap" panel',
        purposeZh: '進入最大堆積與最小堆積互動模擬區',
        purposeEn: 'Enters the interactive Max-Heap and Min-Heap workspace',
      },
      {
        id: 'select-max-heap',
        selector: '[data-demo-id="mutate-target-max-heap"]',
        action: 'click',
        pace: 'fast',
        delayAfterMs: 420,
        doingZh: '切換至「最大堆積（Max-Heap）」模式',
        doingEn: 'Switching to "Max-Heap" mode',
        purposeZh: 'Max-Heap 確保最大值永遠位於根節點，適合優先權排程',
        purposeEn: 'Max-Heap keeps the largest value at the root for priority queues',
      },
      {
        id: 'convert-max-heap',
        selector: '[data-demo-id="mutate-convert-heap-btn"]',
        action: 'click',
        delayAfterMs: 2400,
        doingZh: '執行「整樹轉最大堆積」建堆動畫',
        doingEn: 'Running "Animate Build Max-Heap"',
        purposeZh: '透過下沉調整將整棵樹重整為合法最大堆積',
        purposeEn: 'Reorganizes the whole tree into a valid Max-Heap via sift-down',
      },
      {
        id: 'type-high-weight',
        selector: '[data-demo-id="mutate-value-input"]',
        action: 'type',
        value: '99',
        delayAfterMs: 850,
        doingZh: '輸入高權重數值「99」準備上浮',
        doingEn: 'Typing high-priority value "99" to sift up',
        purposeZh: '測試比目前根節點更大的數值插入時的 Heapify Up 行為',
        purposeEn: 'Tests Heapify-Up when inserting a value larger than the root',
      },
      {
        id: 'push-max-heap',
        selector: '[data-demo-id="mutate-insert-btn"]',
        action: 'click',
        delayAfterMs: 2400,
        doingZh: '點擊「+ 插入上浮 (Push)」將 99 推上頂端',
        doingEn: 'Clicking "+ Push (Sift Up)" to bubble 99 to the root',
        purposeZh: '新節點逐層與父節點交換，最終成為最大堆積根節點',
        purposeEn: 'Swaps upward with parents until 99 sits at the Max-Heap root',
      },
      {
        id: 'select-min-heap',
        selector: '[data-demo-id="mutate-target-min-heap"]',
        action: 'click',
        pace: 'fast',
        delayAfterMs: 420,
        doingZh: '切換至「最小堆積（Min-Heap）」模式',
        doingEn: 'Switching to "Min-Heap" mode',
        purposeZh: 'Min-Heap 讓最小值位於根節點，適合最短路徑與最小成本挑選',
        purposeEn: 'Min-Heap keeps the smallest value at the root for Dijkstra/MST',
      },
      {
        id: 'convert-min-heap',
        selector: '[data-demo-id="mutate-convert-heap-btn"]',
        action: 'click',
        delayAfterMs: 2600,
        doingZh: '執行「整樹轉最小堆積」觀察最小值浮頂',
        doingEn: 'Running "Animate Build Min-Heap" to float the minimum to root',
        purposeZh: '對照 Max / Min Heap 兩種極值置頂的結構差異',
        purposeEn: 'Contrasts how Min-Heap floats the smallest element to the top',
      },
    ],
  },
  {
    id: 'traversal-nlr',
    labelZh: '劇本 3｜走訪與 NLR 分類著色',
    labelEn: 'Demo 3 · Traversal & NLR Colors',
    badgeZh: '~15 秒',
    badgeEn: '~15s',
    toolId: 'tree-visualizer',
    ensureStandardTreeView: true,
    silentSeedTree: '10, 5, 15, 3, 7, 12, 20',
    steps: [
      {
        id: 'open-animate-tab',
        selector: '[data-demo-id="tree-tab-animate"]',
        action: 'click',
        pace: 'fast',
        ensureOpenPanelSelector: '[data-demo-id="traversal-nlr-toggle"]',
        delayAfterMs: 420,
        doingZh: '切換至「2. 走訪與搜尋」控制面板',
        doingEn: 'Switching to the "2. Traversal & Search" panel',
        purposeZh: '集中操作前序／中序／後序走訪與 NLR 分類著色',
        purposeEn: 'Controls Pre/In/Post-order traversals and NLR color coding',
      },
      {
        id: 'click-preorder',
        selector: '[data-demo-id="traversal-order-preorder"]',
        action: 'click',
        delayAfterMs: 1200,
        doingZh: '先選取「前序 (NLR)」介紹一般樹走訪概念',
        doingEn: 'Selecting "Pre (NLR)" to explain standard tree traversal',
        purposeZh: '依「根 → 左子樹 → 右子樹」順序建立走訪序列，對照樹狀結構順序',
        purposeEn: 'Follows Root → Left → Right order to generate the traversal sequence',
      },
      {
        id: 'enable-nlr-color',
        selector: '[data-demo-id="traversal-nlr-toggle"]',
        action: 'ensure-checked',
        pace: 'fast',
        delayAfterMs: 450,
        doingZh: '開啟「NLR 分類著色」按鍵',
        doingEn: 'Enabling the "NLR Color" toggle button',
        purposeZh: '以琥珀（根 N）、天藍（左子樹 L）、紫羅蘭（右子樹 R）區分結構分工',
        purposeEn: 'Color-codes Root (N), Left subtree (L), and Right subtree (R)',
      },
      {
        id: 'enable-dynamic-focus',
        selector: '[data-demo-id="traversal-dynamic-focus-toggle"]',
        action: 'ensure-checked',
        pace: 'fast',
        optional: true,
        delayAfterMs: 450,
        doingZh: '開啟「動態聚焦子樹」按鍵',
        doingEn: 'Enabling the "Auto Subtree" dynamic focus button',
        purposeZh: '播放走訪動畫時自動跟隨當前子樹即時切換 N / L / R 焦點',
        purposeEn: 'Automatically shifts N/L/R focus to the active subtree during playback',
      },
      {
        id: 'play-traversal',
        selector: 'button[title*="Space"]',
        action: 'click',
        optional: true,
        delayAfterMs: 2200,
        doingZh: '點擊「播放鍵」實機演示 NLR 分類走訪動畫對比',
        doingEn: 'Clicking "Play" to animate NLR subtree traversal live',
        purposeZh: '即時觀察光脈衝沿著根、左、右子樹推進與動態聚焦效果',
        purposeEn: 'Watches the live pulse step through Root, Left, and Right subtrees',
      },
      {
        id: 'collapse-for-floating-pill',
        selector: '[data-demo-id="tree-tab-animate"]',
        action: 'click',
        pace: 'fast',
        delayAfterMs: 450,
        doingZh: '收合上方走訪面板以喚出右下角懸浮開關',
        doingEn: 'Collapsing the top panel to reveal the floating playback switch',
        purposeZh: '離開走訪分頁時，畫布右下角會自動浮現懸浮播放／暫停膠囊',
        purposeEn: 'Reveals the bottom-right floating play/pause pill when leaving the tab',
      },
      {
        id: 'observe-floating-pill',
        selector: '[data-demo-id="floating-play-pill"]',
        action: 'observe',
        optional: true,
        delayAfterMs: 2200,
        doingZh: '認識右下角「懸浮播放／暫停開關」',
        doingEn: 'Highlighting the bottom-right Floating Play/Pause Switch',
        purposeZh: '即使收合或切換上方分頁，仍可隨時一鍵暫停、繼續或切回走訪面板',
        purposeEn: 'Lets you pause, resume, or jump back anytime even with panels collapsed',
      },
    ],
  },
  {
    id: 'build-binary-tree',
    labelZh: '劇本 4｜建立二元樹與動態建樹',
    labelEn: 'Demo 4 · Build Binary Tree',
    badgeZh: '~12 秒',
    badgeEn: '~12s',
    toolId: 'tree-visualizer',
    ensureStandardTreeView: true,
    steps: [
      {
        id: 'build-open-input',
        selector: '[data-demo-id="tree-tab-build"]',
        action: 'click',
        pace: 'fast',
        ensureOpenPanelSelector: '#tree-input-textarea',
        delayAfterMs: 420,
        doingZh: '展開「1. 建立樹」輸入面板',
        doingEn: 'Opening the "1. Build Tree" input panel',
        purposeZh: '透過層序陣列快速建立任意形狀的二元樹',
        purposeEn: 'Builds any binary tree quickly from level-order array input',
      },
      {
        id: 'build-type-seq',
        selector: '#tree-input-textarea',
        action: 'type',
        value: '10, 5, 15, 3, 7, 12, 20',
        delayAfterMs: 900,
        doingZh: '輸入層序節點「10, 5, 15, 3, 7, 12, 20」',
        doingEn: 'Typing level-order nodes "10, 5, 15, 3, 7, 12, 20"',
        purposeZh: '以逗號分隔層序資料，自動對應父子節點位置',
        purposeEn: 'Comma-separated level-order values map directly to tree slots',
      },
      {
        id: 'build-submit',
        selector: '[data-demo-id="input-build-btn"]',
        action: 'click',
        delayAfterMs: 1800,
        doingZh: '點擊「套用建樹」觸發動態繪製動畫',
        doingEn: 'Clicking "Build Tree" to trigger animated layout',
        purposeZh: '即時將層序資料轉換為互動式二元樹畫布',
        purposeEn: 'Instantly renders the interactive binary tree on canvas',
      },
      {
        id: 'build-observe',
        selector: '[data-tour="workspace-canvas"]',
        action: 'observe',
        delayAfterMs: 2400,
        doingZh: '欣賞建好的二元樹結構與節點層級',
        doingEn: 'Inspecting the newly built binary tree structure',
        purposeZh: '可直接點擊節點 + 號新增子節點或長按改值',
        purposeEn: 'Click node + buttons to add children or long-press to edit',
      },
    ],
  },
  {
    id: 'free-tree-demo',
    labelZh: '劇本 5｜自由一般樹（新樹・拉線畫布・自動整理）',
    labelEn: 'Demo 5 · Free Tree (New Tree · Drag-Link · Auto Layout)',
    badgeZh: '~15 秒',
    badgeEn: '~15s',
    toolId: 'free-tree',
    steps: [
      {
        id: 'free-tree-add-root',
        selector: 'button.btn-craft-magnetic',
        action: 'click',
        delayAfterMs: 1400,
        doingZh: '點擊「+ 新樹」在畫布上建立一棵獨立新樹',
        doingEn: 'Clicking "+ New Tree" to create a new independent tree',
        purposeZh: '同張畫布可同時維護多棵樹（森林），狀態列會即時更新樹數與節點數',
        purposeEn: 'Creates multiple independent trees (forest) and updates live tree count',
      },
      {
        id: 'free-tree-drag-connect',
        selector: '[data-demo-free-node="first"]',
        handleSelector: '[data-demo-id="free-tree-connect-handle"]',
        targetSelector: '[data-demo-free-node="last"]',
        action: 'drag-connect',
        delayAfterMs: 1800,
        doingZh: '從節點拖曳 ↗ 拉線圓點連接至剛建立的新樹節點',
        doingEn: 'Dragging the ↗ handle to connect to the newly created node',
        purposeZh: '拖曳圓點放開至目標節點即可自由建立父子連線（自動防成環）',
        purposeEn: 'Drag and drop onto any target node to link parent-child edges safely',
      },
      {
        id: 'free-tree-auto-layout',
        selector: 'button[data-skip-ui-click="true"]',
        action: 'click',
        delayAfterMs: 1800,
        doingZh: '點擊「自動整理」一鍵整齊排版整片森林',
        doingEn: 'Clicking "Auto Layout" to neatly arrange the entire forest',
        purposeZh: '拖曳凌亂時可隨時一鍵重算整齊樹形層級與間距，不改變父子連線',
        purposeEn: 'Re-aligns scattered nodes into clean hierarchical spacing without losing edges',
      },
      {
        id: 'free-tree-fit-center',
        selector: '[data-demo-id="canvas-fit-view-btn"]',
        action: 'click',
        optional: true,
        delayAfterMs: 1600,
        doingZh: '點擊「置中適應」讓整理好的森林完美居中',
        doingEn: 'Clicking "Fit View" to center the arranged forest',
        purposeZh: '一鍵縮放與置中，完整檢視所有樹與節點狀態',
        purposeEn: 'Auto-fits and centers every tree cleanly inside the viewport',
      },
    ],
  },
  {
    id: 'linked-list-view',
    labelZh: '劇本 6｜鏈結串列與指標視圖切換',
    labelEn: 'Demo 6 · Linked List & Pointers',
    badgeZh: '~14 秒',
    badgeEn: '~14s',
    toolId: 'tree-visualizer',
    steps: [
      {
        id: 'll-expand-drawer',
        selector: '[data-demo-id="structure-drawer-expand"]',
        action: 'click',
        pace: 'fast',
        optional: true,
        delayAfterMs: 400,
        doingZh: '展開右側「結構與視圖切換」側欄',
        doingEn: 'Expanding the right "Structure & Views" drawer',
        purposeZh: '同一棵樹可一鍵切換為指標圖與單向鏈結串列',
        purposeEn: 'Switches the same tree across pointer and linked-list views',
      },
      {
        id: 'll-select-pointers',
        selector: '[data-demo-id="view-linked-pointers"]',
        action: 'click',
        delayAfterMs: 2600,
        doingZh: '切換至「二元樹指標圖」檢視 [L | val | R]',
        doingEn: 'Switching to "Binary Tree Pointers" [L | val | R]',
        purposeZh: '直觀對照每個節點的左指標、資料欄與右指標箭頭',
        purposeEn: 'Visualizes left/right pointer fields and real arrows per node',
      },
      {
        id: 'll-select-singly',
        selector: '[data-demo-id="view-singly-list"]',
        action: 'click',
        delayAfterMs: 2800,
        doingZh: '切換至「單向鏈結串列圖」HEAD → [val|next]',
        doingEn: 'Switching to "Singly Linked List" HEAD → [val|next]',
        purposeZh: '將樹結構攤平為線性鏈結串列，觀察記憶體串接順序',
        purposeEn: 'Flattens the tree into a linear singly linked list with HEAD/NULL',
      },
      {
        id: 'll-back-tree',
        selector: '[data-demo-id="view-standard-tree"]',
        action: 'click',
        delayAfterMs: 1400,
        doingZh: '切回「標準樹狀圖」恢復原始畫布',
        doingEn: 'Returning to "Standard Tree" view',
        purposeZh: '多視圖共享同一份資料來源，切換零資料遺失',
        purposeEn: 'All views share one SSOT with zero state loss on switch',
      },
    ],
  },
  {
    id: 'lcrs-convert',
    labelZh: '劇本 7｜一般樹轉二元樹 (LCRS 4 步驟)',
    labelEn: 'Demo 7 · General Tree → Binary (LCRS)',
    badgeZh: '~16 秒',
    badgeEn: '~16s',
    toolId: 'tree-visualizer',
    steps: [
      {
        id: 'lcrs-expand-drawer',
        selector: '[data-demo-id="structure-drawer-expand"]',
        action: 'click',
        pace: 'fast',
        optional: true,
        delayAfterMs: 400,
        doingZh: '展開右側「結構與視圖切換」側欄',
        doingEn: 'Expanding the right "Structure & Views" drawer',
        purposeZh: '開啟左子右兄弟（LCRS）一般樹轉二元樹轉換視圖',
        purposeEn: 'Opens the Left-Child Right-Sibling (LCRS) conversion view',
      },
      {
        id: 'lcrs-select-view',
        selector: '[data-demo-id="view-lcrs"]',
        action: 'click',
        delayAfterMs: 2000,
        doingZh: '切換至「一般樹轉二元樹」LCRS 視圖',
        doingEn: 'Switching to "General Tree → Binary (LCRS)" view',
        purposeZh: '展示一般樹透過「左子右兄」規則轉為二元樹的 4 個階段',
        purposeEn: 'Demonstrates 4-step Left-Child Right-Sibling conversion',
      },
      {
        id: 'lcrs-step-1',
        selector: '[data-demo-id="lcrs-step-next-btn"]',
        action: 'click',
        optional: true,
        delayAfterMs: 1800,
        doingZh: '推進 LCRS 轉換步驟（相鄰兄弟連線）',
        doingEn: 'Advancing LCRS conversion stage (connect siblings)',
        purposeZh: '將同一父節點下的兄弟節點以水平邊串聯起來',
        purposeEn: 'Links adjacent sibling nodes under the same parent',
      },
      {
        id: 'lcrs-step-2',
        selector: '[data-demo-id="lcrs-step-next-btn"]',
        action: 'click',
        optional: true,
        delayAfterMs: 1800,
        doingZh: '推進 LCRS 轉換步驟（保留長子連線）',
        doingEn: 'Advancing LCRS conversion stage (keep first-child edge)',
        purposeZh: '移除非長子連線並旋轉 45° 形成標準二元樹',
        purposeEn: 'Prunes non-first-child edges and rotates into a binary tree',
      },
      {
        id: 'lcrs-step-3',
        selector: '[data-demo-id="lcrs-step-next-btn"]',
        action: 'click',
        optional: true,
        delayAfterMs: 2200,
        doingZh: '完成最終二元樹轉換結果',
        doingEn: 'Completing the final binary tree layout',
        purposeZh: '清楚呈現左指標指向長子、右指標指向右兄弟的對應關係',
        purposeEn: 'Shows left = first child and right = next sibling clearly',
      },
    ],
  },
  {
    id: 'copy-paste-sync',
    labelZh: '劇本 8｜複製貼上與全站多視窗連動',
    labelEn: 'Demo 8 · Copy/Paste & Multi-View Sync',
    badgeZh: '~12 秒',
    badgeEn: '~12s',
    toolId: 'free-tree',
    steps: [
      {
        id: 'cp-click-copy',
        selector: 'button[title*="Cmd/Ctrl+C"]',
        action: 'click',
        delayAfterMs: 1400,
        doingZh: '點擊「複製（Cmd/Ctrl+C）」擷取目前節點／整片森林',
        doingEn: 'Clicking "Copy (Cmd/Ctrl+C)" to copy selected nodes or forest',
        purposeZh: '寫入跨視窗共用剪貼簿，支援在同畫布或 2/3/4 分割視窗直接貼上',
        purposeEn: 'Copies to shared cross-pane clipboard for 1–4 split-view workflows',
      },
      {
        id: 'cp-click-paste',
        selector: 'button[title*="Cmd/Ctrl+V"]',
        action: 'click',
        delayAfterMs: 1600,
        doingZh: '點擊「貼上（Cmd/Ctrl+V）」立即複製出連動副本',
        doingEn: 'Clicking "Paste (Cmd/Ctrl+V)" to duplicate nodes live',
        purposeZh: '自動偏移座標貼上完整子樹結構，並同步更新森林樹數與節點統計',
        purposeEn: 'Pastes cloned subtrees with offset and updates forest stats live',
      },
      {
        id: 'cp-auto-layout',
        selector: 'button[data-skip-ui-click="true"]',
        action: 'click',
        optional: true,
        delayAfterMs: 1400,
        doingZh: '點擊「自動整理」讓原樹與貼上副本整齊並列',
        doingEn: 'Clicking "Auto Layout" to align original and pasted trees',
        purposeZh: '快速整理多棵複製出來的子樹，搭配 2/3/4 視窗分割即可跨畫布連動',
        purposeEn: 'Neatly arranges duplicated subtrees for 1–4 split-pane comparison',
      },
      {
        id: 'cp-fit-center',
        selector: '[data-demo-id="canvas-fit-view-btn"]',
        action: 'click',
        optional: true,
        delayAfterMs: 1600,
        doingZh: '點擊「置中適應」完整檢視複製貼上成果',
        doingEn: 'Clicking "Fit View" to inspect the duplicated result',
        purposeZh: '確保所有貼上的子樹都在畫面正中央清晰可見',
        purposeEn: 'Centers all original and pasted trees cleanly in the viewport',
      },
    ],
  },
];

export const LIVE_DEMO_SCENARIOS: readonly LiveDemoScenario[] = [
  ...CORE_LIVE_DEMO_SCENARIOS,
  ...EXTRA_LIVE_DEMO_SCENARIOS,
];

export function getLiveDemoScenario(id: LiveDemoScenarioId): LiveDemoScenario | undefined {
  return LIVE_DEMO_SCENARIOS.find((s) => s.id === id);
}

export function isLitePerfMode(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.perfMode === 'lite';
}

/**
 * 透過原生 prototype value setter 驅動 React 受控 <input>/<textarea>/<select>，
 * 確保觸發真實的 onChange 狀態更新。
 */
export function setReactControlledInputValue(
  input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
): void {
  const proto =
    typeof HTMLSelectElement !== 'undefined' && input instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : typeof HTMLTextAreaElement !== 'undefined' && input instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : typeof HTMLInputElement !== 'undefined'
          ? HTMLInputElement.prototype
          : undefined;
  const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : undefined;
  if (descriptor?.set) {
    descriptor.set.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
