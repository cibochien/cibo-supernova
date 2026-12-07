# Changelog

本專案記錄所有重要變更與版本發佈內容，供 GitHub Releases 直接引用。

## [Unreleased]

## [0.4.2] - 2026-12-08

### Added
- **圖論流光脈衝邊**：走訪／最短路徑時，目前活動邊會有一條流動虛線（`stroke-dashoffset`，僅掛載於活動邊，$O(1)$；速度連動動畫速度並尊重「減少動態效果」設定）。

### Changed
- **自由一般樹新節點 ID 改為確定性序號**（核心層不再依賴系統時鐘，避免極端情況下 ID 衝突）。
- 補強自由樹「拉線接節點」防成環單元測試（測試基線 107 項）。

## [0.4.1] - 2026-12-08

### Added
- **樹狀圖安全「清空畫布」鍵**：於「隨機產生」右側新增長按 0.8 秒蓄力清空畫布鍵（附 L4 鈍擊音效，中途放開立即取消防誤觸）。
- **液態玻璃果凍回彈與多工佈局 1→4 輪播預覽**：點擊任何液態玻璃膠囊按鍵時整顆膠囊同步彈性回彈；滑鼠懸停多工切換鍵時每 `420ms` 彈簧輪播預覽 `1 → 2 → 3 → 4` 分割圖示。

### Changed
- **四大視覺主題結構差異再強化**：Apple 紙白升級為奶油珍珠柔光漸層＋全圓潤膠囊按鈕＋蘋果藍；Linear 極致升級為 `24px` 銳利建築方格網線＋`3px` 極小直角＋0 陰影純黑白。
- **全站剩餘陳年按鍵全面統一**：升級下載中心卡片、走訪／搜尋列、BST／堆積增刪與建堆鍵、檔案匯入鍵為統一觸覺按鍵系統。

### Fixed
- 修復跨平台下載中心安裝包按鍵因瀏覽器攔截跨網域程式化點擊導致無法下載的問題（改為原生 `<a target="_blank">` 直連並保留即時提示）。

## [0.4.0] - 2026-12-08

### Added
- **四大個性視覺主題 × 完整相容深淺色切換（4 × 2 = 8 種高對比組合）**：
  - **經典 Slate**：完整保留親切 Emoji 語彙（頂部 `✨ / ☀️🌙 / 🌐 / 📥 / ❓ / ⚙️` 與多工頁 `🌳 / 🕸️ / ✨`）。
  - **Apple 紙白**：溫潤象牙紙白 `#F7F5F0`（深色曜石黑 `#09090B`）、22px 建築點陣、`SF Pro` 排版、高透毛玻璃頂部列與蘋果藍單點語意色。
  - **Linear 極致**：純白／純黑零陰影極致銳利 1px 髮絲線風格。
  - **Swiss 工業**：工業暖灰 `#ECEAE4`（深色啞光炭 `#141413`）、16px 工程座標格點、等寬字體、單點國際橘 `#FF5500` 與機械鍵帽硬底手感。
- **光學級雙層 Apple 液態玻璃（Liquid Glass）與頂部微互動**：
  - 小浮動膠囊採 `.liquid-glass`（動態追尋滑鼠折射光斑 `--lg-x/--lg-y`、點擊彈性回彈 `liquid-glass-rebound`）；大按鍵與多工選擇卡採 `.liquid-glass-soft`（柔霧層次不搶戲）。
  - 頂部右側 6 顆專屬 Hover 微互動：純淨預覽冒出小星星、太陽 ↔ 月亮預覽變換、EN ↔ 中文垂直翻轉、下載箭頭向下點頭、問號冒出小問號、齒輪順時針旋轉 `90°`。
  - 黑白切換新增「太陽光破曉降下 ↔ 夜幕降臨」全畫面柔光過場動畫，以及全站跳窗縮放過渡、側欄／右側抽屜／上方控制面板絲滑收合。
- **全站四層分層觸覺音效與情境按鍵全面實裝**：
  - 單一全域事件委派自動依層級發聲（L1 頂部殼層水晶滴答 / L2 頁籤軟卡榫 / L3 動作微點擊 / L4 危險鈍擊，皆帶 $\pm 3.5\%$ Multi-sampled 音高抖動）。
  - 全面實裝幾何形變 `PlayPauseButton`（含多視窗「全部播放」）、自動整理 360° 旋轉、瑞士反白（套用建樹）、機械鍵帽（隨機產生）、複製形變勾勾（樹狀圖 & 自由樹）、物理磁吸（新樹）、長按 0.8s 安全清空、滑動膠囊分段切換。
