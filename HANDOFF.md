# Cibo Supernova (`cbs-nova-tree`) — 跨模型開發交接摘要 (`HANDOFF.md`)

> 最後更新：2026-12-31  
> 適用對象：任何接手開發的 AI 模型（Gemini Neon / Carbon / Claude / Codex）與開發者。  
> **開工必讀**：請先閱讀 `GEMINI.md`（唯讀保護）、`FRONTEND_NOTES.md`、`docs/OPS_SAFETY.md`、`docs/USER_PROMPTS_LOG.md`（使用者原汁原味提示詞與構想紀錄）；凡發版前必讀 `RELEASE_GUIDE.md`。

---

## 0. 最新進度快照（2026-12-31｜`v0.9.1` 封板準備｜分支 `feat/v0.9.1-polish`）
- **目前分支狀態**：`feat/v0.9.1-polish`（已完成 `v0.9.1` 全部 4 項優化、同步 6 處版號與日誌至 `v0.9.1`、通過 `npm run audit:deep` 全綠與脫敏掃描，待使用者目測確認並說「准推」後再提交、合併 `main` 並推送 `main` 與 `v0.9.1` Tag）
- **最新總驗證基線（`npm run audit:deep` 全綠）**：
  - `npm run verify`：**43 個測試檔 / 194 項前端測試全數通過**，`tsc --noEmit` 0 errors，`eslint .` 0 errors（零架構 Drift、`src/index.css` 凍結、零 `!important` 新增）。
  - `npm run audit:deadcode`（`knip`）：**0 issues**。
  - `npm run build`：生產建置通過（`index` 主包 354.22 kB / 108.86 kB gzip，`CodeTutorialTool` 32.98 kB，`GraphVisualizerTool` 121.82 kB，`HelpManualModal` 83.45 kB）。
  - `npm run verify:rust`：`cargo clippy --all-targets -- -D warnings` 0 warnings，**5 項 Rust 單元測試全數通過**。
- **本輪已完成項目**：
  1. **圖論模組升級 Wave 1（Phase 0 拆檔 + 缺口演算法）**：拆解 `algorithms.ts` 與 `GraphVisualizerTool.tsx`；實作 Sollin (Borůvka) MST、AOV 拓撲排序、AOE 關鍵路徑 (CPM)、連通性與分支度（無向 CC + 迭代 Tarjan SCC）；4 類分組選擇器；按需獨立 SVG 疊層 `GraphAnalysisOverlay.tsx`。
  2. **圖論模組升級 Wave 2（課本級表示法 + 考試步驟表 + Horowitz Presets）**：加權相鄰矩陣（對角 `0`、無邊 `∞`、列行總合）、加權相鄰串列、壓縮一維陣列（`n + 2e + 1` / `n + e + 1`）；Dijkstra 逐回合距離表、Prim 候選／選取邊表、Kruskal 藍加／紅拒表＋畫布紅色虛線；4 組 Horowitz Ch.6 經典預設圖。
  3. **圖論模組升級 Wave 3（手機版 RWD + UI 精簡美化）**：移除重複標題、模擬頁記法生圖預設收合、手機 2 欄 RWD、手機版側邊欄改浮動迷你膠囊＋展開遮罩、`G=(V,E)` 折疊列、畫布 `touch-none`。
  4. **實機演示 Bug 修復 + 智慧懶啟動**：修掉 `tree-tab-input` → `tree-tab-build` 錯字（根治劇本 4 跳步與劇本 1 未重整畫布）、`handleApplyText` 清除殘留 `mutationResult`、劇本 1 插入間隔放寬至 `2600ms`、劇本 5 自由樹實作真實 `drag-connect` 拖曳拉線；非 Lite 模式閒置背景預載核心工具 Chunk。
  5. **全新「程式教學」頁面（`src/tools/code-tutorial/`）**：註冊於 `registry.ts` 之 `應用層面模擬` 正前方，內建 5 個新手資料結構範本（二元樹走訪、BST、Stack/Queue、鏈結串列、圖 BFS）、Web Worker 隔離即時執行（1500ms 逾時防死循環）、C/Python 課本語法對照、一鍵複製「請教 AI 導師」提示詞（零 API 消耗）。
  6. **原汁原味提示詞紀錄檔**：建立 `docs/USER_PROMPTS_LOG.md`，一字不改記錄使用者每一輪原始構想與回饋（供專題繳交檔案用）。

### 下一輪待辦清單（來自 2026-12-30 使用者親自實測回饋）
> 完整原文見 `docs/USER_PROMPTS_LOG.md`。以下按優先級分組，供新聊天室／切換模型後直接接續：
- **已完成（本輪 7% 衝刺收尾，待 commit 或由下一輪一併提交）**：
  - ✅ **實機演示節奏放慢**：`LiveAutoDemoOverlay.tsx` 整體推進速率降為 `0.72x`（約 `1.39x` 舒緩時間），飛行／按壓／拖曳拉線皆同步放慢，零增行。
  - ✅ **手機 App Icon + Chrome PWA 優化 + 瀏覽器標籤同步**：自 `src-tauri/icons/icon.png` 產出 `public/icons/apple-touch-icon.png` (180)、`icon-192.png`、`icon-512.png`，更新 `index.html`、`public/manifest.webmanifest`（`display_override` + 192/512 maskable icons）與 `public/sw.js`（預快取補齊 PNG icons，維持 `cibo-supernova-v0.8.0` 版號同步），並於 `useToolboxShellController.ts` 動態更新 `document.title`（含目前工具名與版號）及 `<meta id="cbs-theme-color">` 隨深淺色變色。
  - ✅ **樹狀圖 `InputPanel` 檔案匯入併入隨機產資同排**：`InputPanel.tsx` 將「檔案匯入」縮短為 `📂 匯入` 按鈕並與「隨機產生測資」併排，減少垂直佔用。

