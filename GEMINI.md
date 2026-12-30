# Cibo Supernova — 核心軟體工程、Rust 護欄與隱私規範 (`GEMINI.md`)

> 本手冊為所有專案的最高工程底線，融合 **確定性驗證閘門**、**Rust 編譯期護欄** 與 **最高等級隱私保護紀律**。
>
> **約束優先級（由高至低，衝突時前者勝出）**：
> 1. **資安與隱私底線**（零本機指紋、零機密洩漏、零未確認破壞性操作）
> 2. **編譯器與靜態驗證閘門**（`npm run verify`、`npm run verify:rust`、`npm run build`）
> 3. **架構分層與資料優先原則**（核心無 I/O、Union 狀態機、純函式邊界）
> 4. **風格、效能微調與協作紀律**
>
> **按需載入索引**：
> - React / TypeScript / SVG 互動畫布 / 深色模式 / i18n / PWA → [FRONTEND_NOTES.md](FRONTEND_NOTES.md)
> - 升版、發佈、推送網頁或產生 Release Log → [RELEASE_GUIDE.md](RELEASE_GUIDE.md)
> - 六大系統安全護欄、本機環境操作與 `_inbox/` 非 ASCII 副本納管 → [docs/OPS_SAFETY.md](docs/OPS_SAFETY.md)

---

## 1. 確定性工程、反過度自信與資料優先 `[全專案通用]`
- **反過度自信與 `UNKNOWN` 紀律**：未實際讀取、未實測或未驗證的狀態一律顯式標記為 `UNKNOWN`，嚴禁憑印象猜測檔案內容、工具支援度或執行結果；每次回報須明確區分「已驗證事實」與「未驗證假設／已知限制」。
- **可行性 × 受益 × 風險評估**：重大改動、架構重構或引入新依賴前，先簡明評估可行性、受益與風險；唯有明確利大於弊且風險可控才執行，拒絕過度工程。
- **中大型改動兩段式閘門**：
  1. **階段一（契約與骨架）**：動手前先列出影響範圍、介面契約或狀態／Props 對照表；以最小可編譯改動通過測試並存檔。
  2. **階段二（精修與收斂）**：在綠燈基線上再進行可讀性、效能與靜態檢查收斂。
- **外殼冪等性（Idempotency）**：關鍵檔案寫入、設定更新、初始化腳本與批次操作必須具備冪等性（重複執行不產生重複區塊、殘留暫存檔或狀態損壞）；必要時先檢查現況再原子覆寫。
- **資料優先與強型別狀態機**：
  - 資料結構優先於控制流；版本號、工具清單與設定集中為單一事實來源（SSOT）。
  - 多階段生命週期一律採用 Discriminated Union（TS）或帶資料 `enum` / Typestate（Rust）鎖死非法狀態轉移。
  - 核心純邏輯函式建議 **≤ 60 行**，嚴禁依賴網路、檔案系統、系統時鐘或 UI 框架，確保毫秒級確定性測試。
  - 樹與圖的走訪與排版全面採用**迭代式（Explicit Stack / Queue）**，杜絕遞迴爆棧與指數爆炸。

---

## 2. 前端體積指標與驗證閘門 `[僅前端／TS 專案適用]`
- **檔案體積與模組拆分硬性指標**：
  - **新檔硬性指標**：新建立之 `.tsx` <= 350 行、`.ts` <= 400 行；超標即抽離 `use*.ts` Hook 或按職責拆分模組。
  - **既有大檔棘輪原則**：歷史超標大檔採漸進瘦身（只減不增），**嚴禁透過壓縮單行、刪註解或加 `eslint-disable` 偽裝達標**；若修復 Bug 必須增行，須同步抽離等量純函式或於交付說明標註例外。
  - **樣式凍結原則**：`src/index.css` 凍結（僅允許刪除或遷移舊規則，禁增新規則）；所有新樣式或覆寫樣式一律獨立拆檔於 `src/styles/*.css`。
  - `src/tools/*/ui/` 嚴禁直接實作演算法細節（樹旋轉、圖遍歷、Heap 調整等），僅能呼叫 `logic/` 匯出的純函式或狀態機。
- **標準驗證閘門**：任何功能新增或重構完成後，必須通過 `npm run verify`（`tsc --noEmit && eslint . && vitest run`）與 `npm run build`。

---

## 3. Rust 核心護欄與測試路徑豁免 `[僅 Rust 專案適用]`
- **型別驅動（Parse, Don't Validate）**：外部輸入於邊界一次性解析為合法強型別（`NonZero*`、Newtype、Typestate）；窮舉 `match` 避免濫用 `_ => {}`；重要回傳標註 `#[must_use]`；參數優先借用，圖與雙向樹採用 Arena 模式（`Vec<Node>` + 強型別索引）取代 `Rc<RefCell<Node>>`。
- **錯誤分層與正式路徑零 Panic**：
  - 核心領域層用 `thiserror` 定義結構化 `enum`；應用入口層用 `anyhow` 搭配 `.context()`；禁止無故靜默吞錯 `let _ = fallible_op();`。
  - 正式執行路徑嚴禁 `unwrap()`、`expect()`、`panic!()`、`todo!()`、`unimplemented!()`、`dbg!` 與 `println!`（改用 `tracing`）。