- **統一多頁面匯出（Export Studio）與系統設定中心**：
  - 將圖片匯出抽離至頂部單一下載圖示，可勾選 1～4 個視窗批量匯出 PNG / SVG（含自由一般樹）。
  - 新增齒輪「系統設定」彈窗，內建精簡版 **`v0.1.0` ～ `v0.4.0` 全歷程更新日誌** 與可折疊「開發人員選項（收納 UI 動效與按鍵實驗室）」。

### Changed
- **時間與空間複雜度再收斂**：
  - `FreeTreeTool` 節點懸停路徑改複用既有 `nodeMap`（$O(N) \to O(H)$）；`LinkedListView` 預建 `parentEdgeByChild` 索引表（懸停 $O(N) \to O(H)$）。
  - `TreeVisualizerTool` 的 `inspectorMap` 改為僅在樹狀圖視圖建立（節省 $O(N)$ 時間與空間）；拖曳中跳過全域液態玻璃追光查詢；所有計時器與 `requestAnimationFrame` 於元件卸載時完整清理零洩漏。

## [0.3.3] - 2026-12-08

### Added
- **1 / 2 / 3 / 4 圖多工視窗系統**：
  - 頂部單一精簡 Bar 整合 4 款 SVG 佈局切換（`1 圖 / 2 圖 / 3 圖 / 4 圖`）、拖曳調整上下左右分割比例、單一放大（`⤢ / ⤡`）、最小化（`—`）、`✨ 純淨預覽` 與多視窗 **`☑ 同時播放`** 廣播控制。
  - 新視窗選擇器提供三顆大按鈕（樹狀圖 / 圖論 / 自由一般樹）與細項展開，選定視圖進入後右側抽屜自動收合以最大化畫布。
  - 3 / 4 圖模式透過 React Portal 將焦點視窗控制列投射至上方共用 Bar，其餘格子維持 100% 純畫布。
- **全新三號工具「自由一般樹（Free Tree）」**：
  - 支援不限分枝數的一般樹與森林（多棵樹）、自由拖曳節點、一鍵 `↺ 自動整理`、左鍵長按框選（整批移動／複製貼上／Delete 刪除）、右鍵或中鍵隨時平移畫布，以及拖曳左下角 `🔗` 接頭拉線接節點（自動防成環）。
- **全視圖直接節點編修與 Canva 風格微互動**：
  - 同步低飽和 Hover `+ / ×` 按鈕、節點呼吸與雙層光暈漣漪（$O(1)$ GPU 合成層）、根節點 → Hover 節點琥珀金路徑高亮、長按 2 秒蓄力環彈簧改值（BST / Max-Heap / Min-Heap 自動規則防呆），以及跨視窗 `Cmd/Ctrl + C / V` 複製貼上。
- **內建雙語《操作說明書》與因材施教「新手懸停提示」開關**：
  - 頂部右側新增 `?` 五大分頁雙語手冊，並內建可記憶於 `localStorage` 的新手懸停提示開關（僅作用於精選進階按鍵，關閉時零 DOM 負擔，不干擾畫布節點）。
- **Multi-sampled 觸覺音效與物理彈簧 Motion Tokens**：
  - Web Audio 音效加入 $\pm 3.5\%$ / $\pm 1.5\%$ 音高隨機微調消除機械感；新增 `--ease-spring` / `--ease-snappy` 物理曲線與 `prefers-reduced-motion` 無障礙護欄。

### Changed
- **介面精簡與去重**：移除樹狀圖重複的「節點介紹」鈕與三工具重複的「縮放列」鈕；圖論與樹狀圖統一支援點擊當前頁籤收合面板；樹狀圖第 3 頁籤更名為更直覺的 `3. BST / 堆積`（`3. BST & Heap`）。
- **手動輸入強化**：樹狀圖層序輸入完整支援純空格、純逗號以及逗號與空格混用分隔（同時保留引號字串與 CSV 空欄位）。
- **渲染與計算效能優化**：`TreeVisualizerTool` 的 `pointerLayout`、`flattenedList`、`classification`、`heapAnalysis` 改為依視圖／面板狀態 Lazy Memo；補齊同步播放 `useEffect` 依賴陣列；多視窗分割拖曳加入 `requestAnimationFrame` 節流。

### Fixed
- 修正單向鏈結串列視圖在 Lazy Memo 後因誤判空樹導致無法渲染與自動置中的問題。

## [0.3.2] - 2026-12-05