- ✅ **軟體圖示改為「彗星 Supernova」（2026-12-31）**：新增 `branding/`（`app-icon.svg` 圓角版／`app-icon-fullbleed.svg` 滿版無透明／`app-icon-maskable.svg` 安全區 80%，各附 1024 PNG）。以 `npx tauri icon branding/app-icon.png` 重產 `src-tauri/icons/*`（macOS `.icns`／Windows `.ico`／Linux PNG／Android mipmap）；iOS `AppIcon-*` 改用滿版無 alpha 版縮圖；Android adaptive 背景色改 `#1E1B4B`；PWA 同步更新 `public/icon.svg`、`public/icons/*`（`apple-touch-icon` 滿版、`icon-512-maskable` 獨立宣告）、`manifest.webmanifest`、`sw.js`。**品牌定義**：鯨魚 Logo（`public/cibo-whale-seal.jpg`）＝「工作室 CBS nova」專屬標誌，保留於設定頁鋼印；彗星 Supernova＝「軟體」圖示，兩者分工不混用。重產圖示流程：Chrome headless 將 SVG 轉 1024 PNG → `tauri icon`。
- ✅ **邏輯層壓力測試**：`src/shell/__tests__/stressLogic.test.ts`（5000 節點四形狀樹＋400 節點八種圖演算法，3s 預算、無爆棧）。
- ✅ **UI 層壓力測試（本機 Headless Chrome CDP，2026-12-31）**：實測 `http://localhost:5180/`（新彗星 Supernova 圖示載入、300 筆測資套用、五大工具連切、四大風格 × 深淺色切換、多工窗格切換），全程 `pageErrors: []`、`consoleErrors: []`（零錯誤通過）。
- ⏸️ **液態玻璃節點貼圖偏移／畫布架構**：Chromium 實測無偏移；使用者確認「現在效果很好、先不動」，維持現有 SVG + `foreignObject` 架構暫不更動。

- ✅ **電腦版 vs 手機版差異化排版與間隔（2026-12-31）**：強化 `InputPanel.tsx`（電腦版左右分隔線與 `lg:gap-6`）、`GraphToolbarHeader.tsx`、`GraphSimulatePanel.tsx`（電腦版分組垂直分隔線與 `lg:gap-4`，手機維持 2 欄精簡 RWD）、`GraphEditPanel.tsx` 與 `CodeTutorialTool.tsx` 視覺間隔。
- ✅ **「程式教學」強化 C 語言主要架構說明（2026-12-31）**：新增 `src/tools/code-tutorial/logic/cArchitectureGuides.ts` 與 `src/tools/code-tutorial/ui/CArchitectureCard.tsx`，5 大單元皆附三步驟 C 架構卡片（`struct` 定義 → `malloc`/指標配置 → 遞迴/迴圈骨架）與完整註解骨架。
- ✅ **分類式教學動畫系統＋6 支新工具劇本（2026-12-31）**：保留原有 8 支劇本，新增 `liveDemoNewScenarios.ts`（圖論×2、程式教學×2、應用模擬×2，共 14 支）與 `LiveDemoCatalogPanel.tsx`（類多工分頁的工具分類切換按鈕），並擴充 `setReactControlledInputValue` / `LiveAutoDemoOverlay.tsx` 支援 `<select>` 互動。
- ✅ **專題錄影腳本（2026-12-31）**：新增 `docs/DEMO_VIDEO_SCRIPT.md`，涵蓋 5 分鐘分段口播、作者原創設計巧思（含 2 分割各留工具列操作導向 vs 4 分割單一主控台檢視導向）與口試 Q&A 速查表。

#### 發版紀錄（`v0.9.0` 已封板發佈）
- ✅ **2026-12-31**：`feat/graph-module-upgrade` 已合併至 `main`（`932db6b`），並完成 `v0.9.0` 標籤推送與健康快照對齊。

### v0.9.1 已完成清單（分支 `feat/v0.9.1-polish`，待使用者目測後「准推」）
1. ✅ **修復樹狀圖節點長按齒輪貼圖重疊**：將 `TreeCanvas.tsx`、`LcrsView.tsx`、`FreeTreeTool.tsx`、`GraphNodeLayer.tsx` 的長按蓄力外環（`NodeLongPressRing`）與懸停外環（`SwissHoverGearRing`／`GeistHoverDodecagonRing`／`AppleLiquidRipple`）改為互斥渲染，根治長按時正反齒輪／星環同時重疊。
2. ✅ **實機演示中斷／退出補回「繼續學習」按鈕**：`LiveAutoDemoOverlay.tsx` 抽出 `exitDemoWithReturn`，在按下「退出動畫 (ESC)」、按 `ESC` 或點擊畫面離開時皆收合上方工具面板並跳出「✨ 跳回繼續學習」按鈕。
3. ✅ **多工視窗「一般樹轉二元樹」上方 Bar 可收合且預設收合**：`LcrsView.tsx` 頂部控制列改為單行精簡折疊列且預設收合（`isBarExpanded = false`），保留階段名稱與快速播放／單步控制（相容 `lcrs-convert` 實機演示），展開即顯示完整功能（零功能刪減）。
4. ✅ **更新「所有功能」頁面**：更新 `AllFeaturesPanel.tsx`、`featureCatalogData.ts`、`featureCatalogExtra.ts` 與 `FeatureOpDiagram.tsx`，新增「程式教學」分類與 5 張新卡，補齊 `v0.9.0`～`v0.9.1` 全部新工具與功能說明。

### [已驗證死胡同 / Dead Ends]
- Standard Sandbox 內執行 `git add` / `git commit` 會因 `.git/index.lock` 權限失敗 → 僅針對 `git` 寫入指令使用 `BypassSandbox: true`，其餘 `npm run verify` / `audit:deep` / `dev` 皆可在標準沙盒完成。
- 每次新增 `src/tools/<new-tool>/` 必須同步於 `src/logic/dev-inspector/architectureRegistry.ts` 登記，否則 `driftAndReport.test.ts` 會正確攔截為 `UNTRACKED` drift。

---

