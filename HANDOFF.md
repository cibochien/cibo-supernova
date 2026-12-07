# Cibo Supernova (`cbs-nova-tree`) — 跨模型開發交接摘要 (`HANDOFF.md`)

> 最後更新：2026-12-08  
> 適用對象：任何接手開發的 AI 模型（Claude / Gemini / Codex）與開發者。  
> **開工必讀**：請先閱讀 `GEMINI.md`、`FRONTEND_NOTES.md`、`UI_DESIGN_REFERENCES.md`；凡發版前必讀 `RELEASE_GUIDE.md`。

---

## 1. 目前專案狀態與驗證基線
- **版本**：`v0.4.1`（Vite + React 18 + TypeScript + Tailwind CSS + Vitest + Tauri）
- **驗證指令**：`npm run verify`（`tsc --noEmit && eslint . && vitest run`）
- **目前測試基線**：**25 個測試檔 / 107 項測試全數通過**（含 6 處版本同步與下載連結定錨防呆測試），TypeScript 與 ESLint（含模組隔間鎖）零警告。
- **開發伺服器**：本機試玩可用 `npm run dev -- --port 5180`（避免與舊版快取或預設 `5173` 衝突）。

---

## 2. 本階段已完成功能清單
1. **1 / 2 / 3 / 4 圖多工視窗系統**（`src/shell/ToolboxShell.tsx`、`src/shell/workspacePane.tsx`、`src/shell/PaneEmptyPicker.tsx`）：
   - 最上方統一單一 Bar（側欄抽屜預設收合、4 款精準 SVG 佈局小圖示 `1 圖 / 2 圖 / 3 圖 / 4 圖`）。
   - **因材施教佈局**：
     - **2 圖**：左右可拖曳分割，兩側保留各自控制列方便多工。
     - **3 圖（1 左 + 2 右）與 4 圖（田字）**：上下＋左右皆可拖曳調整比例，並透過 React Portal (`PaneToolbarSlot`) 將目前亮綠燈焦點視窗的控制列投射到上方單一共用 Bar，其餘格子維持 100% 純畫布。
     - **多圖圖例規則**：多圖模式時僅在畫面最左下角那一格顯示圖例與縮放提示（`showCornerLegend`）。
   - **新視窗選擇器**：切出新視窗時呈現三顆正方形圓角大按鈕（樹狀圖 / 圖論 / 自由樹），點擊樹狀圖（4 細項）或圖論（3 細項）會展開細項卡片，選擇後帶入 `initialPreset` 直接開啟。
   - **視窗控制與同步播放**：支援單一放大（`⤢ 放大 / ⤡ 還原`）、最小化（`— 最小化`，保留狀態不遺失）、`✨ 純淨預覽`（隱藏所有面板與抽屜），以及多視窗 **`☑ 同時播放`** 廣播控制（`▶ / ⏸ / ↺`）。
2. **全視圖 Canva 風格微互動與節點編輯**（`src/index.css`、`src/shell/useLongPressEdit.ts`）：
   - **低飽和度 Hover 浮動 `+` / `×` 按鈕**：同步至樹狀圖、二元樹指標、單向鏈結串列、LCRS 一般樹、圖論、自由一般樹。
   - **節點 Hover 呼吸跳動 ＋ 雙層外擴光暈漣漪**：純 GPU 合成層 `transform` / `opacity`，嚴格 $O(1)$ 時間與空間複雜度。
   - **根節點 → Hover 節點琥珀金路徑高亮**：樹狀圖、二元樹指標、單向鏈結串列、LCRS、自由一般樹皆已同步。
   - **長按 2 秒蓄力環 ＋ 彈性回彈修改節點資料**（`useLongPressEdit`）：全視圖統一支援（同時保留雙擊）；樹狀圖在 BST / Max-Heap / Min-Heap 模式下會自動驗證順序與完全二元樹形狀並報錯（`src/tools/tree-visualizer/logic/nodeDirectMutate.ts`）。
   - **跨視窗複製／貼上**：樹狀圖與自由一般樹皆支援 `Cmd/Ctrl + C / V` 與按鈕跨視窗複製貼上。