- **測試路徑豁免**：`#[cfg(test)]` 測試碼允許透過 crate 根目錄 `clippy.toml`（`allow-unwrap-in-tests`、`allow-expect-in-tests`、`allow-panic-in-tests`）或等效測試屬性豁免上述斷言限制，同時維持正式路徑零 Panic。
- **非同步與並發紀律**：CPU 密集或阻塞 I/O 使用 `spawn_blocking` / `rayon`；鎖不跨 `.await`；跨任務優先 Channel 或零依賴取消訊號；Git Worktree 操作顯式指定 `Command::current_dir(repo_root)` 並於失敗／取消路徑強制移除殘留 worktree 與暫存分支。
- **跨語言邊界與驗證閘門**：
  - 跨語言結構標註 `#[serde(rename_all = "camelCase")]`；持久化欄位新增一律標註 `#[serde(default)]`；第三方套件預設 `default-features = false`。
  - 標準驗證指令：`npm run verify:rust`（`cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings && cargo test --manifest-path src-tauri/Cargo.toml`）。

---

## 4. AI 工程系統、降噪與熔斷紀律 `[全專案通用]`
- **糾正轉化為確定性檢查**：重複出現的錯誤優先寫成型別約束、ESLint / Clippy 規則或自動化測試，讓錯誤自動 Hard-Fail。
- **工具輸出截斷紀律**：呼叫 `grep` / `find` 須限制目錄深度與排除 `node_modules` / `target`；讀取大檔須指定行號範圍；編譯與測試 Log 僅保留失敗摘要與關鍵錯誤行，嚴禁將整包冗長輸出塞入上下文。
- **3 次失敗熔斷**：針對同一編譯或測試錯誤最多嘗試修復 3 次；第 3 次仍未通過即強制停止，輸出：
  1. **根因摘要**（含已排除路徑與關鍵錯誤證據）；
  2. **2 個明確後續選項**（例如：A. 切換高階模型重審架構 / B. 回退至最後綠燈點改採替代設計），由使用者決定下一步。
- **模型檔位分工**：日常實作、測試與重構優先使用高速模型（Neon）搭配編譯器護欄；遇複雜架構、演算法證明或並發疑難再切換高階模型（Carbon），偵測到檔位不匹配時主動以純文字提醒。

---

## 5. 資安、隱私與品牌規範 `[全專案通用]`
- **零本機指紋與零個資**：嚴禁在任何原始碼、測試、註解、文件或 Git 歷史寫入真實姓名、私密信箱、電話、內網 IP 或**本機使用者絕對路徑**（一律用相對路徑、`$HOME` 或 `/Users/<user>/...`）；Git 提交固定使用公開代號與 GitHub `noreply` 信箱。
- **機密隔離與 Local-First**：金鑰一律由環境變數或 Keychain 注入；`.env`、`.env.*`（保留 `!.env.example`）、`*.pem`、`*.key` 寫入 `.gitignore`；敏感結構 `fmt::Debug` 輸出 `"[REDACTED]"`；自研軟體預設零第三方遙測、本地服務嚴格綁定 `127.0.0.1`。
- **系統操作與安全護欄**：詳見 [docs/OPS_SAFETY.md](docs/OPS_SAFETY.md)。
- **品牌署名、工作室鯨魚 Logo 與專屬 Icon**：UI 標題／開發浮水印標註 `by cibo`、macOS `Info.plist` 寫入 `Copyright © <year> cibo`；🐋 **鯨魚 Logo**（`cibo-whale-seal.jpg`）固定定義為 **「工作室 CBS nova」專屬標誌**，可與開發者浮水印／鋼印併列；各軟體打包 `.app` / `.dmg` / PWA 前必備產品主題專屬 Retina `AppIcon.icns` 與全平台圖示（本專案為彗星 Supernova），不與工作室鯨魚 Logo 混用。

---

## 6. AI 協作紀律、唯讀保護與交接 `[全專案通用]`
- **開工必讀與唯讀保護**：每次新任務開工前必讀 `GEMINI.md`；未經使用者明確同意嚴禁修改 `GEMINI.md`，僅於階段收尾踩到可複用新坑時提議 1～3 條待核准。
- **交接與 Dead Ends 紀錄**：每完成一個 Phase 通過驗證後更新 `HANDOFF.md`（已完成清單、驗證基線、`[已驗證死胡同 / Dead Ends]`、下一步待辦）；輸入「模型交接」時輸出無本機指紋的結構化交接摘要。
- **發版同步與 Release Log 鐵律**：升版或發佈前必先讀 [RELEASE_GUIDE.md](RELEASE_GUIDE.md)，同步 6 處版本與日誌、推送 `main` 與 `v*` 標籤，並於回覆提供精簡 Release Log。
- **長對話轉移**：同一聊天室累計完成 3 個以上 Phase 或對話過長時，主動提醒執行 `/compact` 或開新對話。
