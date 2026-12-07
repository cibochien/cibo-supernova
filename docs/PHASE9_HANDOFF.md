# Phase 9 規劃討論暨新聊天室交接摘要

> 直接將本頁「交接摘要」貼到新聊天室，即可無縫接續開發 **Phase 9**。

---

## 一、新聊天室交接摘要（可直接複製貼上）

```markdown
請先閱讀專案根目錄的 `GEMINI.md`、`CHANGELOG.md` 與 `docs/PHASE9_HANDOFF.md`，我們接著繼續開發 **Cibo Supernova**（積木式演算法與視覺化網頁工具箱）：

### 目前已完成進度（已推送至 `origin/main`，tag `v0.3.2`，commit `bc790cd`）
- **雙核心工具皆已完成版面與互動 100% 統一**：
  - 一號工具 `tree-visualizer`（樹狀圖、走訪搜尋、BST/Heap 增刪、LCRS 轉換、鏈結串列指標圖、樹型診斷）。
  - 二號工具 `graph-visualizer`（BFS / DFS / Dijkstra / Prim / Kruskal MST、O(V) IndexedMinHeap、拓撲與座標分離零重算、Pan/Zoom/置中適應、右側可收合資料結構抽屜）。
- **共用外殼 `src/shell/`**：`PlaybackBar`、`CanvasZoomBar`、`CanvasExportPill`、`PlayStateOverlay`、`exportSimpleSvg`、`useStepPlayback`、`usePlaybackShortcuts`、`sound`、`result`、`downloads`（5 平台卡片含 Android `.apk` 與 Linux `.AppImage`）。
- **文件集中於 `docs/`**：`ENGINEERING_PLAYBOOK.md`（通用工程手冊）、`RELEASE_HISTORY.md`（v0.1.0～v0.3.2 完整日誌）、`PHASE9_HANDOFF.md`。

### 目前驗證狀態
- `npm run verify`：**22 個測試檔、90 項前端測試全綠（0 型別錯誤、0 ESLint 錯誤）**。
- `verify:rust`：**3 項 Rust 測試全綠（0 Clippy 警告）**。

### 下一階段待辦（Phase 9，請先規劃再動手）
- 與使用者確認優先推進 **Phase 9A（圖論多來源匯入匯出 ＋ 線性自動排版 ＋ >150 節點大圖防呆）** 或 **Phase 9B（Bellman-Ford 負權重最短路徑與負環偵測 ＋ DAG 拓撲排序 Kahn's Queue）**。
```

---

## 二、Phase 9 兩個高價值方向比較（供新聊天室開局拍板）

### 方向 9A：圖論模擬器資料輸入與自動排版（建議先做 9A-1 → 9A-2）
- **Phase 9A-1：多來源圖形文字／檔案匯入與匯出**
  - 支援手動文字區與 `.txt / .csv / .json` 檔案匯入／匯出（相容邊列表 `A B 4`、`A,B,4`、孤立節點單行 `Z` 與標準 JSON），並加入 `> 150` 節點大圖防呆提示。
  - **複雜度**：解析與序列化皆為單趟 $O(V + E)$。
- **Phase 9A-2：線性時間自動排版引擎**
  - 提供一鍵「圓形環狀排版（Circular，$O(V)$）」與「BFS 層次排版（Layered，$O(V + E)$）」，支援多連通分量分區排列不重疊（嚴禁 $O(V^2)$ 力導向卡死大圖）。

### 方向 9B：圖論核心演算法第二波（教學深度擴充）
- **Bellman-Ford 最短路徑 ＋ 負環偵測**：
  - 直接搭配現有的「含負權重邊測試圖」，視覺化呈現 $V - 1$ 輪邊鬆弛與第 $V$ 輪負權重環路偵測，與 Dijkstra 形成經典教學對照（時間 $O(VE)$、空間 $O(V)$）。
- **DAG 拓撲排序（Kahn's Algorithm）**：
  - 搭配有向圖即時顯示各節點 **入度表 `inDegree[]`** 與 **Queue**，若圖中存在環路則自動標記並提示非 DAG（時間 $O(V + E)$、空間 $O(V + E)$）。
