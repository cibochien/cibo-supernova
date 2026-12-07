# Cibo Supernova — 核心軟體工程、Rust 護欄與隱私規範 (`GEMINI.md`)

> 本手冊為所有專案的最高工程底線，融合 **Rust 編譯期護欄**、**確定性 AI 工程體系（信任倒金字塔）** 與 **最高等級隱私保護紀律**。
> **按需載入索引**：凡涉及 **React / TypeScript / SVG 互動畫布 / 深色模式 / i18n / PWA** 開發前，必先讀取 [FRONTEND_NOTES.md](FRONTEND_NOTES.md)。

---

## 1. 工程決策原則與架構分層
- **動手前先做「可行性 × 受益 × 風險」評估**：進行重大改動、架構重構或引入新依賴前，必先簡明評估可行性、實際受益與潛在風險（弊端）；**唯有明確利大於弊、且風險可控（或有確定性緩解手段）才執行**，拒絕盲目改動與過度工程。
- **核心與介面嚴格分層**：核心邏輯（`crates/core` 或 `logic/`）嚴禁依賴網路、檔案系統、系統時鐘或 UI 框架，確保測試毫秒級完成且零耦合。
- **單一事實來源（Single Source of Truth）**：版本號（`Cargo.toml` / `package.json`）、工具清單與下載設定統一集中定義，杜絕多處同步遺漏。
- **杜絕指數爆炸與遞迴爆棧**：圖與樹的走訪與排版全面採用**迭代式（Explicit Stack / Queue）**，避免深鏈觸發 Call Stack Overflow。

---

## 2. Rust 核心工程規範與編譯器硬性護欄
- **型別驅動設計（Parse, Don't Validate）**：
  - 外部輸入於系統邊界一次性解析為合法強型別（`NonZero*`、Newtype、驗證過的路徑／URL），內部免重複檢查。
  - 關鍵生命週期用 **Typestate 模式**（如 `Item<Draft>` → `Item<Verified>`）鎖死非法狀態轉移。
  - 窮舉 `match` 避免濫用 `_ => {}`；重要回傳加上 `#[must_use]`；預設不可變（Opt-in Mutability）。
- **所有權、零拷貝與資料結構**：
  - 函式參數優先借用（`&str`、`&[T]`、`impl AsRef<Path>`）；讀多寫少用 `Cow<'_, str>`；已知容量用 `with_capacity`。
  - 圖與雙向樹嚴禁濫用 `Rc<RefCell<Node>>`，改用 `Vec<Node>` + 強型別索引（Arena 模式）。
- **錯誤處理分層與正式路徑零 Panic**：
  - 核心領域層（`core`）用 `thiserror` 定義結構化 `enum`；應用入口層（`app`）用 `anyhow` 搭配 `.context()`。
  - 禁止無故靜默吞錯 `let _ = fallible_op();`（可忽略處須加註解）。
  - 正式執行路徑嚴禁 `unwrap()`、`expect()`、`panic!()`、`todo!()`、`unimplemented!()` 與 `println!` / `dbg!`（改用 `tracing`）。
- **非同步（Async）與並發紀律**：
  - CPU 密集或阻塞 I/O 嚴禁阻塞 `tokio` worker，改用 `spawn_blocking` 或 `rayon`。
  - 鎖不跨 `.await`；跨任務協作優先用 Channel（`mpsc` / `oneshot`）；長駐服務用 `CancellationToken` 優雅關機（若僅需協作取消訊號，優先以 `AtomicBool` + `tokio::sync::Notify` 實作零依賴令牌搭配 `tokio::select! { biased; ... }`，免引入 `tokio-util`）。
  - 事件驅動 DAG 排程採單一協調迴圈持有狀態，搭配 `JoinSet::join_next().await` 驅動狀態轉移，免除共享 `Mutex` 與死鎖風險。
  - Git Worktree 隔離執行與測試嚴禁修改行程全域 `current_dir`，一律透過 `Command::current_dir(repo_root)` 顯式指定倉庫根目錄，並於失敗或取消路徑強制執行 `git worktree remove --force` 與 `git branch -D` 確保零殘留回滾。
  - 跨步驟模板變數（如 `{{steps.<id>.*}}`）須於 DAG 建構期驗證引用目標必為傳遞祖先，執行期僅替換獨立 `args` 元素，嚴禁拼接 shell 字串。
