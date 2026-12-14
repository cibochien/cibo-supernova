# CBS Nova Tree — 4 階段架構重構藍圖 (`REFACTOR_ROADMAP.md`)

> **狀態**：`[進行中 — Phase 1、2、4(契約) 完成；Phase 3 進行中]`（2026-12-13 更新）
> **使用方式**：在 `cbs-nova-tree` 工作區開新對話，指定執行其中一個階段（例如「讀 `REFACTOR_ROADMAP.md` 執行 Phase 1」），每階段獨立驗證後再進下一階段。

---

## Phase 1：強化靜態治理規範（`GEMINI.md` ＋ `eslint.config.js`）✅ 已完成
**目標**：防止未來開發再度產生巨型單檔元件（God Components）或破壞架構邊界。
- 保留 `GEMINI.md`、`docs/ENGINEERING_PLAYBOOK.md`、`eslint.config.js` 所有既有規範，僅做增量強化。
- 在 `GEMINI.md` 新增「檔案體積與模組拆分硬性指標」：
  - 單一 React UI 元件檔（`.tsx`）不得超過 350 行；超過時抽離 `use*.ts` Hook 或拆分為獨立子元件。
  - 單一純邏輯檔（`.ts`）不得超過 400 行；超過時按職責拆分模組。
  - `src/tools/*/ui/` 嚴禁直接實作演算法細節（樹旋轉、圖遍歷、Heap 調整等），僅能呼叫 `logic/` 匯出的純函式或狀態機。
  - 新功能或重構完成後，依序通過 `npx tsc --noEmit`、`npm run lint`、`npx vitest run`。
- 在 `eslint.config.js` 以 `warn` 層級加入 `max-lines`（`max: 400`, `skipBlankLines: true`, `skipComments: true`）與 `max-lines-per-function`，標記技術債但不阻斷現有建置。
- **驗收**：`npm run lint` 正確標示超標檔案（如 `ToolboxShell.tsx`、`FreeTreeTool.tsx`）；`npx tsc --noEmit` 零錯誤。

---

## Phase 2：`ToolboxShell.tsx` 純結構重構（Pure Refactoring）✅ 已完成
**目標**：拆解 `src/shell/ToolboxShell.tsx` 為高內聚、低耦合子模組，100% 維持既有功能、CSS class、DOM 結構、i18n 鍵值與快捷鍵行為。
- 動手前先完整讀取 `ToolboxShell.tsx` 與其依賴（`workspacePane.tsx`、`preferences.tsx`、`usePlaybackShortcuts.ts`、各 Modal），先輸出「狀態與 Props 對應清單」再寫入。
- 拆分為獨立檔案（放在 `src/shell/` 或 `src/shell/shell-parts/`）：
  - `useWorkspaceLayout.ts`：多窗格分割、窗格工具指派、重置與版面持久化狀態。
  - `useShellModals.ts`：集中管理 Settings、HelpManual、ExportStudio、ButtonLab 等 Modal 開關與觸發介面。
  - `ShellTopBar.tsx`（視需要加 `ShellSidebar.tsx` / `PaneContainer.tsx`）：純展示／受控子元件。
- 重構後 `ToolboxShell.tsx` 僅作頂層組裝器，總行數 **≤ 250 行**；全程通過 TS Strict Mode，嚴禁 `any` 或 `@ts-ignore`。
- **驗收**：`npx tsc --noEmit`、`npm run lint`、`npx vitest run`、`npm run build` 全數通過。

---

## Phase 3：三大視覺化工具 UI 瘦身 ＋ 共用視口 Hook（分階段 A → B → C）
**目標**：一次重構一個工具、每階段獨立驗證，嚴禁修改 `src/tools/*/logic/` 的任何演算法與輸出。
- **階段 A**：`src/tools/tree-visualizer/ui/TreeVisualizerTool.tsx`、`TreeCanvas.tsx`、`LinkedListView.tsx`
- **階段 B**：`src/tools/free-tree/ui/FreeTreeTool.tsx`
- **階段 C**：`src/tools/graph-visualizer/ui/GraphVisualizerTool.tsx`、`GraphCanvas.tsx`
- 抽離共用 `src/shell/useCanvasViewport.ts`（Pan / Zoom / Reset View / 觸控手勢；若有工具專屬差異以參數保留原手感）。
- 超過 350 行的 `*Tool.tsx` / `*View.tsx`：抽離狀態與 Undo/Redo 至 `use*State.ts`，將 SVG 節點／連線拆分為純渲染層（`*NodeLayer.tsx`、`*EdgeLayer.tsx`）。
- **驗收**：每階段完成即跑 `npx tsc --noEmit` 與 `npx vitest run`；所有 `.tsx` **< 350 行**且無循環依賴。

---

## Phase 4：測試按功能模組重組 ＋ TS / Rust 邊界契約固化
**第一部分：測試重組**
- 盤點 `src/tools/tree-visualizer/logic/__tests__/phase2.test.ts` ～ `phase8e.test.ts` 所有 `describe` / `it` 並統計總測試數。
- 按原始碼模組重新歸檔（`bstMutate.test.ts`、`heap.test.ts`、`generalTree.test.ts`、`linkedList.test.ts`、`classifier.test.ts`、`parser.test.ts`、`playbackMachine.test.ts` 等），保留 `nodeDirectMutate.test.ts` 與 `tree.test.ts` 合理案例。
- 嚴禁刪除或弱化任何 `expect`，重組後總通過測試數 **≥ 重組前**。

**第二部分：TS / Rust 邊界契約**
- 比對 `src-tauri/src/tree_core.rs`、`src-tauri/src/lib.rs`、`src/shell/nativeBridge.ts` 與 `src/tools/tree-visualizer/logic/types.ts`。
- 在 `src/shell/nativeBridge.ts` 建立環境偵測與優雅降級（純瀏覽器／PWA 自動無縫切換至 TS 本地實作，嚴禁拋出未捕獲 Tauri IPC 例外）。
- 在 `GEMINI.md` 或 `docs/ARCHITECTURE_BOUNDARY.md` 記錄 Rust/TS 分工與 JSON 序列化欄位對照表。
- **驗收**：`npx vitest run --reporter=verbose`（總數一致且 100% 通過）、`cargo check --manifest-path src-tauri/Cargo.toml`、`npx tsc --noEmit`、`npm run build`。
