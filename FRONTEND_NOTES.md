# 前端、互動畫布（SVG）、UI 與演算法視覺化實戰筆記 (`FRONTEND_NOTES.md`)

> 提煉自 **Cibo Supernova** 實戰經驗。凡涉及 **React / TypeScript / SVG 互動畫布 / 深色模式 / 雙語 i18n / PWA** 開發前，必先讀取本檔。通用架構與檔案體積規範見 [GEMINI.md](GEMINI.md)。

---

## 1. ESLint 隔間鎖與資料驅動
- **ESLint Flat Config 隔間鎖**：動態掃描子工具資料夾，禁止 `logic/` import `react`、`react-dom` 或 `../ui/**`，禁止跨工具直接 import（共用能力收斂於 `src/shell/`）。
  - **避坑**：ESLint 9 Flat Config 針對同一檔案路徑的多條 `no-restricted-imports` 規則**必須合併在同一個規則物件內**，否則後段覆蓋前段。
- **資料驅動表（SSOT）**：工具清單（`registry.ts`）、下載清單（`downloads.ts`）、版本號（讀取 `package.json`）皆以資料表驅動，禁止在 UI 元件硬編碼多份同步清單。

## 2. 演算法與高頻互動效能 `[僅圖論／視覺化專案適用]`
- **索引式最小堆積（Indexed Binary Min-Heap）**：維護 `pos: Map<NodeId, number>` 支援 $O(\log V)$ 原地 `decreaseKey`，空間嚴格收斂 $O(V)$；Kruskal 收齊 $V - 1$ 條邊提前終止。
- **拓撲狀態與高頻座標分離（防 120Hz 拖曳重算）**：`topology` 與 `positions: Record<string, { x, y }>` 分離，拖曳時僅 $O(1)$ 更新座標，演算法重算次數為 **0**。
- **數值比較一致性與 $O(1)$ 查表**：混用數字與字串時統一「有限純數字優先數值比較、非數字與 `Infinity` 回退字典序」；render / 動畫幀用 `useMemo` 建立 `Map` 取代 `.find()`；節點 `> 150` 提供靜態渲染保護。

## 3. 狀態機與確定性錯誤處理
- **輕量 `Result<T, E>`**：演算法驗證統一回傳 `{ ok: true, value } | { ok: false, error: { code, detail } }`，與多語系文案完全解耦。
- **純 Reducer 單一播放狀態機**：將播放狀態收斂至純函式 Reducer，所有計時器生命週期集中在單一 `useEffect`，杜絕競態與 StrictMode 雙重觸發。

## 4. 互動畫布（SVG）、視埠換算與離線匯出 `[僅圖論／視覺化專案適用]`
- **滾輪縮放防頁面捲動**：使用 `container.addEventListener('wheel', handler, { passive: false })`。
- **反向視埠座標換算（純 TS）**：
  ```ts
  const worldX = (clientX - rect.left - viewport.x) / viewport.scale;
  const worldY = (clientY - rect.top - viewport.y) / viewport.scale;
  ```
- **拖曳 vs 點擊去抖動**：位移 `< 5px` 視為點擊，`>= 5px` 才進入拖曳平移。
- **獨立 SVG / PNG 匯出清單**：
  1. 所有 SVG 圖元（`<circle>`、`<rect>`、`<text>`、`<line>`）使用顯式 `fill`、`stroke`、`fontSize`、`fontWeight`。
  2. 以 `[data-export-content="true"]` 呼叫 `getBBox()` 計算包圍盒，複製節點移除 Pan/Zoom `transform`。
  3. 高解析 PNG 限制單邊 `4096px`、總像素 `16M px`，超標自動降倍率。
- **CSS 變數連動動畫速度**：透過根容器 `--anim-duration`（如 `speedMs * 0.75`）同步驅動步驟間隔與 SVG CSS `transition`。

## 5. UI 工程、雙語（i18n）、深色模式、PWA 與快捷鍵
- **深色模式對比鐵律**：覆寫 `bg-*-50/100` 為深色底時，須同步覆寫對應 `text-*-900` 為淺色字，避免未覆寫透明度後綴造成「淺底配白字」。
- **雙語詞典自動化驗證**：在 Vitest 比對中英文詞典鍵集合完全一致且無空字串。
- **全域鍵盤快捷鍵防誤觸**：統一過濾 `ctrlKey / metaKey / altKey`、表單輸入元素（`INPUT / TEXTAREA / SELECT / contentEditable`）以及開啟中的 Modal（`[role="dialog"]`）。
- **Web Audio 零素材合成音效**：以瀏覽器原生 `AudioContext` 合成輕量音效，附靜音開關與音量滑桿。
- **PWA 與 Service Worker**：`sw.js` 僅快取 `GET` 且 `http/https` 請求，升版遞增 `CACHE_NAME` 清舊快取。
- **主題圖示分流**：僅經典 Slate 主題保留 Emoji；其餘所有主題（Apple / Linear / Swiss 及未來新增主題）一律透過 `src/shell/ThemeIcon.tsx` 渲染單色向量 SVG（純裝飾圖示須加 `aria-hidden="true"`）。
