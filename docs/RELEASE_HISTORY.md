# Cibo Supernova — 全版本開發日誌彙整（v0.1.0 ～ v0.3.2）

> 本文件整合專案自創立以來的每一個正式發佈版本、對應 Git Commit 與關鍵工程里程碑。

---

## `v0.3.2` — 2026-12-05（commit `bc790cd`）
**主題：Phase 8E — 雙工具全面一致化、演算法複雜度壓低、Android APK / Linux CI 與英文清零**
- **測試規模**：前端 **22 個測試檔 / 90 項測試全綠** ＋ Rust **3 項測試全綠**（0 TS / ESLint / Clippy 錯誤）。
- **核心變更**：
  - 演算法與效能：升級為 $O(V)$ 空間 **`IndexedMinHeap`**（支援 $O(\log V)$ `decreaseKey`，移除每步 $O(E \log E)$ 快照重排）、Kruskal 收齊 $V - 1$ 條邊提前終止；解耦圖論拓撲與座標避免拖曳重算；樹狀圖去重解析並改為 $O(1)$ `Map` 查詢。
  - 跨工具共用畫布元件：抽離 `CanvasZoomBar`、`CanvasExportPill`（統一左灰 SVG ｜ 右靛藍 PNG ＋ 自動包圍盒全視圖匯出）與 `PlayStateOverlay`。
  - 圖論模擬器升級：補齊 Pan / Zoom / 置中適應、反向視埠座標換算、左下角浮動圓角圖例與右側貼邊可收合資料結構抽屜（`▶ / ◀`）。
  - 下載中心與 CI：升級為 **5 大平台卡片**（PWA、macOS `.dmg`、Windows `.exe`、Android `.apk`、Linux `.AppImage`），於 `release.yml` 啟用 Linux 打包與獨立離線 Android `.apk` 自動編譯上傳管線；清理 `public/downloads` 3MB 舊檔並更新 PWA 快取。
  - 細節修復：修復 `LinkedListView` / `LcrsView` 滾輪 passive 警告、補齊樹狀圖 `R` 鍵重置、全區英文模式殘留中文清零與窄視窗（`919px`）防重疊微調。

---

## `v0.3.1` — 2026-12-05（commit `6c6d07b`）
**主題：Phase 8D-2 — 共用播放列抽離、匯出顯式色彩與深淺色對比精修**
- **測試規模**：前端 **21 個測試檔 / 87 項測試全綠** ＋ Rust **3 項測試全綠**。
- **核心變更**：
  - 抽離跨工具共用 `src/shell/PlaybackBar.tsx`、`playbackSpeed.ts` 與 `exportSimpleSvg.ts`，統一兩套工具的播放列、音量拉條、速度拉條與 `↑ / ↓` 調速快捷鍵。
  - 圖論模擬器新增「演算法名詞與複雜度白話卡」（`glossary.ts`）、全區按鍵音效與「重設圖形」按鈕。
  - 修正圖論畫布匯出獨立 SVG / PNG 因依賴 Tailwind class 導致全黑的問題，並修正深色模式白話卡 `bg-indigo-50/70` 對比與樹狀圖底部圖例避讓。

---

## `v0.3.0` — 2026-12-05（commit `c58eca8`）
**主題：Phase 8A / 8B / 8C / 8D — 二號工具「圖論模擬器」正式上線**
- **測試規模**：前端 **19 個測試檔 / 82 項測試全綠**。
- **核心變更**：
  - 推出二號工具 `graph-visualizer`：內建 4 組教學預設圖，支援節點拖曳、手動新增節點／連線、有向箭頭與自環弧線。
  - 實作 **BFS（Queue）**、**顯式 Stack DFS**、**Dijkstra 最短路徑（Min-Heap + 負權重防呆）** 與 **Prim / Kruskal MST（Union-Find 並查集 + 有向圖防呆）**。
  - 右側同步呈現 Queue / Stack / Min-Heap / Union-Find 狀態、造訪順序、MST 總權重與 `dist[] / prev[]` 距離表。
  - 將音效引擎（`sound.ts`）、單通道播放狀態機（`useStepPlayback.ts`）與全域快捷鍵（`usePlaybackShortcuts.ts`）收斂至 `src/shell/`，並重構側欄分類為「樹與圖形資料結構」。

---

## `v0.2.1` — 2026-12-05（commits `eb9065f`, `deef6ac`, `876a64e`）
**主題：Phase 7A / 7B — 品牌更名 Cibo Supernova、完整中英雙語與單一播放狀態機**
- **核心變更**：
  - 品牌與倉庫正式更名為 **Cibo Supernova**（`cibochien/cibo-supernova`），下載連結與側欄版本徽章自動同步 `APP_VERSION`。
  - 補齊外殼下載中心與樹狀圖模擬器完整中英雙語支援，新增雙語鍵值一致性單元測試。
  - 引入輕量 `Result<T, E>`（`src/shell/result.ts`）與單一互斥播放狀態機（`playbackMachine.ts`）。
  - 修正走訪步驟列上緣裁切與深色模式粉紅／翠綠色階對比。

---

## `v0.2.0` — 2026-12-05（commit `d717525`）
**主題：Phase 6A / 6B — Rust 確定性鐵閘、深色模式、語言切換與檔案匯入擴充**
- **核心變更**：
  - `src-tauri/` 啟用 Clippy 嚴格鐵閘（禁止 `unwrap / expect / panic`）與強型別 `NodeId(NonZeroUsize)`，建立 `npm run verify:rust` 與 Vite `react-vendor` chunk 拆分。
  - 右上角新增深色模式（黑化）與繁中／英文切換浮動膠囊（記憶於 `localStorage`）。
  - 檔案匯入擴充支援 `.txt / .csv / .json`（含標準 JSON 陣列與 CSV 連續逗號空欄位）；統一數值比較函式（`compareTreeValues`）與 1-based 節點 ID。

---

## `v0.1.0` — 2026-12-05（commit `740e38f`）
**主題：初始發佈 — 積木式工具箱外殼與一號工具「樹狀圖模擬器」**
- **核心變更**：
  - 建立 `ToolboxShell`、`src/tools/registry.ts` 與 ESLint 9 模組隔間鎖。
  - 完成一號工具 `tree-visualizer`：手動／隨機／檔案建樹、4 種走訪與 BST/BFS/DFS 搜尋動畫、Hover 節點定義卡與路徑高亮、樹型診斷、LCRS 一般樹轉二元樹 4 步驟動畫、二元樹指標／單向鏈結串列視圖、Max/Min-Heap 陣列操作與全視圖匯出 SVG / PNG。
  - 建立 GitHub Pages（PWA 離線安裝）與 Tauri v2 跨平台安裝包自動打包流程。
