import { useEffect, useState } from 'react';
import { usePreferences } from './preferences';

type ManualTab = 'quickstart' | 'tree' | 'graph' | 'free-tree' | 'workspace';

interface HelpManualModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

const TABS: ReadonlyArray<{ readonly id: ManualTab; readonly zh: string; readonly en: string }> = [
  { id: 'quickstart', zh: '⚡ 30 秒上手', en: '⚡ Quick Start' },
  { id: 'tree', zh: '🌳 樹狀圖與鏈結', en: '🌳 Trees & Lists' },
  { id: 'graph', zh: '🕸️ 圖論演算法', en: '🕸️ Graph Algos' },
  { id: 'free-tree', zh: '🌿 自由一般樹', en: '🌿 Free Tree' },
  { id: 'workspace', zh: '🪟 多視窗與快捷鍵', en: '🪟 Multi-View & Keys' },
];

export function HelpManualModal({ open, onClose }: HelpManualModalProps) {
  const { locale, beginnerHints, toggleBeginnerHints, showCanvasLegend, toggleCanvasLegend } =
    usePreferences();
  const isEn = locale === 'en';
  const [tab, setTab] = useState<ManualTab>('quickstart');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'User Manual' : '操作說明書'}
      onClick={onClose}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        {/* 頂部標題 + 新手懸停提示模式開關 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-700">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              {isEn ? '📖 Cibo Supernova — User Manual' : '📖 Cibo Supernova — 操作說明書'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn
                ? 'Interactive guide for all views, gestures, and shortcuts.'
                : '全功能圖解指南：滑鼠手勢、多視窗與快捷鍵一次掌握。'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleCanvasLegend}
              aria-pressed={showCanvasLegend}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                showCanvasLegend
                  ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <span>{showCanvasLegend ? '●' : '○'}</span>
              <span>
                {isEn
                  ? showCanvasLegend
                    ? 'Canvas Legend: ON'
                    : 'Canvas Legend: OFF'
                  : showCanvasLegend
                    ? '畫布左下資訊：開'
                    : '畫布左下資訊：關'}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleBeginnerHints}
              aria-pressed={beginnerHints}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                beginnerHints
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <span>{beginnerHints ? '💡' : '○'}</span>
              <span>
                {isEn
                  ? `Beginner Hints: ${beginnerHints ? 'ON' : 'OFF'}`
                  : `新手懸停提示：${beginnerHints ? '開' : '關'}`}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close manual' : '關閉說明書'}
              className="rounded-lg px-2 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 新手模式說明橫幅（僅開啟時顯示） */}
        {beginnerHints ? (
          <div className="border-b border-indigo-100 bg-indigo-50/80 px-5 py-2 text-xs text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/50 dark:text-indigo-200">
            {isEn
              ? '✨ Beginner Hints enabled: hover over selected advanced buttons (Multi-View, Clean Preview, Sync Play, Select/Pan, Auto Layout) to see quick tips without interfering with canvas nodes.'
              : '✨ 已開啟新手懸停提示：滑鼠移至「多視窗、純淨預覽、同時播放、框選/平移、自動整理」等進階按鍵時會浮現精簡說明，不干擾畫布節點互動。'}
          </div>
        ) : null}

        {/* 分頁列 */}
        <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 px-5 py-2 dark:border-slate-800 dark:bg-slate-900/80">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {isEn ? item.en : item.zh}
            </button>
          ))}
        </div>

        {/* 內容區 */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {tab === 'quickstart' ? (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    {isEn ? '1. Pick a Tool' : '1. 切換三大工具'}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {isEn
                      ? 'Use the top bar to switch between Tree Visualizer, Graph Algorithms, and Free Tree.'
                      : '從最上方控制列直接切換「樹狀圖」、「圖論演算法」或「自由一般樹」。'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    {isEn ? '2. Direct Node Editing' : '2. 畫布直接編修'}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {isEn
                      ? 'Hover any node for + / × actions. Long-press 2s (or double-click) to edit values.'
                      : '滑鼠移到節點上即可按 + 新增子節點或 × 刪除；長按 2 秒（或雙擊）可直接改值。'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    {isEn ? '3. Multi-View Compare' : '3. 1~4 圖同框對照'}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {isEn
                      ? 'Open 2, 3, or 4 views at the top right, drag dividers, and copy/paste across panes.'
                      : '點右上角佈局圖示可開 2/3/4 視窗，支援拖曳比例、跨視窗複製貼上與同步播放。'}
                  </p>
                </div>
              </div>
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                {isEn
                  ? '💡 Tip: Click the active tab (e.g. "1. Build Tree") again to collapse the top panel and maximize canvas space, or click ✨ for Clean Preview.'
                  : '💡 小技巧：再點一次目前選中的頁籤（例如「1. 建立樹」）即可收合面板放大畫布；點右上角 ✨ 可進入純淨預覽。'}
              </p>
            </div>
          ) : null}

          {tab === 'tree' ? (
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
                  ? 'Hovering highlights the Root → Node path in amber gold. Use the bottom-right pill to export crisp SVG / PNG.'
                  : '滑鼠懸停節點會以琥珀金高亮「根 → 節點」路徑；右下角可一鍵匯出高解析 SVG / PNG。'}
              </li>
            </ul>
          ) : null}

          {tab === 'graph' ? (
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

          {tab === 'free-tree' ? (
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
                  ? 'Left-drag to marquee-select multiple nodes (move, Cmd/Ctrl+C/V copy, Delete batch remove). Right-drag or middle-drag pans the canvas anytime.'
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

          {tab === 'workspace' ? (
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
                  ? 'In 3/4-View mode, the active green-dot pane projects its toolbar to the shared top bar, keeping other panes 100% pure canvas.'
                  : '3 / 4 圖模式下，目前亮綠燈的焦點視窗會自動將控制列投射到上方單一共用 Bar，其餘格子維持 100% 純畫布。'}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
