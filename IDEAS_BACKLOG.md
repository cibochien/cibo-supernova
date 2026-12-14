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
| 2026-12-15 | 彩蛋動畫 | 升級 Supernova 鯨魚彩蛋動畫，打造更具史詩感與星海層次的視覺演出（維持純 GPU $O(1)$） | 品牌記憶點大幅加分；中等成本 | 待復盤 |
| 2026-12-15 | 主題微互動 | 統一四大風格專屬節點波紋／外圈並同步至所有視圖（含鏈結串列）：Apple 純水波紋、經典橘色光圈、Swiss 旋轉齒輪、Linear 極客風格待定 | 強化四大主題個性一致性；$O(1)$ 純 SVG/CSS | 待復盤 |
| 2026-12-15 | 匯入體驗 | 進一步優化「匯入檔案」跳窗中的 AI 建樹提示詞頁面（可選樹型模板／語法預覽） | 讓使用者一鍵生成複雜測資更直覺；低成本 | 待復盤 |
| 2026-12-15 | 互動教學 | 教學動畫支援「簡易介紹」與「詳細介紹」雙模式，並於說明書內整合雙向對應的名詞圖解百科與獨立沙盒「滑鼠自動操作全功能」示範（初版隔離沙盒已建立於 `src/ui/demo-sandbox/`） | 新手與進階學習體驗一次拉滿；完全隔離沙盒不污染主程式 | 沙盒初版完成 |
| 2026-12-15 | 節點微互動 | 靈動島（Dynamic Island）式液態分離新增節點預覽：二元樹主畫布已以獨立純函式 `ghostPreview.ts` ＋ `DynamicIslandAddOverlay.tsx` 完成掛載（懸停拉絲虛影＋輸入即時同步）；下一階段可評估延伸至自由一般樹 | 極具蘋果靈動島質感；穩定外層熱區零 hover 死亡迴圈 | 二元樹已完成／自由樹待定 |
| 2026-12-15 | 啟動導覽 | 啟動教學視窗（`StartupGuideModal`）擴充為 **4 顆主入口按鈕**：1. 自己看說明書、2. 黑畫面互動教學、3. 名詞解釋（附提醒忘記可去說明書哪裡查看，並與既有「定義速查」雙向連動）、4. 自動示範（直達 `🎬 自動示範` 沙盒） | 新手一進來就能找到所有學習資源；複用既有說明書分頁、低成本 | 待定（已拆分） |
| 2026-12-15 | 啟動導覽 | 啟動教學視窗新增 **「視覺風格介紹」按鈕（點 1 顆展開 4 顆主題）**：展開經典 Slate / Apple 液態玻璃 / Linear Geist / Swiss 工業 4 顆按鈕，以向量圖示／微動畫介紹各風格特點，並明確提醒日後可在「系統設定」哪裡切換 | 一眼展現四大主題特色、引導個人化設定；獨立子面板不污染主畫布 | 待定（已拆分） |
| 2026-12-15 | 自動示範 | 自動示範支援 **雙模式**：① 輕量圖片／SVG 動畫示範（既有 `src/ui/demo-sandbox/`）、② **實機自動操作演練（虛擬滑鼠自動移動點擊＋虛擬鍵盤逐字輸入操作真實介面）**，採隔離快照還原機制確保不覆蓋使用者原本資料 | 展示震撼度極高、新手一看就會；需設計「自動操作前後快照還原＋隨時按 ESC 中斷」護欄 | 待定（已拆分） |
| 2026-12-15 | 自動化工程 | **純線上受控自動優化流程（Phase 0 唯讀盤點與零侵入設計）**：盤點 `workflows/ai_autofix.toml`、`package.json` 驗證腳本與有 Warning 且具測試之純邏輯檔，規劃 `git worktree` 隔離與 `scripts/auto-opt/` 零侵入邊界 | 安全推進自動重構、不污染 `main` 與現有功能；先唯讀盤點再落地 | 待定（已收錄） |
| 2026-12-15 | 手機端優化（高優先） | **徹底解決手機端安裝包體驗與效能問題（僅針對手機端安裝包改善）**：針對性優化手機端（Android / iOS 安裝包）的版面、觸控手勢、效能與打包體驗，不影響桌面端設計 | 徹底解決手機端體驗痛點；高優先級（排於 `v0.6.1` 瘦身與監察更新之後） | 高優先待辦 |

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
