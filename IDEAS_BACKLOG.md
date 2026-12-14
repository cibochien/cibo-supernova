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