### Added
- **跨工具畫布互動與結構全面統一（Phase 8E）**：
  - 抽離共用 `CanvasZoomBar`（縮小 `−` / `100%` / 放大 `+` / `置中適應`）、`CanvasExportPill`（左灰 SVG ｜ 右靛藍 PNG ＋ 防連點匯出狀態）與 `PlayStateOverlay`（播放／暫停中央動態徽章）。
  - 圖論模擬器補齊**空白處拖曳平移（Pan）、滾輪縮放（Zoom）、一鍵置中適應**、反向視埠座標換算（縮放平移後拖曳與新增節點依然精準跟手）、左下角浮動圓角圖例與**右側貼邊可收合資料結構抽屜（`▶ / ◀`）**。
  - **跨平台下載中心與 CI 打包擴充（含 Android `.apk` 與 Linux `.AppImage`）**：下載中心升級為 5 大平台卡片（PWA、macOS `.dmg`、Windows `.exe`、Android `.apk`、Linux `.AppImage`），並於 `release.yml` 啟用 Linux 打包與獨立離線 Android `.apk` 自動編譯掛載管線。

### Changed
- **演算法與渲染複雜度再壓低**：
  - 將圖論 `MinHeap` 升級為支援 `O(log V)` 原地 `decreaseKey` 的 **`IndexedMinHeap`**，空間複雜度由 `O(E)` 嚴格收斂至 `O(V)`，並移除每步 `O(E log E)` 快照重排（降至 `O(V)`）；Kruskal 收齊 `V - 1` 條邊即提前終止。
  - 解耦圖論「拓撲結構」與「節點座標雜湊表」，拖曳節點（120Hz）時僅 `O(1)` 更新座標，演算法重算次數降為 `0`。
  - 消除樹狀圖重複呼叫 `parseTreeText` 與待插入錨點 `O(N)` 線性查找（改為 `O(1)` `Map` 索引）。

### Fixed
- 修正圖論匯出按鈕顏色不一致與裁切問題（支援 `[data-export-content="true"]` 全視圖自動計算包圍盒匯出）。
- 修復 `LinkedListView` 與 `LcrsView` 滾輪縮放的 passive event listener 警告，補齊樹狀圖 `R` 鍵重置快捷鍵與全區英文模式（`EN`）殘留中文字串，並移除 `public/downloads` 舊版 3MB 殘留檔。

## [0.3.1] - 2026-12-05

### Added
- **跨工具共用播放控制列與匯出模組（Phase 8D-2）**：
  - 抽離共用 `src/shell/PlaybackBar.tsx`、`src/shell/playbackSpeed.ts` 與 `src/shell/exportSimpleSvg.ts`，統一樹狀圖模擬器與圖論模擬器的播放／暫停鍵、單步、重設、跳至結尾、連續音量拉條與連續動畫速度拉條（同步支援 `↑ / ↓` 動態調速快捷鍵）。
  - 圖論模擬器新增可收合「演算法名詞與複雜度白話卡」（`glossary.ts`）、播放列「重設圖形」快捷鍵與畫布右下角「匯出 SVG / PNG」（含 PNG `4096px` / `16M px` 防呆降倍率）。
  - 補齊播放速度邊界與圖論中英詞典／白話卡單元測試。

### Changed
- **圖論模擬器版面與視覺對比精修**：
  - 統一滿版三層工具列結構（`1. 演算法模擬 / 2. 編輯圖形` 主頁籤、單一控制面板、共用播放列）與全區按鍵音效。
  - 加深淺色模式側欄與頁籤字色、側欄模擬器按鈕外框、深色模式頁籤 hover 與淺色模式深色切換鍵 hover 反白；精簡副標題為「資料結構互動教學」並收斂樹狀圖重複資訊與輸入格式 hover 提示。

### Fixed
- 修正圖論畫布匯出獨立 SVG / PNG 時，因依賴外部 Tailwind class 導致節點與權重框退回全黑的問題（改為顯式 SVG 色彩與字級屬性）。

## [0.3.0] - 2026-12-05

### Added
- **二號工具：圖論模擬器（Phase 8A / 8B / 8C）**：
  - 支援 4 組教學預設圖（無向連通、有向加權、不連通、負權重邊測試）與手動新增節點、兩點連線、拖曳排版、有向箭頭與自環弧線。
  - 實作 **BFS（Queue）**、**顯式 Stack DFS**、**Dijkstra 最短路徑（Min-Heap + 負權重防呆）** 與 **Prim / Kruskal 最小生成樹（MST + 路徑壓縮按秩合併 Union-Find 並查集 + 有向圖防呆）**。
  - 右側同步呈現即時 Queue / Stack / Min-Heap / Union-Find 資料結構狀態、已造訪順序、MST 累計總權重與 `dist[] / prev[]` 距離表。
