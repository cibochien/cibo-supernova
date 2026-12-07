# Cibo Supernova (`cbs-nova-tree`) — 跨模型開發交接摘要 (`HANDOFF.md`)

> 最後更新：2026-12-08  
> 適用對象：任何接手開發的 AI 模型（Claude / Gemini / Codex）與開發者。  
> **開工必讀**：請先閱讀 `GEMINI.md`、`FRONTEND_NOTES.md` 與 `UI_DESIGN_REFERENCES.md`。

---

## 1. 目前專案狀態與驗證基線
- **版本**：`v0.3.3`（Vite + React 18 + TypeScript + Tailwind CSS + Vitest + Tauri）
- **驗證指令**：`npm run verify`（`tsc --noEmit && eslint . && vitest run`）
- **目前測試基線**：**24 個測試檔 / 100 項測試全數通過**，TypeScript 與 ESLint（含模組隔間鎖）零警告。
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
   - 頂部右側新增 `?` 入口，內含五大分頁（30 秒上手 / 樹狀圖與鏈結 / 圖論 / 自由一般樹 / 多視窗與快捷鍵）與 `localStorage` 持久化的「新手懸停提示」開關。
   - 開啟時僅於精選進階按鍵（多視窗、純淨預覽、同時播放、框選/平移、自動整理）懸停浮現微提示卡，關閉時零額外 DOM 負擔，絕不與畫布節點微互動衝突。
6. **UI 改善參考資料庫**：已整理存檔於 `UI_DESIGN_REFERENCES.md`。

---

## 3. 關鍵架構約束（接手模型務必遵守）
- **嚴格分層**：`src/tools/*/logic/` 禁止 import React/DOM，ESLint 隔間鎖會自動檢查；樹與圖演算法全面採迭代式（零遞迴爆棧）。
- **效能底線**：所有微互動與動效維持 $O(1)$ 時間／空間，零演算法重算。
- **雙語同步**：修改 `src/shell/i18n.ts` 時中英文鍵集合必須 100% 一致（Vitest 自動驗證）。
- **隱私規範**：嚴禁寫入本機絕對路徑、真實姓名或私密資訊。

---

## 4. 下一步優先目標（新聊天室直接從這裡接續）
1. **進階動畫與觸覺音效研究（最高優先）**：
   - 依 `UI_DESIGN_REFERENCES.md` 研究與導入高質感微互動、物理彈簧過渡（CSS Spring / Cubic Bezier）與 Multi-sampled 觸覺音效（Web Audio API 隨機微調音高 $\pm 3\%$，嚴守 $O(1)$ 時間／空間複雜度）。
2. **其他待復盤項目**：詳見 `IDEAS_BACKLOG.md`。