3. **全新「自由一般樹」模式**（`src/tools/free-tree/`）：
   - 支援不限分枝數的一般樹與多棵樹（森林）、自由拖曳節點、一鍵 `↺ 自動整理排版`、雙擊空白處新增一棵樹。
   - **左鍵長按滑動框選**（整批拖移、複製框選子圖、Delete 整批刪除）＋ **右鍵／中鍵隨時拖曳拉圖**（完全不與框選打架）。
   - **拉線接節點**：Hover 節點左下角 `↗` 接頭拖曳虛線至另一節點即可連線（自動防成環）。
4. **介面精簡與效能優化（v0.3.2+）**：
   - **去重與合併控制列**：移除樹狀圖重複的「💡 節點介紹」按鈕（統一收斂於 `4. 顯示與診斷`）、移除三工具重複的「🔍 縮放列」按鈕（統一由 `✨ 純淨預覽` 與多視窗 `showCornerLegend` 管理）；統一「點擊當前頁籤收合面板」至樹狀圖與圖論並將收合按鈕精簡為 `▴/▾`；將複製／貼上與多視窗放大／最小化整合為緊湊圖示膠囊；精簡頂部右側 `✨ / 佈局 / 🌙 / 中英` 避免換行。
   - **渲染與計算效能優化**：`TreeVisualizerTool` 的 `pointerLayout`、`flattenedList`、`classification`、`heapAnalysis` 改為依視圖／面板開關 **Lazy Memo**（並修復 `LinkedListView` 在單向鏈結串列模式誤判空樹的問題），並補齊 `syncPlaybackSignal` `useEffect` 依賴陣列；`ToolboxShell` 分割線拖曳加入 `requestAnimationFrame` 節流；`FreeTreeTool` 懸停路徑於未懸停時回傳常數 `EMPTY_STRING_SET`。
5. **內建雙語《操作說明書》與因材施教「新手懸停提示」開關**（`src/shell/HelpManualModal.tsx`、`src/shell/BeginnerTip.tsx`、`src/shell/preferences.tsx`）：
   - 頂部右側新增 `?` 入口，內含五大分頁與 `localStorage` 持久化的「新手懸停提示」開關。
6. **去 AI 感視覺系統、雙層液態玻璃、四層分層音效與統一匯出（v0.3.3+）**：
   - **4 種視覺主題 × 深淺黑白切換**：左側抽屜支援切換 `經典 Slate / Apple 紙白 / Linear 極致 / Swiss 工業`（4 × 2 = 8 種高對比組合，含點陣畫布、等寬數字與字體層級）。
   - **雙層液態玻璃層次**：小浮動膠囊採 `.liquid-glass`（光學水鏡、追尋滑鼠動態折射光斑 `--lg-x/--lg-y`、點擊彈性回彈 `liquid-glass-rebound`）；大按鈕／選擇卡採 `.liquid-glass-soft`（柔霧微液態玻璃）。
   - **四層分層觸覺音效**（`src/shell/sound.ts`）：全域事件委派自動依層級發聲（L1 頂部殼層水晶滴答 `playShellTick` / L2 頁籤軟卡榫 `playSoftSnap` / L3 動作微點擊 `playUiClick` / L4 危險鈍擊 `playDangerThud`，皆帶 $\pm 3.5\%$ Multi-sampled 音高抖動）。
   - **情境搭配觸覺按鍵全面實裝**：幾何 Play/Pause 形變鍵（`PlayPauseButton`）、自動整理 360° 旋轉、瑞士反白（套用建樹）、機械鍵帽（隨機產生）、複製形變勾勾（樹狀圖 & 自由樹）、物理磁吸（新樹）、長按 0.8s 防誤刪（長按清空）、滑動膠囊（圖論頁籤 & 自由樹框選/平移）、0-Emoji 細線幾何 SVG、全站跳窗縮放過渡。
   - **統一多頁面匯出（`ExportStudioModal.tsx`）**：從畫布右下角抽離為頂部單一下載圖示，支援勾選 1～4 個視窗批量匯出 PNG / SVG（含自由一般樹）。
   - **系統設定齒輪與開發人員選項（`SettingsModal.tsx`）**：頂部右側新增細線齒輪鍵（與左側抽屜底部同步入口），集中管理主題／深淺／語言／新手提示，並內建可折疊的「開發人員選項」（收納 `UI Craft & Animation Lab` 與日後所有實驗性試錯設定）。
   - **時間複雜度最終收斂**：`FreeTreeTool` 懸停路徑改複用 `nodeMap`（$O(N) \to O(H)$）；`LinkedListView` 預建 `parentEdgeByChild` 索引表（懸停 $O(N) \to O(H)$）；全域玻璃追光於拖曳中（`event.buttons !== 0`）直接跳過零 DOM 查詢。
