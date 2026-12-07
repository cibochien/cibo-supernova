# Cibo Supernova — 通用軟體工程與程式設計知識手冊

> 本手冊提煉自 **Cibo Supernova**（`v0.1.0` ～ `v0.3.2`）實戰開發過程中的所有通用架構模式、演算法最佳化、前端互動細節與 CI/CD 工程紀律，可直接複用於未來任何網頁、桌面（Tauri）或行動端專案。

---

## 1. 模組化架構與編譯期／靜態防呆

### 1.1 邏輯與介面嚴格分層（`logic/` vs `ui/`）
- **原則**：每個功能模組內部拆分為 `logic/`（純 TypeScript 演算法、資料解析、狀態轉移，零 DOM / React 依賴）與 `ui/`（畫面渲染、動畫與互動事件）。
- **好處**：
  - `logic/` 可直接用 Vitest 在毫秒級完成單元測試，不需啟動瀏覽器。
  - 未來將前端移植到 CLI、Worker、甚至改寫為 Rust/WASM 時，核心邏輯零耦合。

### 1.2 用 ESLint Flat Config 實作「隔間鎖（Module Isolation）」
- 在 `eslint.config.js` 使用 `no-restricted-imports` 動態掃描所有子工具資料夾：
  - 禁止 `logic/` 反向 import `react`、`react-dom` 或 `../ui/**`。
  - 禁止跨工具直接 import（工具 A 不可直接引用工具 B，跨工具共用一律收斂於 `src/shell/`）。
- **避坑**：ESLint 9 Flat Config 中，針對同一檔案路徑的多條 `no-restricted-imports` 規則**必須合併在同一個規則物件內**，否則後段規則會覆蓋前段。

### 1.3 資料驅動與單一事實來源（Single Source of Truth）
- 工具清單（`registry.ts`）、跨平台下載清單（`downloads.ts`）、版本號（`APP_VERSION` 讀取 `package.json`）皆以資料表驅動，避免版本號或連結散落多處造成同步遺漏。

---

## 2. 演算法、資料結構與效能複雜度實戰

### 2.1 杜絕指數級爆炸與遞迴爆棧
- **反模式**：以 $O(2^h)$ 寬度計算二元樹排版（極端斜樹會讓畫布寬度爆掉），或以深遞迴走訪深斜樹（易觸發 Call Stack Overflow）。
- **解法**：全面採用 **迭代式（Explicit Stack / Queue）** 與 **線性 $O(N)$ 排版**，確保任何形狀都能穩定渲染。

### 2.2 索引式最小堆積（Indexed Binary Min-Heap）壓低空間與排序開銷
- **問題**：傳統教學版 Dijkstra / Prim 每次鬆弛都直接 `push` 新元素進堆積，會導致堆積膨脹至 $O(E)$；若每步為了顯示 UI 又 `.sort()` 一次，整體會退化為 $O(E^2 \log E)$。
- **解法**：維護 `pos: Map<NodeId, number>` 索引表支援 $O(\log V)$ 原地 `decreaseKey`（`upsert`），使堆積空間嚴格收斂在 **$O(V)$**，快照直接讀取真實二元堆積陣列（$O(V)$），並於 Kruskal 收齊 $V - 1$ 條邊時提前終止。

### 2.3 拓撲狀態與高頻座標狀態分離（防 120Hz 拖曳重算）
- **問題**：滑鼠拖曳節點（`pointermove`）每秒觸發 60～120 次；若將 `(x, y)` 座標與圖的拓撲結構放在同一個 React state，每次移動滑鼠都會觸發 `useMemo` 重跑整個演算法。
- **解法**：將 `topology`（節點 ID、邊、權重）與 `positions: Record<string, { x, y }>` 分離，拖曳時僅 $O(1)$ 更新座標表，演算法重算次數為 **0**。

### 2.4 數值比較一致性與 $O(1)$ 雜湊查詢
- 混用數字與字串排序／比較時（如 BST / Heap），統一「有限純數字優先數值比較、非數字與 `Infinity` 回退字典序」，避免 `"10" < "2"` 或 `"5.0" !== "05"` 的 bug。
- 避免在 render 或動畫幀中對陣列執行 `.find()`（$O(N)$），改用 `useMemo` 單趟建立 `Map` 實現 $O(1)$ 查表。
- 大資料防呆：節點數超過門檻（如 `> 150`）時提供「跳過逐幀動畫直接靜態渲染」保護。

---

## 3. 狀態機與確定性錯誤處理

### 3.1 輕量 `Result<T, E>` 取代隱性 `try/catch` 與魔術 `null`
- 演算法驗證（空圖、找不到起點、Dijkstra 遇負權重邊、有向圖跑 MST）統一回傳 `{ ok: true, value } | { ok: false, error: { code, detail } }`，強迫呼叫端透過型別收窄完整處理每種錯誤，並與多語系文案解耦。

