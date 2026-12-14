export type ToolGuideSubTab = 'tree' | 'graph' | 'free-tree' | 'workspace';

const GUIDE_SUB_TABS: ReadonlyArray<{
  readonly id: ToolGuideSubTab;
  readonly zh: string;
  readonly en: string;
}> = [
  { id: 'tree', zh: '樹狀圖與鏈結', en: 'Trees & Lists' },
  { id: 'graph', zh: '圖論演算法', en: 'Graph Algos' },
  { id: 'free-tree', zh: '自由一般樹', en: 'Free Tree' },
  { id: 'workspace', zh: '多視窗與快捷鍵', en: 'Multi-View & Keys' },
];

interface ToolGuidesSubPanelProps {
  readonly isEn: boolean;
  readonly subTab: ToolGuideSubTab;
  readonly onChangeSubTab: (next: ToolGuideSubTab) => void;
}

export function ToolGuidesSubPanel({
  isEn,
  subTab,
  onChangeSubTab,
}: ToolGuidesSubPanelProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {GUIDE_SUB_TABS.map((sub) => (
          <button
            key={sub.id}
            type="button"
            onClick={() => onChangeSubTab(sub.id)}
            className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
              subTab === sub.id
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {isEn ? sub.en : sub.zh}
          </button>
        ))}
      </div>

      {subTab === 'tree' ? (
        <ul className="list-disc space-y-2 pl-4">
          <li>
            <strong>{isEn ? '4 Views in One:' : '四種視圖隨時切換：'}</strong>{' '}
            {isEn
              ? 'Binary Tree, Binary Tree Pointers (L/Val/R), Singly Linked List (flattened), and LCRS General Tree.'
              : '標準二元樹、二元樹指標結構、單向鏈結串列（展平）、LCRS 一般樹轉換。'}
          </li>
          <li>
            <strong>{isEn ? 'Smart Constraints:' : '結構規則自動防呆：'}</strong>{' '}
            {isEn
              ? 'In BST / Max-Heap / Min-Heap mutation mode, direct edits automatically validate ordering and complete-tree shape.'
              : '在 BST / Max-Heap / Min-Heap 模式下直接改值，系統會自動檢查大小順序與完全二元樹形狀。'}
          </li>
          <li>
            <strong>{isEn ? 'Hover Path & Export:' : '路徑高亮與匯出：'}</strong>{' '}
            {isEn
              ? 'Hovering highlights the Root → Node path in amber gold. Export crisp SVG / PNG anytime.'
              : '滑鼠懸停節點會以琥珀金高亮「根 → 節點」路徑；右下角可一鍵匯出高解析 SVG / PNG。'}
          </li>
        </ul>
      ) : null}

      {subTab === 'graph' ? (
        <ul className="list-disc space-y-2 pl-4">
          <li>
            <strong>{isEn ? '5 Classic Algorithms:' : '五大經典演算法：'}</strong>{' '}
            {isEn
              ? 'BFS, DFS, Dijkstra (shortest path), Prim & Kruskal (MST) with step-by-step Queue / Stack / Priority Queue drawer.'
              : '支援 BFS、DFS、Dijkstra 最短路徑、Prim 與 Kruskal 最小生成樹，右側抽屜同步顯示佇列／堆疊／距離表。'}
          </li>
          <li>
            <strong>{isEn ? 'Zero-Lag Node Dragging:' : '拖曳零延遲：'}</strong>{' '}
            {isEn
              ? 'Drag any node freely to rearrange the layout without recalculating algorithm steps.'
              : '可自由拖曳節點位置調整版面，演算法步驟與播放進度完全不中斷。'}
          </li>
          <li>
            <strong>{isEn ? 'Quick Edit Mode:' : '快速編輯模式：'}</strong>{' '}
            {isEn
              ? 'Switch to "Edit" tab to add nodes, connect weighted/directed edges, or hover nodes for + / ×.'
              : '切到「編輯」頁籤可新增節點、設定有向／無向與權重邊，或直接懸停節點按 + / ×。'}
          </li>
        </ul>
      ) : null}

      {subTab === 'free-tree' ? (
        <ul className="list-disc space-y-2 pl-4">
          <li>
            <strong>{isEn ? 'Multi-Branch & Forest:' : '不限分枝與多棵樹（森林）：'}</strong>{' '}
            {isEn
              ? 'Double-click any blank area or click "+ New Tree" to create independent trees on the same canvas.'
              : '雙擊空白處或點擊「＋ 新樹」即可在同一畫布建立多棵獨立一般樹。'}
          </li>
          <li>
            <strong>{isEn ? 'Select vs Pan:' : '左鍵框選・右鍵拉圖：'}</strong>{' '}
            {isEn
              ? 'Left-drag to marquee-select multiple nodes; right-drag or middle-drag pans the canvas anytime.'
              : '左鍵長按滑動框選多節點（整批拖移、複製貼上、Delete 整批刪除）；右鍵或中鍵隨時拖曳平移畫布。'}
          </li>
          <li>
            <strong>{isEn ? 'Drag to Connect:' : '拉線接節點（自動防成環）：'}</strong>{' '}
            {isEn
              ? 'Hover a node and drag the bottom-left 🔗 handle onto another node to reparent it safely.'
              : '懸停節點後，拖曳左下角 🔗 圓點拉線到另一節點即可連線，系統會自動防止成環。'}
          </li>
        </ul>
      ) : null}

      {subTab === 'workspace' ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
              <kbd className="font-mono font-bold text-indigo-600 dark:text-indigo-300">Space</kbd>
              <span className="ml-2">{isEn ? 'Play / Pause' : '播放 / 暫停動畫'}</span>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
              <kbd className="font-mono font-bold text-indigo-600 dark:text-indigo-300">← / →</kbd>
              <span className="ml-2">{isEn ? 'Prev / Next step' : '上一步 / 下一步'}</span>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
              <kbd className="font-mono font-bold text-indigo-600 dark:text-indigo-300">Cmd/Ctrl + C / V</kbd>
              <span className="ml-2">{isEn ? 'Cross-pane copy/paste' : '跨視窗複製 / 貼上'}</span>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
              <kbd className="font-mono font-bold text-indigo-600 dark:text-indigo-300">R / Esc</kbd>
              <span className="ml-2">{isEn ? 'Reset / Clear selection' : '重設動畫 / 取消選取'}</span>
            </div>
          </div>
          <p className="text-slate-500 dark:text-slate-400">
            {isEn
              ? 'In 3/4-View mode, the active green-dot pane projects its toolbar to the shared top bar.'
              : '3 / 4 圖模式下，目前亮綠燈的焦點視窗會自動將控制列投射到上方單一共用 Bar，其餘格子維持純畫布。'}
          </p>
        </div>
      ) : null}
    </div>
  );
}