7. **UI 改善參考資料庫**：已整理存檔於 `UI_DESIGN_REFERENCES.md`。

---

## 3. 關鍵架構約束（接手模型務必遵守）
- **嚴格分層**：`src/tools/*/logic/` 禁止 import React/DOM，ESLint 隔間鎖會自動檢查；樹與圖演算法全面採迭代式（零遞迴爆棧）。
- **效能底線**：所有微互動與動效維持 $O(1)$ 時間／空間，零演算法重算。
- **雙語同步**：修改 `src/shell/i18n.ts` 時中英文鍵集合必須 100% 一致（Vitest 自動驗證）。
- **發版同步與 Release Log 鐵律**：凡升版前必先讀取 `RELEASE_GUIDE.md`，同步 6 處版本與日誌（`npm run verify` 自動把關），推送 `main`（更新網頁）與 `v*` 標籤（打包全平台安裝包），並**於回覆中直接提供可複製貼上至 GitHub Releases 的精簡 Release Log**。
- **隱私規範**：嚴禁寫入本機絕對路徑、真實姓名或私密資訊。

---

## 4. 下一步優先目標（新聊天室直接從這裡接續）
1. **畫布演算法進階動效（下一階段重點）**：
   - ✅ 圖論「流光脈衝邊」已完成（見第 5 節）；尚未做：樹狀圖走訪脈衝邊（需先確認樹狀圖是否有「活動邊」概念）。
   - 節點新增／改值「物理彈出與數字平滑滾動」（嚴守 $O(1)$ GPU 合成層）。
2. **其他待復盤項目**：詳見 `IDEAS_BACKLOG.md`（與設定中心內的「開發人員選項 → UI Craft Lab」）。

---

## 5. 近期進度紀錄（尚未發版，未升版號）
- **已完成並提交（`c8267e0`、`6e70134` 已在 `origin/main`；`16a653d` 與本次交接更新尚未推送）**：
  - `c8267e0` 圖論流光脈衝邊：`GraphCanvas.tsx` 僅在 `step.activeEdgeId` 對應邊疊一條 `.edge-pulse`（`index.css`，`stroke-dashoffset` 動畫、速度綁 `--anim-duration`、納入 `prefers-reduced-motion`），$O(1)$。**尚未在瀏覽器實機目視**，請 `npm run dev -- --port 5180` 檢查。
  - `6e70134` 自由樹核心層去時鐘：`nextFreeTreeId` 取代 `Date.now()`，結果確定且不衝突（UI 層與圖論 UI 仍有 `Date.now()` 產生 ID，屬 UI 層、暫不處理）。
  - `16a653d` 補 `connectFreeTreeParent`（自連、成環、未知 ID）單元測試。
- **現有程式碼審查結論**：`logic/` 層無 React/DOM 依賴、無遞迴；畫布 render 路徑已用 `useMemo`／`Map`，無明顯熱點，勿為優化而優化。
- **自動寫碼工具（CBS Nova Studio）狀態：尚未跑通，已記為待辦**：
  - 根目錄有 `optimize.toml`（`geminiApi`）與 `optimize-cli.toml`（`provider = "cli"`，`command = "agy"`），**皆為未追蹤檔案**；`.cbs-runs/` 為引擎歷史，建議加入 `.gitignore`。
  - 連續 3 次 `cbs-app run optimize.toml` 皆因引擎執行環境讀不到 `GEMINI_API_KEY` 於第 1 輪失敗（已安全回滾、無殘留分支）；`agy` 亦不在 `PATH`。
  - 對策與後續見引擎專案 `STUDIO_IDEAS.md` 第 3、4 點與 `IDEAS_BACKLOG.md` 最後一列；**不要**嘗試讀取或傳遞金鑰內容。
  - 在跑通前，優化一律手動小步進行，並以 `npm run verify` + `npm run build` 把關。
- **注意**：未修改 `GEMINI.md`；近期提交作者已核對為公開代號 + GitHub noreply 信箱。