## 1. 歷史專案狀態與驗證基線（v0.7.2 存檔）
- **版本**：`v0.7.2` + 雙軌防污染守門升級（Vite + React 18 + TypeScript + Tailwind CSS + Vitest + Knip + Tauri）
- **驗證指令**：
  - 日常前端閘門：`npm run verify`（`verify:hygiene && verify:ratchet && tsc --noEmit && eslint . && vitest run`）
  - 死碼與孤兒檔掃描：`npm run audit:deadcode`（`knip`，0 issues）
  - Rust 閘門：`npm run verify:rust`（`cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings && cargo test --manifest-path src-tauri/Cargo.toml`）
  - 發版前總驗證閘門：`npm run audit:deep`（`verify && audit:deadcode && build && verify:rust`）
- **目前測試與棘輪基線**：
  - `npm run verify`：**37 個測試檔 / 157 項前端測試全數通過**，`tsc --noEmit` 零錯誤，`eslint .` 0 errors（零架構 Drift）。
  - `npm run verify:ratchet`（`scripts/audit-ratchet.mjs` + `.cbs-audit-baseline.json`）：P0 零容忍、四檔版號（`package.json` / `tauri.conf.json` / `Cargo.toml` / `Cargo.lock`）一致、`src/index.css` 上限 **2,256 行**、無 `@layer` 之 `!important` 上限 **68 條**。
  - `npm run audit:deadcode`（`knip.json`）：**0 unused files / 0 unused exports**（兩支孤兒檔 `CanvasExportPill.tsx` 與 `exportSvg.ts` 已刪除）。
  - `npm run verify:rust`：`cargo clippy --all-targets -- -D warnings` 零警告，**5 項 Rust 單元測試全數通過**。
  - `npm run build`：生產建置通過。
- **開發伺服器**：本機試玩可用 `npm run dev -- --port 5180`（避免與舊版快取或預設 `5173` 衝突）。

---

## 2. 本階段已完成進度（已分批整理提交至 `main`）

### A. 架構重構主線（對應 `REFACTOR_ROADMAP.md`）
- **Phase 1（靜態治理）**：已強化 `GEMINI.md` 檔案體積指標，並於 `eslint.config.js` 加入 `max-lines` / `max-lines-per-function` 警示。
- **Phase 2（`ToolboxShell` 純結構重構）**：`src/shell/ToolboxShell.tsx` 拆解為 `src/shell/shell-parts/` 子模組，主殼層降至 221 行。
- **Phase 3（共用視口與圖論畫布拆解）**：抽離共用 `src/shell/useCanvasViewport.ts`，並將 `GraphCanvas.tsx` 拆出 `GraphNodeLayer.tsx` 與 `GraphEdgeLayer.tsx`。
- **Phase 4（TS / Rust 邊界契約）**：建立 `docs/ARCHITECTURE_BOUNDARY.md`，於 `src/shell/nativeBridge.ts` 實作 `isNativeTauriRuntime` 環境偵測與純瀏覽器優雅降級。

### B. 規範與防護升級
- 重整精簡 `GEMINI.md`（約束優先級置頂、反過度自信與 `UNKNOWN`、資料優先／Union 狀態機／純函式 ≤ 60 行、中大型改動兩段式閘門、3 次熔斷輸出根因＋2 選項、工具輸出截斷紀律、外殼冪等性、Rust 測試路徑豁免、作用域標籤、對齊 `npm run verify` / `npm run verify:rust` 與 `docs/OPS_SAFETY.md` 按需索引）。
- 新建 `docs/OPS_SAFETY.md`（收納六大系統安全護欄與 `_inbox/` 非 ASCII 副本納管規範）。
- 精簡 `FRONTEND_NOTES.md`（去重、視埠換算公式改為純 TS、標註 `[僅圖論／視覺化專案適用]`）。
- 新增 `src-tauri/clippy.toml`（測試路徑豁免 `unwrap` / `expect` / `panic`）。
- 修正 `.gitignore`（於 `.env.*` 之後補 `!.env.example`，並納管 `.cbs-runs/`、`_inbox/`）。

### C. 12 項產品與互動體驗升級（2026-12-13，尚未 commit）
- **`#1` 跨工具複製貼上**：新增 `src/shell/treeClipboard.ts`，支援「自由一般樹」複製並一鍵「貼上自由樹」至「一般樹轉二元樹（LCRS）」。
- **`#2` 下載中心 OS Logo ＋ 手機防擠壓**：`InstallCenterModal.tsx` 加入 macOS / Windows / Linux / Android（經典小人）/ iOS / PWA 向量 Logo；`ShellTopBar.tsx` 手機單列橫向滑動、`CanvasZoomBar.tsx` 縮減手機邊距。
- **`#3` 全主題 macOS 27 液態玻璃**：強化 `src/index.css` `.liquid-glass` 光學折射，並將液態玻璃延伸套用至全主題的頂部列、側欄、工具面板與跳窗（含手機斷點降模糊）。
- **`#4` 左下角畫布資訊可收合**：新增共用 `CanvasLegendBox.tsx`（全站 5 畫布同步），收合後脈動點亮右上角 `?` 按鈕，並於 `HelpManualModal.tsx` 新增「畫布左下資訊：開／關」。
- **`#5` 音效與速度改版**：`PlaybackBar.tsx` 升級為 `liquid-glass-soft` 膠囊、靜音紅字、點擊倍速重設為 `1x`（`DEFAULT_SPEED_MS = 550`），經典主題保留 emoji。
- **`#6` ＋ `#12` 共用長按清空**：新增 `src/shell/HoldToClearButton.tsx`，統一套用至樹狀圖、自由一般樹與圖論（頂部常駐＋編輯分頁）。
- **`#7` 鏈結串列亮橘色修復**：`LinkedListView.tsx` 二元樹指標與單向鏈結串列的指標圓點／箭頭皆同步懸停琥珀橘路徑高亮。
- **`#9` 播放列條件顯示 ＋ 液態玻璃懸浮鍵**：新增 `src/shell/FloatingPlayPausePill.tsx`，僅於走訪／模擬頁籤顯示完整 `PlaybackBar`，播放中離開時自動顯示液態玻璃懸浮播放／暫停膠囊。
- **`#10` 圖論拉線接點**：`GraphNodeLayer.tsx` / `GraphCanvas.tsx` 新增 Hover 左下 `↗` 連線把手（與節點拖曳隔離，防自環與重複邊）。
- **`#11` 不合理操作規則定義卡**：新增 `src/shell/RuleViolationBanner.tsx`，接入樹狀圖／圖論／自由樹，提供「錯在哪？看規則定義」展開公式與白話說明。
- **`#8`**：BST / Heap 維持在樹狀圖內不拆獨立工具（已確認暫不做）。

