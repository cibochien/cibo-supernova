# 靈感與優化建議存放庫 (`IDEAS_BACKLOG.md`)

> 開發過程中發現「很值得做、但當下先不偏題」的高價值建議，統一收錄於此，定期復盤挑選實作。
> 評估標準：每條皆簡註 **受益 × 成本/複雜度**，維持 `O(1)` 互動效能與簡潔架構。

---

## 待復盤清單

| 日期 | 類別 | 建議內容 | 受益 × 複雜度簡評 | 狀態 |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08 | 觸覺音效 | 參考 `UI_DESIGN_REFERENCES.md` 的 Button Sounds / SND.dev，為 Web Audio 點擊音加入 **Multi-sampled 隨機音高微調（±3%）與純正弦波點擊** | 手感大幅升級；零依賴、$O(1)$ 時間與空間 | 待復盤 |
| 2026-12-08 | 自由樹 | 為「自由一般樹」補上 **一鍵匯出 SVG / PNG**（複用現有 `CanvasExportPill`） | 方便把畫好的森林／心智圖直接截圖放簡報；低成本 | 待復盤 |
| 2026-12-08 | 自由樹 | 新增 **「斷開父子連線」**（點選邊線或節點右鍵選單解除父節點，變回獨立樹） | 讓自由拉線改結構更靈活；$O(N)$ 陣列映射 | 待復盤 |
| 2026-12-08 | 品質護欄 | 為 `PaneEmptyPicker`、`useLongPressEdit` 與 `connectFreeTreeParent`（含防成環）補上單元測試 | 鎖死邊界條件，避免後續重構退化；極低成本 | 待復盤 |
| 2026-12-08 | 多視窗 | 在 2 / 3 / 4 圖模式加入 **「交換視窗位置」** 或 **「重設為預設 1 圖」** 快捷操作 | 多工對照更順手；僅調整 `paneToolIds` 狀態 | 待復盤 |
| 2026-12-08 | 自動化 | 讓 `CBS Nova Studio` 的 `aiAutoFix` 對本專案徹底跑通（金鑰／`agy` 路徑注入 + `validate --preflight`，詳見引擎 `STUDIO_IDEAS.md` 第 3、4 點） | 無人值守隔離優化並產出分支供審查 | 待復盤 |
| 2026-12-13 | Rust 品質護欄 | 新增 `src-tauri` 單元測試時正向實測 `src-tauri/clippy.toml` 的 `allow-unwrap/expect/panic-in-tests` 豁免行為；未來若擴充為多 crate Workspace，需將 `clippy.toml` 提升至 Workspace 根目錄或同步各 crate | 避免未來新增測試或新 crate 時才發現 Clippy 設定未生效；極低成本 | 待復盤 |
| 2026-12-14 | 可維護性 | 定期巡檢超過 400 行的檔案（如 `FreeTreeTool.tsx`、`TreeVisualizerTool.tsx`、`algorithms.ts`、`architectureRegistry.ts` 等），程式碼過長時主動拆解為子模組／Hook，防止演化成難以維護的屎山代碼 | 降低改動風險、維持 AI 與人類皆易讀的模組邊界；漸進執行 | 待復盤 |

---

## [待辦規劃] 全平台安裝體驗、打包優化與維運通道（Phase 3+）

### 目標
打造「輕量打包、安裝直覺、出錯有碼可查、克制系統連動」的全平台桌面端發行體驗，並預留低成本問題回報入口。

### 核心項目 Checklist
- [x] **打包壓縮優化**：`src-tauri/Cargo.toml` release profile 已啟用 `opt-level = "s"`、`lto = true`、`codegen-units = 1`、`panic = "abort"`、`strip = true`（禁用 UPX 防防毒誤報），NSIS 啟用 `compression = "lzma"`。
- [x] **Logo 全平台適配**：以 `public/icon.svg` 主視覺由 `tauri icon` 產出全平台圖示（`32x32`、`128x128`、`128x128@2x`、`icon.icns`、`icon.ico`、`android/`、`ios/`）。
- [x] **全平台人性化安裝介面**：
  - [x] macOS：設定 `minimumSystemVersion = "10.15"`、`copyright` 與 DMG 視窗尺寸／拖曳座標引導（`windowSize: 660x400`、`appPosition` → `applicationFolderPosition`）。
  - [x] Windows：設定 NSIS `installMode = "currentUser"`、`languages = ["TradChinese", "English", "SimpChinese"]`、`displayLanguageSelector = true`、`compression = "lzma"`。
  - [x] Linux：產出 AppImage / `.deb`，設定 `category = "Education"` 與 `deb.section = "education"` / `priority = "optional"`。
- [x] **克制式系統連動原則**：僅提供標準安裝、捷徑與乾淨反安裝；嚴禁開機自啟、背景常駐與侵入式系統修改（載明於 `docs/TROUBLESHOOTING.md`）。
- [x] **結構化錯誤碼與排查手冊**：
  - [x] 實作 Rust Panic Hook（`src-tauri/src/diagnostics.rs`）與 React 全域 ErrorBoundary（`src/shell/AppErrorBoundary.tsx`），統一對映錯誤碼（`CS-BOOT-*`、`CS-CORE-*`、`CS-UI-*`）。
  - [x] 撰寫 `docs/TROUBLESHOOTING.md`（涵蓋未簽章首次開啟引導、WebView2 缺失、各錯誤碼對應解法與乾淨反安裝）。
- [x] **Feedback 回報通道（先預留接口，完整後端擱置）**：
  - [x] 於系統設定底部與錯誤救援畫面預留「排查手冊」與「問題回報」入口，串接 GitHub Issues 預填連結（`src/shell/errorCodes.ts`，僅帶入版本、平台摘要、錯誤碼與強制脫敏摘要）。
  - [ ] 待使用者規模擴大後，再評估是否接入獨立後端或第三方回報服務。

### 發布前驗收閘門（取代「零 Bug」口頭目標）
- [x] `npm run verify`、`npm run verify:rust` 與 `npm run build` 全數 exit 0。
- [ ] 於乾淨環境（無開發工具鏈）實測下載、安裝、啟動、核心操作與完整反安裝（待 `v0.5.0` CI 產出資產後實測）。
