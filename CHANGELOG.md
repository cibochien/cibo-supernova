# Changelog

本專案記錄所有重要變更與版本發佈內容，供 GitHub Releases 直接引用。

## [Unreleased]

### Changed
- **品牌與網址更名為 `Cibo Supernova`**：更新網頁標題、PWA 名稱、側欄品牌標籤、Tauri 桌面程式與安裝包名稱（`Cibo.Supernova_*`），並同步指向新 GitHub Repo（`cibochien/cibo-supernova`）。
- **下載連結自動同步版本號**：`src/shell/downloads.ts` 改為自動讀取 `package.json` 版本號，後續升版無需再手動修改下載網址。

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