- **Workspace、跨語言邊界與編譯鐵閘**：
  - 拆分為 `crates/core`（純邏輯）、`crates/infra`（I/O 與外部介面）、`crates/app`（CLI / 殼層）。
  - 跨語言結構標註 `#[serde(rename_all = "camelCase")]`；第三方套件預設 `default-features = false`。
  - 標準 `[workspace.lints]`：`unsafe_code = "forbid"`、`unused_must_use = "deny"`；Clippy 禁用 `unwrap_used`、`expect_used`、`panic`、`todo`、`unimplemented`、`dbg_macro`、`print_stdout`、`print_stderr`，並警示 `indexing_slicing`。
  - 實戰避坑：新建隔離 Workspace 可複用既有 `Cargo.lock` 並以 `--offline` 進行零網路確定性驗證；引入 `criterion` 基準測試套件時一律設定 `default-features = false`（關閉 plotters 繪圖依賴）以維持極簡供應鏈；跨平台工具若含 OS 原生功能（如 macOS `Vision` / `say`），須以 `#[cfg(target_os = "macos")]` 與 `#[cfg(not(target_os = "macos"))]` 條件編譯隔離；持久化 JSONL／歷史報告新增欄位一律標註 `#[serde(default)]` 確保向後相容，並優先以整數定點數（如 `speedup_x100: u64`）取代浮點數以保留 `Eq` 與確定性測試。
- **確定性測試金字塔**：將時鐘（Clock）、亂數與 I/O 抽離為 Trait；結合 `cargo nextest`、`cargo test --doc`、`proptest`（屬性測試）與 `criterion`（量化基準）。

---

## 3. AI 工程系統與「信任倒金字塔」
- **糾正轉化為確定性檢查**：重複出現的錯誤優先寫成編譯器型別約束、Clippy / ESLint 規則或 `just verify` 腳本，讓錯誤自動 Hard-Fail，而非僅靠口頭提醒。
- **程式碼庫即首要上下文**：主動清除過時 workaround；保持規則精煉無矛盾、靜態置頂以最大化 Prompt Cache。
- **模型檔位分工與主動提醒策略**：日常實作、測試與重構優先使用高反應速度的 **Neon** 搭配編譯器護欄；遇複雜系統架構、演算法證明或並發疑難雜症時再切換 **Carbon** 攻堅。因 AI 無法自行切換模型，當任務難度超過當前檔位，或發現使用者以 Carbon 執行輕量常規任務／長排程時，須主動以純文字提醒切換模型以兼顧品質與額度。
- **3 次失敗熔斷、兩段式優化與觀測降噪**：
  - **3 次失敗熔斷**：針對同一編譯或測試錯誤，輕量模型最多嘗試修復 3 次；第 3 次仍未通過即停止迴圈，整理根因摘要並提醒切換高階模型（Carbon）重新診斷架構。
  - **兩段式優化（先求通、再求精）**：先完成最小可編譯骨架並通過測試存檔（`git commit`），再於乾淨新對話專注 Clippy、記憶體配置與效能重構。
  - **觀測降噪**：優先以 Rust 過濾工具原始輸出為高密度摘要／結構化 JSON，再送入 AI 上下文以省 Token 並降低幻覺。
- **四層演進紀律**：第 1 層（乾淨架構與強型別）→ 第 2 層（`fmt`、`clippy -D warnings`、`cargo deny`、`gitleaks` 零警告）→ 第 3 層（執行期測試與實機實證）→ 第 4 層（前三層全穩後才開自動化開發流）。

---