### D. Apple 液態玻璃節點、主題過場、PWA 視口鎖定、品牌鋼印與圖論課本記法（2026-12-13，尚未 commit）
- **開發人員隔離沙盒**：新增 `NodeLabModal.tsx`（液態玻璃節點＋不規則水波紋＋亮綠長按讀秒圈）與 `ThemeLabModal.tsx`（5 種黑白切換過場沙盒）；三個沙盒皆支援「← 返回設定」，且已拔除 `ButtonLabModal` 修改主程式設定的權限；「系統設定」每次開啟時開發人員選項預設收合。
- **Apple 主題專屬節點體驗（`TreeCanvas.tsx`）**：套用 `.apple-glass-node` 真實折射液態玻璃、柔和磁吸連動追蹤光（含 iPad `onPointerUp`/`onPointerCancel` 歸位防卡住）、雙週期有機不規則水波紋擴散（$O(1)$ 時間／空間）、亮綠長按讀秒圈、深色模式白字，並移除根節點多餘外層橘圈。
- **主題切換過場與液態玻璃深淺拉桿**：Apple 主題切換深淺色改為 `600ms` 對角流光掃描；其餘主題改為 `600ms`「由上往下染黑／由下往上帶日出金黃晨光亮白」；「系統設定」內深淺切換同步連動過場，並新增單一 `--glass-depth` 拉桿（預設 `78%`）統管全站 `.liquid-glass` 與 `.liquid-glass-soft`（修正淺色模式白霧背景）。
- **新增／編輯節點彈性縮放彈出**：`TreeCanvas.tsx` 與 `FreeTreeTool.tsx` 浮動輸入框套用 `.animate-node-prompt-pop`（`420ms`）與 `.liquid-glass`。
- **平板 PWA 視口固定與自動公開 Release**：`index.html` + `src/index.css` 鎖定 `position: fixed; inset: 0; height: 100dvh; overscroll-behavior: none;`；`.github/workflows/release.yml` 於 Android APK 上傳完畢後自動將 Draft Release 轉為 `draft: false` 防止下載 404。
- **品牌鋼印與版權列**：`public/cibo-whale-seal.jpg` 搭配 `SettingsModal.tsx` 永遠固定最下方的 `cibo / @CBS nova` 鋼印與版權列。
- **圖論課本記法（`(v, a)` / `<v, a>`）**：新增純邏輯 `src/tools/graph-visualizer/logic/edgeNotation.ts`（含 4 項 Vitest 測試），於 `GraphStructurePanel.tsx` 顯示 $V$ / $E$ 集合，並於 `GraphVisualizerTool.tsx` 新增課本記法文字輸入一鍵生圖。

### E. 長按清空統一、Apple 液態玻璃全視圖同步與主題彩蛋（2026-12-13，尚未 commit）
- **長按清空鍵位置統一**：`HoldToClearButton.tsx` 新增 `variant="pill"`；樹狀圖（`TreeVisualizerTool.tsx`）、自由一般樹（`FreeTreeTool.tsx`）與圖論（`GraphVisualizerTool.tsx`）皆統一收斂至頂部列右側計數標籤旁，移除 `InputPanel.tsx` 與圖論編輯分頁的重複擺放。
- **Apple 液態玻璃節點全視圖同步**：抽離共用 `src/shell/AppleGlassNodeEffects.tsx`（`AppleGlassNodeOrb`、`AppleLiquidRipple`、`NodeLongPressRing`），同步套用至 `TreeCanvas.tsx`、`FreeTreeTool.tsx`、`GraphNodeLayer.tsx`、`LcrsView.tsx` 與 `LinkedListView.tsx`（含二元樹指標盒與單向鏈結串列）。
- **各主題專屬 $O(1)$ 實用彩蛋與 Supernova 鯨魚降臨**：新增 `src/shell/supernovaEvents.ts`、`src/shell/SupernovaWhaleOverlay.tsx`、`src/shell/CommandPaletteModal.tsx` 與 `src/shell/ThemeDelightOverlay.tsx`：
  - **🐋 Supernova 鯨魚（連點 5 下 `cibo` 鋼印或 `⌘K` 召喚）**：大型紫藍超新星鯨魚虛影搭配 Web Audio 原生合成低鳴 `playWhaleSong`、48 顆紫藍星海＋大型十字星芒＋5 道流星橫越螢幕，並於中段觸發全站 5 大畫布自動 `fitToView`（自由樹同步自動整理排版）。
  - **⌨️ Linear Geist**：支援全域 `⌘K` / `Ctrl+K` 與點擊底部終端 HUD 開啟極速指令列（切換工具、分割視窗、主題、深淺色、匯出與召喚鯨魚）。
  - **⚙️ Swiss 工業**：頂部游標刻度＋底部棘輪齒輪點擊步進 45° 切換全站動畫倍速（`0.5x → 1.0x → 1.5x → 2.0x → 3.0x`）。
  - **📐 經典 Slate**：工程製圖點陣紙感＋底部「講義白紙」高對比純白截圖模式切換（`data-exam-paper="true"`）。