### 3.2 純 Reducer 單一播放狀態機（杜絕競態計時器）
- **反模式**：用多個 `useState` 搭配零散的 `setInterval` / `setTimeout` 硬撐畫面同步，切換模式時極易漏清計時器或產生 React StrictMode 雙重觸發副作用。
- **解法**：將播放狀態（`idle / playing / paused`、`stepIndex`、跨通道互斥）收斂至純函式 Reducer（如 `useStepPlayback.ts`、`playbackMachine.ts`），所有計時器生命週期集中在單一 `useEffect`。

---

## 4. 互動畫布（SVG）、視埠換算與離線匯出

### 4.1 Pan / Zoom 與反向視埠座標換算
- **滾輪縮放防頁面捲動**：React 的 `onWheel` 預設為 passive，呼叫 `preventDefault()` 會跳瀏覽器警告；必須改用 `container.addEventListener('wheel', handler, { passive: false })`。
- **縮放平移後的精準點擊與拖曳**：
  $$\text{worldX} = \frac{\text{clientX} - \text{rect.left} - \text{viewport.x}}{\text{viewport.scale}}, \quad \text{worldY} = \frac{\text{clientY} - \text{rect.top} - \text{viewport.y}}{\text{viewport.scale}}$$
- **拖曳 vs 點擊去抖動**：記錄按下起點，位移 `< 5px` 視為點擊選取／鎖定，`>= 5px` 才進入拖曳平移。

### 4.2 獨立 SVG / PNG 匯出防踩坑清單
1. **顯式 SVG 屬性**：獨立匯出的 `.svg` / `Image` Blob 不包含外部 Tailwind CSS，所有圖元（`<circle>`、`<rect>`、`<text>`、`<line>`）必須使用顯式 `fill`、`stroke`、`fontSize`、`fontWeight`，否則離線圖片會退回全黑。
2. **全視圖自動包圍盒（BBox）**：以 `[data-export-content="true"]` 呼叫 `getBBox()` 計算實際內容邊界，並在複製節點上移除 Pan/Zoom 的 `transform`，確保任何縮放狀態下都能完整匯出不裁切。
3. **PNG 記憶體防呆**：匯出高解析 PNG 時限制單邊上限（`4096px`）與總像素上限（`16M px`），超標自動降倍率避免瀏覽器 Canvas 崩潰。

### 4.3 CSS 變數連動動畫速度
- 透過根容器 `--anim-duration`（如 `speedMs * 0.75`）同步驅動步驟間隔與 SVG CSS `transition`，讓使用者動態調慢速度時，節點移動與變色動畫本身也跟著變慢。

---

## 5. UI 工程、雙語（i18n）、深色模式與全域快捷鍵

- **深色模式對比鐵律**：若在全域 CSS 覆寫 `bg-*-50/100` 為深色底，須同步覆寫對應 `text-*-900` 為淺色字，且避免未覆寫的透明度後綴（如 `/70`）造成「淺底配白字」。
- **雙語詞典自動化驗證**：將中英文詞典鍵值比對寫進 Vitest 單元測試（確認鍵集合完全一致且無空字串），讓漏翻譯在 CI 階段直接攔截。
- **全域鍵盤快捷鍵防誤觸**：統一過濾 `ctrlKey / metaKey / altKey`、表單輸入元素（`INPUT / TEXTAREA / SELECT / contentEditable`）以及開啟中的 Modal 對話框（`[role="dialog"]`）。
- **Web Audio 零素材合成音效**：以瀏覽器原生 `AudioContext` 合成極輕量互動音效，無需載入外部 `.mp3` 資源，並提供靜音開關與連續音量拉條。

---

## 6. 雙端桌面／行動化（Tauri + Rust）與自動化 CI/CD

- **Rust 確定性鐵閘**：在 `Cargo.toml` 設定 `[lints.clippy]` 禁用 `unwrap_used`、`expect_used`、`panic`，並以強型別 `NonZeroUsize` 杜絕 0-based / 1-based 索引錯位。
- **多平台 CI 打包策略**：
  - 前端 `npm run verify` 與 Rust `npm run verify:rust` 皆須通過才允許打包。
  - GitHub Actions 矩陣同時產出 macOS（`.dmg`）、Windows（`.exe`）、Linux（`.AppImage` / `.deb`），並以獨立 Job 將前端 `dist/` 封裝為離線 WebView Android `.apk`（透過 `shouldInterceptRequest` 攔截虛擬 HTTPS Origin 載入 `assets/www/`，完美避開 `file://` 對 ES Modules 的 CORS 封鎖）。
- **PWA 與 Service Worker**：`sw.js` 僅快取 `GET` 且 `http/https` 請求（過濾瀏覽器擴充套件 `chrome-extension://` 避免報錯），升版時遞增 `CACHE_NAME` 自動清理舊快取。
- **資安與隱私紀律**：嚴禁在程式碼或 Git 紀錄寫入個人真實姓名、私密信箱或本機路徑，Git 提交一律使用公開帳號名與 GitHub `noreply` 信箱。