## 4. 最高等級資安、隱私與品牌規範
- **零本機指紋與零個資殘留**：嚴禁在任何原始碼、測試、註解、設定檔或 Git 歷史中寫入真實姓名、私密信箱、電話、內網 IP 或**本機使用者絕對路徑**（一律改用相對路徑、`$HOME` 或 `/Users/<user>/...`）；Git 提交固定使用公開代號與 GitHub `noreply` 信箱。
- **機密隔離與日誌遮罩**：金鑰一律由環境變數或 Keychain 注入；`.env*`（保留 `.env.example`）、`*.pem`、`*.key`、本地資料庫檔寫入 `.gitignore`；敏感結構覆寫 `fmt::Debug` 輸出 `"[REDACTED]"`。
- **Local-First 與路徑沙盒**：自研軟體預設**零第三方遙測**、本地服務嚴格綁定 `127.0.0.1`、檔案操作須經 `canonicalize()` 路徑邊界鎖檢查，絕不觸碰授權專案以外的系統檔案；本機影音／媒體處理工具（如 `ffmpeg`）須額外限定輸入路徑位於 `$HOME/{Movies,Music,Downloads,Desktop}` 授權白名單目錄內，阻斷任意系統檔案探測。
- **自動化防洩漏與供應鏈閘門**：`just verify` 必跑 `gitleaks detect --source . --config .gitleaks.toml`（含家目錄路徑正則規則）與 `cargo deny check`（`wildcards = "deny"`、`allow-wildcard-paths = true`，Workspace 內部 `path` 依賴須標註 `version`）；新增或修改 `.github/workflows/*.yml` 與打包腳本時，必做語法驗證（`ruby -ryaml` / `bash -n`）與 `gitleaks` 掃描。
- **品牌署名與專屬 Icon 規範**：所有自研軟體預設於 UI 標題標註 `by cibo`、於 macOS `Info.plist` 寫入 `Copyright © <year> cibo`（統一使用公開代號 `cibo` 兼顧智慧財產權與隱私），且打包 `.app` / `.dmg` 前必產出統一風格的 Retina `AppIcon.icns` 並設定 `CFBundleIconFile`。

---

## 5. AI 協作紀律、唯讀保護與對話交接規範
- **開工前必讀確認**：每次新任務或新聊天室開工前，須先讀取並遵守 `GEMINI.md` 內所有規範。
- **`GEMINI.md` 唯讀保護與收尾提議**：嚴禁在未經使用者明確同意下修改 `GEMINI.md`。僅在該開發階段踩到可複用的新坑或建立新偏好時，於收尾以純文字精簡提議 1～3 條，等使用者明確同意後才可修改；若無新教訓則免提。
- **長對話轉移提醒與 `HANDOFF.md` 自動交接（雙管齊下）**：
  - 每完成一個 Phase 並通過完整驗證後，自動更新 `HANDOFF.md`（已完成清單、關鍵設計決策、目前測試數、下一步待辦），確保開新視窗說「讀 `HANDOFF.md` 繼續」即可無痛接軌。
  - **「模型交接」觸發規則**：凡使用者輸入「模型交接」（如 `模型交接 claude`），須先確認目前驗證基線零錯誤、同步更新 `HANDOFF.md`，並直接輸出一份**結構化、零歧義、無本機指紋、可直接複製貼給目標模型**的交接摘要（含必讀清單、驗證基線與指令、已完成清單與關鍵檔案、未完成/注意事項、架構鐵律），確保跨模型銜接零出錯。
  - **發版同步與 Release Log 鐵律（強制）**：每次升版或推出新版本時，必同步完成以下全部步驟：(1) 同步版本號（`package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`public/sw.js`）；(2) 同步更新 `CHANGELOG.md` 與軟體設定中心內的 `src/shell/releaseNotes.ts`（確保下載連結定錨至 `v${APP_VERSION}`）；(3) 通過 `npm run verify && npm run build` 並推送 `main`（同步更新 GitHub Pages 網頁）與 `v*` 標籤（觸發全平台安裝包打包）；(4) **完成後必於回覆中直接提供可直接複製貼上至 GitHub Releases 的該版本精簡 Release Log**。
  - 同一聊天室累計完成 3 個以上 Phase 或對話過長時，主動提醒使用者執行 `/compact` 或開新聊天室。