- **二元樹 NLR／層級分類著色、節點微互動與 5 組 GPU 過場動畫**：
  - `traversal.ts`（含 7 項 `traversalRole.test.ts`）計算每個節點 `N`/`L`/`R` 角色、深度、巢狀括號（方案 A）、子樹焦點（方案 B）與動態聚焦子樹（方案 C）；`TraversalPanel.tsx` 新增「NLR 分類著色／層級著色」與「🎯 動態聚焦子樹」開關，序列節點皆可點擊聚焦並同步著色與外部淡化至 `TreeCanvas` 與 `LinkedListView`。
- **開發人員選項「樹狀結構效能對比與模擬沙盒」（Phase 1 & 2）**：
  - Phase 1 純邏輯隔離層（`src/logic/sandbox/`，已掛載 `eslint.config.js` 隔間鎖）：`types.ts`、`registry.ts`、`iterativeTrees.ts`、`compareStructures.ts`（`Array` vs `BST` vs `AVL` 全迭代壓測＋`500ms`/`N≤5000` 熔斷＋`O/Ω/Θ` 嚴格區分）、`compareStorage.ts`（`2i+1` vs `Pointer-based`＋`h≤6` 防爆保護）、`__tests__/sandboxEngines.test.ts`（5 項）。
  - Phase 2 三大眾化實戰模擬引擎（`src/logic/sandbox/engines/`）：`trieAutocomplete.ts`（Trie vs Array Scan，Unicode/Emoji 碼點安全＋萬筆壓測）、`huffmanCodec.ts`（Huffman vs 8-bit 固定編碼，單一字元 `"aaaaa"` 特例、純資料 vs 含碼表標頭壓縮率與 100% 還原驗證）、`leaderboardTree.ts`（迭代 AVL `(score desc, id asc)` 同分並列＋Top-K／區間查詢＋Zero-drift 基準比對），搭配 `__tests__/phase2Engines.test.ts`（5 項）。
  - 隔離 UI（`src/ui/sandbox/`）：`TreePerfSandboxModal.tsx`、`ComplexityBadge.tsx`、`MetricsComparisonPanel.tsx`、`CompareStructuresView.tsx`、`CompareStorageView.tsx`、`AutocompleteSimView.tsx`、`HuffmanSimView.tsx`、`LeaderboardSimView.tsx`。
  - `AppleGlassNodeEffects.tsx`：暖橘色圓形／矩形波紋、懸停亮橘框、走訪已訪綠框＋綠底玻璃質感，以及懸停 5 秒後漸淡消失的「長按 2 秒可改資料」膠囊提示（並移除節點原生 `<title>` 數字彈窗）；`SettingsModal.tsx` 鋼印加上磁吸跟隨。
  - `src/index.css` 新增 5 組純 GPU $O(1)$ 過場動畫：視圖切換景深變形（`.cbs-view-morph-enter`）、多工分割視窗彈性展開（`.cbs-pane-spring-enter`）、走訪完成／搜尋命中雙環光脈（`.cbs-completion-wave`）、隨機產樹階層綻放（`.cbs-node-bloom`，`<= 60` 節點保護）與五大彈窗玻璃景深浮出（`.cbs-modal-backdrop-enter` / `.cbs-modal-sheet-enter`）。

### F. 沙盒概念橋接、架構監測面板、魔法書語言切換與第四工具「應用層面模擬」（2026-12-14，尚未 commit）
- **二元樹概念橋接契約與橫幅**：`types.ts`、`registry.ts` 新增 `BinaryTreeBridge`（`oneLineHook <= 35` 字）與「純二元樹 → 多叉延伸」排序；新增緊湊單行可摺疊 `BinaryTreeBridgeBanner.tsx`；`SandboxAcademicDrawer.tsx` 預設收合 `O / Ω / Θ` 進階原理卡片。
- **三大應用模擬升級**：
  - `sim-huffman`：新增 `utf8Bits`、`huffmanTreeLayout.ts` 迭代 SVG 排版（`K > 32` 降級）、預設範例與大字省空間結論卡。
  - `sim-leaderboard`：新增 `leaderboardHeap.ts`（Binary Min-Heap `O(N log K)` 第三對照組）、三方 Zero-drift 驗證、玩家 `±50` 即時調分與同分壓力測試。
  - `sim-autocomplete`：升級 Sorted Array Binary Search 對照、重複詞彙冪等、估算記憶體、K 叉分支 `+N` 折疊與日常生活詞庫。
- **系統架構與資料結構監測面板（Architecture Inspector）**：
  - 新增 `scripts/generate-lang-stats.mjs`（`npm run generate:lang-stats`）、`src/logic/dev-inspector/`（`langStatsCore.ts`、`architectureRegistry.ts`、`dsDictionary.ts`、`__tests__/devInspector.test.ts`）與 `src/ui/dev-inspector/`（純 SVG 圓餅圖 `LangPieChartSvg.tsx`、`InfoPopoverButton.tsx`、`DsDictionaryDrawer.tsx` 含「是否最優解」評估、`ArchitectureInspectorModal.tsx` 重點語意色徽章）。
- **極客指令列修復與魔法書中英切換特效**：修復 `CommandPaletteModal.tsx` 全局 `ESC` 關閉與極客主題不衝突快捷鍵（`/`、`Alt+1..4/T/E/H/S/L/W`）；新增 `LocaleMagicOverlay.tsx`（4 主題專屬字體與微量彩蛋點綴 + `playMagicBookLocaleSound` + `360ms` 文字過渡動畫）。
- **第四工具「應用層面模擬」**：新增 `src/tools/app-simulator/`（收錄無損壓縮與即時搜尋補全），註冊於 `src/tools/registry.ts` 與 `src/shell/i18n.ts`，支援將樹結構寫入共用 `treeClipboard` 並連動至二元樹（LCRS）／自由多叉樹。