- **跨工具共用播放系統收斂（Phase 8D）**：
  - 將 Web Audio 音效引擎（`src/shell/sound.ts`）、純 reducer 單通道播放狀態機（`src/shell/useStepPlayback.ts`）與全域鍵盤快捷鍵（`src/shell/usePlaybackShortcuts.ts`）收斂至 `src/shell/`。
  - 圖論模擬器接入空白鍵／方向鍵／`R` 快捷鍵、可靜音音效開關與 `--anim-duration` 連動 SVG 過渡動畫。

### Changed
- **側欄分類與工具命名重構**：緊扣「樹 ↔ 圖 ↔ 資料結構互動教學」主軸，側欄新增「樹與圖形資料結構 / Trees & Graphs」分類群組、統一雙語工具名稱與簡介並納入雙語一致性測試。

### Fixed
- 修正圖論模擬器頂部控制列在窄視窗下與右上角深色／語言切換浮動膠囊重疊的問題。

## [0.2.1] - 2026-12-05

### Added
- **完整中英雙語支援（Phase 7A）**：補齊下載中心卡片與提示、一號工具（樹狀圖模擬器）所有頁籤、播放列、走訪搜尋、增刪、結構抽屜、樹型診斷與堆積視圖的英文翻譯，並新增下載清單雙語一致性測試。
- **輕量 `Result<T, E>` 與單一播放狀態機（Phase 7B）**：新增 `src/shell/result.ts`、`parseTreeTextSafe`，並將 `TreeVisualizerTool.tsx` 三組播放狀態與計時器收斂為單一互斥狀態機（`playbackMachine.ts` + `usePlaybackMachine.ts`）。

### Changed
- **品牌與網址更名為 `Cibo Supernova`**：更新網頁標題、PWA 名稱、側欄品牌標籤、Tauri 桌面程式與安裝包名稱（`Cibo.Supernova_*`），並同步指向新 GitHub Repo（`cibochien/cibo-supernova`）。
- **下載連結與工具徽章自動同步版本號**：`src/shell/downloads.ts` 與 `src/tools/tree-visualizer/index.ts` 改為自動讀取 `package.json` 版本號（`v0.2.1`）。

### Fixed
- 修正走訪／搜尋／操作步驟序列在 `overflow-x-auto` 下上緣外框被裁切的問題（改用 `py-1`）。
- 補齊深色模式 `bg-pink-50/100`、`text-pink-700/800/900` 與 `bg-emerald-50/60` 高對比覆寫。

## [0.2.0] - 2026-12-05

### Added
- **Rust 確定性防呆與打包瘦身（Phase 6B）**：`src-tauri/Cargo.toml` 啟用嚴格 Clippy 鐵閘（禁止 `unwrap`/`expect`/`panic`）與 Release 瘦身設定；新增強型別 `tree_core.rs`（以 `NodeId(NonZeroUsize)` 杜絕 0-based 錯位）、Tauri 原生指令、`src/shell/nativeBridge.ts`、`npm run verify:rust` 與 Vite `react-vendor` chunk 拆分。
- **介面偏好控制**：主工作區右上角新增「深色模式（黑化）開關」與「繁中 / English 語言切換開關」，自動記憶於本機 `localStorage`。
- **走訪順序箭頭提示**：走訪結果上排節點序列加入方向箭頭（`→`），讓前序／中序／後序／層序流向更直覺。
- **檔案匯入擴充**：檔案匯入支援 `.txt`、`.csv`、`.json`，並支援標準 JSON 陣列與 CSV 連續逗號空欄位解析。

### Fixed
- 修正堆積動畫（Build / Push / Pop）與空樹 BST 插入的節點 ID 錯位（統一對齊 1-based `node-1`）。
- 統一 BFS / DFS / BST / Heap 的數值比較函式（`compareTreeValues`），修正 `"5.0"` / `"05"` 搜尋不一致與 `Infinity` 邊界問題。
- 修正畫布滾輪縮放 passive listener 警告、全域快捷鍵重複綁定與穿透下載彈窗問題。
- 修正動畫計時器在 React StrictMode 下的 `setState` 副作用，並移除舊版標題字樣。

## [0.1.0] - 2026-12-05

### Added
- 積木式演算法與視覺化網頁工具箱外殼（`ToolboxShell` + `registry.ts`）與 ESLint 9 隔間鎖。
- 一號工具「樹狀圖模擬器」：手動／隨機／檔案建樹、4 種走訪與搜尋動畫、名詞定義懸停與鎖定卡、樹型診斷、LCRS 一般樹轉二元樹 4 步驟動畫、二元樹指標／單向鏈結串列視圖、堆積操作與全視圖匯出 SVG / PNG。
- GitHub Pages 自動部署（PWA 離線安裝）與 Tauri v2 雙平台原生安裝包（macOS `.dmg` / Windows `.exe`）。
