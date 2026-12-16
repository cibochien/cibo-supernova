export type LiveDemoScenarioId = 'tree-add-edit' | 'heap-max-min' | 'traversal-nlr';
export type LiveDemoSpeed = 0.5 | 1 | 1.5 | 2;

export const LIVE_DEMO_SPEEDS: readonly LiveDemoSpeed[] = [0.5, 1, 1.5, 2];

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

export type LiveDemoActionKind = 'click' | 'type' | 'long-press' | 'ensure-checked' | 'observe';

export interface LiveDemoStep {
  readonly id: string;
  readonly selector: string;
  readonly action: LiveDemoActionKind;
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
  readonly steps: readonly LiveDemoStep[];
}

export const LIVE_DEMO_SCENARIOS: readonly LiveDemoScenario[] = [
  {
    id: 'tree-add-edit',
    labelZh: '劇本 1｜樹狀圖新增與改值',
    labelEn: 'Demo 1 · Tree Insert & Edit',
    badgeZh: '~18 秒',
    badgeEn: '~18s',
    toolId: 'tree-visualizer',
    steps: [
      {
        id: 'open-mutate-tab',
        selector: '[data-demo-id="tree-tab-mutate"]',
        action: 'click',
        delayAfterMs: 900,
        doingZh: '切換至「3. BST / 堆積」動態增刪面板',
        doingEn: 'Switching to the "3. BST / Heap" mutation panel',
        purposeZh: '開啟二元搜尋樹與堆積的互動插入／刪除入口',
        purposeEn: 'Opens interactive BST and Heap insert/delete controls',
      },
      {
        id: 'select-bst',
        selector: '[data-demo-id="mutate-target-bst"]',
        action: 'click',
        delayAfterMs: 700,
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
        delayAfterMs: 1900,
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
        delayAfterMs: 1900,
        doingZh: '點擊「+ 插入節點」掛載 18',
        doingEn: 'Clicking "+ Insert" to mount node 18',
        purposeZh: '較小數值會往左子樹延伸，維持整體有序性',
        purposeEn: 'Smaller values branch leftward while preserving BST order',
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
    steps: [
      {
        id: 'open-mutate-heap',
        selector: '[data-demo-id="tree-tab-mutate"]',
        action: 'click',
        delayAfterMs: 850,
        doingZh: '開啟「3. BST / 堆積」操作面板',
        doingEn: 'Opening the "3. BST / Heap" panel',
        purposeZh: '進入最大堆積與最小堆積互動模擬區',
        purposeEn: 'Enters the interactive Max-Heap and Min-Heap workspace',
      },
      {
        id: 'select-max-heap',
        selector: '[data-demo-id="mutate-target-max-heap"]',
        action: 'click',
        delayAfterMs: 850,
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
        delayAfterMs: 900,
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
    steps: [
      {
        id: 'open-animate-tab',
        selector: '[data-demo-id="tree-tab-animate"]',
        action: 'click',
        delayAfterMs: 900,
        doingZh: '切換至「2. 動畫走訪」控制面板',
        doingEn: 'Switching to the "2. Animate Traversal" panel',
        purposeZh: '集中操作前序／中序／後序走訪與 NLR 分類著色',
        purposeEn: 'Controls Pre/In/Post-order traversals and NLR color coding',
      },
      {
        id: 'enable-nlr-color',
        selector: '[data-demo-id="traversal-nlr-toggle"]',
        action: 'ensure-checked',
        delayAfterMs: 1100,
        doingZh: '開啟「NLR 分類著色」開關',
        doingEn: 'Enabling the "NLR Color" toggle',
        purposeZh: '以琥珀（根 N）、天藍（左子樹 L）、紫羅蘭（右子樹 R）區分結構分工',
        purposeEn: 'Color-codes Root (N), Left subtree (L), and Right subtree (R)',
      },
      {
        id: 'click-preorder',
        selector: '[data-demo-id="traversal-order-preorder"]',
        action: 'click',
        delayAfterMs: 1400,
        doingZh: '點擊「前序 (NLR)」走訪按鍵',
        doingEn: 'Clicking "Pre (NLR)" traversal button',
        purposeZh: '依「根 → 左子樹 → 右子樹」順序啟動走訪序列與畫布連動',
        purposeEn: 'Starts Root → Left → Right traversal synced with the canvas',
      },
      {
        id: 'observe-canvas',
        selector: '[data-tour="workspace-canvas"]',
        action: 'observe',
        delayAfterMs: 4200,
        doingZh: '跟隨畫布走訪光脈衝與 NLR 著色標記',
        doingEn: 'Following the traversal pulse and NLR subtree highlights',
        purposeZh: '一眼對照走訪順序與根、左、右子樹的視覺分工',
        purposeEn: 'Lets you visually connect traversal order with N/L/R subtrees',
      },
    ],
  },
];

export function getLiveDemoScenario(id: LiveDemoScenarioId): LiveDemoScenario | undefined {
  return LIVE_DEMO_SCENARIOS.find((s) => s.id === id);
}

export function isLitePerfMode(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.perfMode === 'lite';
}

/**
 * 透過原生 HTMLInputElement.prototype.value setter 驅動 React 受控 <input>，
 * 確保觸發真實的 onChange 狀態更新。
 */
export function setReactControlledInputValue(input: HTMLInputElement, value: string): void {
  const descriptor =
    typeof HTMLInputElement !== 'undefined'
      ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
      : undefined;
  if (descriptor?.set) {
    descriptor.set.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