### G. 系統監測開關對齊、開發者選項密碼鎖與應用模擬器一鍵自動渲染（2026-12-14）
- **系統監測面板開關對齊**：統一 `DevOptionsSection.tsx`（自 `SettingsModal.tsx` 抽離）清單水平對齊，保留天藍色外框與底色，消除內縮變窄與按鈕右緣偏移；`SettingsModal.tsx` 同步瘦身至 374 行。
- **開發者選項密碼鎖與過場動效**：新增 `src/shell/devLock.ts`（純 TS 加鹽＋2048 輪 SHA-256 拉伸雜湊＋常數時間比對＋`VITE_DEV_LOCK_HASH` 覆寫＋`sessionStorage` 分頁記憶，原始碼零明文密碼）、`src/shell/__tests__/devLock.test.ts`（WebCrypto FIPS 交叉驗證）與 `src/shell/DevOptionsSection.tsx`（SVG 鎖鉤彈開解鎖、上鎖扣合收合、錯誤左右搖晃與紅框提示）。
- **應用層面模擬一鍵自動渲染**：新增純邏輯 `src/tools/app-simulator/logic/extractSimTree.ts`（與 `extractSimTree.test.ts`）即時萃取使用者當前輸入產生的 Huffman 樹／Trie 樹；擴充 `src/shell/treeClipboard.ts` 待匯入佇列與 `cbs:tree-import-ready` 事件，串接 `TreeVisualizerTool.tsx`、`LcrsView.tsx` 與 `FreeTreeTool.tsx`，點擊一鍵即跳轉並自動渲染／排版置中。

### H. 架構監測與 AI 狀態報告面板、液態玻璃強化與懸浮暫停鍵收斂（2026-12-14）
- **架構監測與 AI 狀態報告面板**：新增 `vite/devInspectorPlugin.ts`（掛載 `vite.config.ts` / `vitest.config.ts`，開發模式 `550ms` debounce HMR、Build/Vitest 一次性快照隔離）、`driftDetector.ts`（頂層容器黑名單與雜訊過濾）、`aiReportGenerator.ts`（5 區塊脫敏 Markdown 報告，移除重複 `Canvas Metrics`）、`DriftWarningPill.tsx`、`AiReportDrawer.tsx` 與 `driftAndReport.test.ts`（5 項）。
- **液態玻璃拉桿強化與密碼提示詞**：`--glass-depth` 同步聯動 `blur(4px→34px)` 與飽和度，`SettingsModal.tsx` 新增彩色底紋即時玻璃預覽條與鋼印上方當前版本小字；`DevOptionsSection.tsx` 密碼錯誤 3 次顯示提示詞；`ShellTopBar.tsx` 與 `ShellSidebar.tsx` 集中顯示 `v{APP_VERSION}`；`InstallCenterModal.tsx` Linux Logo 換為經典企鵝（Tux）。
- **懸浮播放／暫停膠囊收斂**：`FloatingPlayPausePill.tsx` 回歸定點右下角（移除拖曳複雜度），僅於離開播放頁籤且播放中／暫停於中途顯示；切回播放頁籤時以 `190ms` 純 GPU 水滴動畫斜向左上吸入播放列；純淨預覽模式縮為低透明小圓點、滑鼠靠近展開。

### I. Phase 3+ 全平台打包優化、結構化錯誤碼與維運通道（2026-12-14）
- **全平台安裝與打包優化（`src-tauri/tauri.conf.json`）**：補齊 `copyright`、`category: "Education"`、中英文描述；設定 macOS `minimumSystemVersion: "10.15"` 與 DMG 視窗拖曳引導（`660×400`、`appPosition` → `applicationFolderPosition`）；設定 Windows NSIS `installMode: "currentUser"`（免管理員權限、克制式連動）、繁中／英文／簡中語系選擇與 `lzma` 壓縮；設定 Linux `.deb` `section: "education"`。
- **Rust Panic Hook 與脫敏診斷（`src-tauri/src/diagnostics.rs`、`src-tauri/src/lib.rs`）**：實作 `ErrorCode`（`CS-BOOT-001`、`CS-CORE-001`）、Unix/Windows 本機使用者路徑脫敏 `sanitize_diagnostic_text` 與全域 `install_panic_hook()`（正式路徑零 `unwrap`/`expect`/`panic`，附 2 項 Rust 單元測試）。
- **前端全域 ErrorBoundary 與脫敏回報通道（`src/shell/errorCodes.ts`、`src/shell/AppErrorBoundary.tsx`、`src/App.tsx`、`src/shell/SettingsModal.tsx`）**：統一錯誤碼字典（`CS-BOOT-*`、`CS-CORE-*`、`CS-UI-*`）、本機路徑／Email／Token 脫敏與 GitHub Issues 預填連結產生器（附 3 項 Vitest 測試）；於設定底部與救援畫面接入「排查手冊 ↗」與「問題回報 ↗」，並同步登記至 `architectureRegistry.ts` 維持 `DRIFT_WARNINGS: CLEAN`。
- **排查手冊與發版前隱私掃描**：新增 `docs/TROUBLESHOOTING.md`（涵蓋全平台未簽章引導、WebView2/FUSE 排查、錯誤碼速查與乾淨反安裝）；全倉本機路徑外洩掃描通過（零真實路徑外洩）。

### J. `v0.5.0` 後體驗優化與第二批進度（2026-12-15，工作區待確認後提交／同步）
- **三套可切換液態玻璃光學風格**（已推送至 `main` `7076da6`）：`preferences.tsx` 新增 `GlassStyle`（`apple` 原生液態 / `prism` 微色散水晶 / `minimal` 極簡柔霧），設定選單內可即時切換並於預覽條有感；移除設定面板內假白球手電筒光斑，改為 1px 邊框追光折射；圓形節點移除舊式 44% 白月牙改為 360° 菲涅爾亮環（**鏈結串列 `.apple-glass-node-rect` 保持原貌不動**）。
- **真隨機產樹與過渡動畫**（已推送至 `main` `7076da6`）：`generator.ts` 支援 `randomizeValues` Fisher-Yates 洗牌不重複整數；隨機產樹加入 `140ms` 舊樹抹除（`.cbs-tree-wipe-out`）→ 新樹階層綻放；單點 `+` 新增節點不觸發整棵樹重整。
- **本輪待提交優化（綠燈，尚未 commit）**：
  - 匯入檔案跳窗改用 `createPortal(..., document.body)` 修復被多工視窗裁切問題（`InputPanel.tsx`）。
  - 啟動歡迎導覽與黑畫面教學（`OnboardingTour.tsx`）：換成純線條書本／羅盤 SVG、白底黑字／黑底白字動態對比、第 1 步四大工具可點擊高亮；聚光燈暗幕改為單一全螢幕 SVG `<mask>` 並以 `useAnimatedSpotlightBox`（單一 `rAF` 插值）與高亮發光框像素級同步（修正 Safari/WKWebView 洞與框脫節）、移除卡片外殼 `key` 避免切步閃爍重建、大畫布步驟卡片自動避讓右下安全區。
  - 開發人員鎖頭裁切修復與清理（`DevOptionsSection.tsx`）：鎖頭 SVG 加上 `viewBox="0 -2 24 26"` 與 `overflow-visible` 避免開鎖上浮旋轉時切到鎖鉤，並將 5 個重複工具列收斂為單一陣列渲染。
  - 獨立隔離沙盒「說明欄：滑鼠自動操作全功能示範」（`src/ui/demo-sandbox/`：`demoScripts.ts`、`DynamicIslandStage.tsx`、`GenericDemoStage.tsx`、`FeatureDemoSandboxPanel.tsx`）：嵌入 `HelpManualModal` 的 `🎬 自動示範` 分頁，完全不碰主畫布程式碼；收錄 5 大功能虛擬滑鼠自動連播，內含 SVG Gooey **靈動島液態分離新增節點＋半透明虛化模擬**（並支援真滑鼠直接懸停／點擊沙盒 `+` 泡泡試手感）。
  - **二元樹畫布「靈動島液態分離新增節點預覽」**：抽離純邏輯 `src/tools/tree-visualizer/logic/ghostPreview.ts`（含 3 項 `ghostPreview.test.ts` 同層防重疊測試）與獨立純 SVG 圖層 `src/tools/tree-visualizer/ui/DynamicIslandAddOverlay.tsx`（全程 `pointer-events-none`、穩定熱區杜絕 hover 死亡迴圈、純 GPU Gooey 拉絲分離＋虛線邊＋半透明虛影節點），並最小化掛載至 `TreeCanvas.tsx`（懸停 `+` 即預覽、點擊 `+` 後保留虛影且即時同步顯示輸入框文字，全主題啟用）。
  - Swiss 工業主題懸停節點外圈 12 齒旋轉齒輪（`SwissHoverGearRing`，已同步至二元樹／自由樹／LCRS／圖論 4 畫布）；鎖定／選取虛線框內縮至 `NODE_RADIUS + 3`。
  - 獨立沙盒「名詞圖解百科」（`src/ui/glossary/`：`glossaryData.ts`、`GlossaryMiniSvg.tsx`、`AutoDemoStage.tsx`、`GlossarySandboxPanel.tsx`）嵌入 `HelpManualModal` 的 `📖 名詞圖解` 分頁，支援即時搜尋、雙向工具對應、彈性縮放詳解與 4 大自動操作模擬。

---
1. **1 / 2 / 3 / 4 圖多工視窗系統**（`ToolboxShell.tsx`、`workspacePane.tsx`、`PaneEmptyPicker.tsx`）：支援拖曳分割、3/4 圖共用控制列投射、單一放大／最小化、純淨預覽與多視窗同步播放。
2. **全視圖微互動與節點編輯**：Hover 浮動 `+` / `×`、呼吸跳動與光暈漣漪、根至懸停節點琥珀金路徑高亮、長按 2 秒蓄力編輯（`useLongPressEdit`）、跨視窗複製貼上。
3. **自由一般樹模式**（`src/tools/free-tree/`）：不限分枝數與森林、左鍵框選／右鍵拖移、拉線防成環、`nextFreeTreeId` 去時鐘確定性 ID。
4. **視覺與音效系統**：4 主題 × 深淺切換、雙層液態玻璃、四層分層觸覺音效（`sound.ts`）、統一多視窗匯出（`ExportStudioModal.tsx`）、系統設定與開發人員選項（`SettingsModal.tsx`）、雙語操作說明書（`HelpManualModal.tsx`）。
5. **圖論流光脈衝邊**（`c8267e0`）：`GraphCanvas.tsx` 於 `step.activeEdgeId` 疊加 `.edge-pulse`（$O(1)$，支援 `prefers-reduced-motion`；尚未於瀏覽器實機目視確認）。

---

## 4. `[已驗證死胡同 / Dead Ends]`（切勿重踩）
1. **CBS Nova Studio 自動寫碼執行環境**：連續 3 次 `cbs-app run optimize.toml` 皆因引擎執行環境讀不到 `GEMINI_API_KEY` 於第 1 輪失敗（已安全回滾、無殘留分支）；`optimize-cli.toml` 依賴的 `agy` 亦不在 `PATH`。在環境打通前一律手動小步開發，**切勿**嘗試讀取或傳遞金鑰內容。
2. **ESLint 9 Flat Config `no-restricted-imports` 覆蓋陷阱**：同一檔案路徑若拆成多個規則物件宣告 `no-restricted-imports`，後段會直接覆蓋前段導致隔間鎖失效，必須合併在同一個規則物件內。
3. **`.gitignore` 排除順序**：`!.env.example` 若寫在 `.env.*` 之前會被後段通配符覆蓋而誤擋，必須緊接在 `.env.*` 之後並以 `git check-ignore -v .env.example` 驗證。
4. **`+` 泡泡虛影預覽切勿直接硬塞 `TreeCanvas.tsx`**：將計時器與寫死座標 `(-58, 80)` 直接塞進破千行主畫布會造成小圓 `onPointerLeave` 死亡迴圈與深層節點重疊（已回朔）；未來做靈動島液態分離效果必先在獨立沙盒驗證手感並使用真實排版座標。
5. **聚光燈互動教學暗幕與全域 `[role='dialog'] > div` 污染陷阱**：勿用 4 塊 `div` 或帶冒號 ID 的 SVG `<mask>`，目前已改用單一純向量 SVG `<path fillRule="evenodd">` 挖洞，且亮窗外框改用 `<span>` 避開直接子元素 `> div` 選擇器；`src/index.css` 內誤傷所有液態玻璃彈窗的全域 `[role='dialog'] > div` `!important` 已徹底刪除。
6. **Tailwind v3 獨立樣式檔禁用裸 `@layer components`**：在未含 `@tailwind components;` 的獨立樣式檔（如 `src/styles/*.css`）寫 `@layer components` 會導致 `vite build` PostCSS Hard-Fail；若需提供可被 Tailwind 工具類覆蓋的預設樣式，應改用零權重選擇器 `:where(...)`。

---

## 5. 關鍵架構約束（接手模型務必遵守）
- **嚴格分層**：`src/tools/*/logic/` 禁止 import React/DOM，ESLint 隔間鎖會自動檢查；樹與圖演算法全面採迭代式（零遞迴爆棧）。
- **效能底線**：所有微互動與動效維持 $O(1)$ 時間／空間，零演算法重算。
- **雙語同步**：修改 `src/shell/i18n.ts` 時中英文鍵集合必須 100% 一致（Vitest 自動驗證）。
- **發版同步與 Release Log 鐵律**：升版前必讀 `RELEASE_GUIDE.md`，同步 6 處版本與日誌並於回覆附精簡 Release Log。
- **隱私規範**：嚴禁寫入本機絕對路徑、真實姓名或私密資訊。

---

## 6. 下一步優先目標（新聊天室接續）
1. **已完成並封存之近期里程碑（`v0.7.1` → `v0.7.2` + 雙軌守門）**：
   - `v0.7.1`：提示條紅綠分流、搜尋未命中標紅與邏輯攔截科普、LCRS 獨立播放列與走訪頁籤自動鎖定、純 GPU 面板彈出動畫。
   - `v0.7.2`（已推版 `5425015`）：「聚光燈互動教學」正名與純向量 `evenodd` 亮窗修復、根除液態玻璃彈窗全域 CSS 覆寫污染。
   - `v0.7.2` 後工程收斂（已提交 `78578f7`、`c9c5ecf`）：刪除 2 支孤兒檔（`CanvasExportPill.tsx`、`exportSvg.ts`）並同步 `architectureRegistry.ts`、修復手機端 `min-height: 36px` 撐壞頂欄膠囊小鈕與玻璃模糊度鎖死、補齊 `InstallCenterModal` 顯式 `dark:*`、同步 `Cargo.lock`；落地 `scripts/audit-ratchet.mjs`（`.cbs-audit-baseline.json` `2256 / 68` 棘輪＋四檔版號對齊＋P0 零容忍）與 `knip` 零誤報死碼閘門，並完整對接 `scripts/verify-autofix.mjs`（157 測試棘輪＋Knip 檢查）與 `workflows/ai_autofix.toml`。
2. **下一階段主力待辦（等你指定優先序）**：
   - **待辦 A（高優先）**：手機端安裝包（Android APK / iOS IPA）實機深度優化（觸控手勢、版面、效能與打包體驗，不影響桌面端）。
   - **待辦 B**：`TreeVisualizerTool.tsx` 等超大檔案漸進瘦身與大型 Modal `React.lazy()` 動態分包（將主 chunk 由 `758 kB` 壓回 `500 kB` 內）。
   - **待辦 C**：自動示範雙軌模式之「實機虛擬滑鼠點擊＋鍵盤逐字輸入演練（含快照還原＋`ESC` 即時中斷護欄）」。
   - **待辦 D（漸進）**：逐步清理 `src/index.css` 剩餘 62 條無 `@layer` 之 `!important`（如 `html.dark .bg-*` 與 `html.dark input` 全域覆寫），每次清理後執行 `npm run audit:ratchet:update` 下修鎖死新水位。

---

## 7. `[2026-12-13]` 工程防護升級結案紀錄（v1.3）
- **狀態**：已結案並凍結防護建設，全面轉入業務功能開發。
- **已完成變更**：
  - 規範與按需載入：重排 `GEMINI.md`、新建 `docs/OPS_SAFETY.md`、精簡 `FRONTEND_NOTES.md`。
  - 工具鏈與衛生閘門：新增 `src-tauri/clippy.toml`、擴充 `.gitignore`（`!.env.example`、`.cbs-runs/`、`_inbox/`、`optimize*.toml`）、`package.json` 新增 `verify:hygiene` 並掛載於 `npm run verify` 最前端。
  - 追蹤紀錄：`HANDOFF.md` 補入 Dead Ends；`IDEAS_BACKLOG.md` 補錄 Rust 測試豁免正向實測與多 crate Workspace `clippy.toml` 同步。
- **驗收結果（全數通過）**：
  - `npm run verify`（exit 0）：`verify:hygiene` 通過、`tsc --noEmit` 0 errors、`eslint .` 0 errors（42 項既有行數警告採漸進重構）、`vitest run` 25 檔 / 107 測試通過。
  - `verify:hygiene` 反向實測通過（`git add -f optimize-dryrun.toml` 觸發 exit 1 阻擋，清理後恢復 exit 0）。
  - `workflows/ai_autofix.toml` 機密安檢通過（無金鑰值、無真實本機路徑與個資外洩）。
- **已知限制與延後項目（僅於觸發條件成立時重啟）**：
  - `verify:hygiene` 依賴 `git` CLI，無 `.git` 的純壓縮包環境會失敗（可接受）。
  - `workflows/ai_autofix.toml` 寫入路徑白名單與 3 次熔斷是否由底層引擎強制執行 → 正式啟用無人值守自動修復前再核對。
  - Pre-commit Hook / GitHub Actions CI → 開放多人協作或高頻無人值守改檔時再補齊。
  - 規則 Token 減法 → 待後續真實開發樣本累積，遇到冗餘或注意力稀釋時再順手裁剪。
