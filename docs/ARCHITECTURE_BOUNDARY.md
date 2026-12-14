# TypeScript / Rust 跨語言邊界契約 (`ARCHITECTURE_BOUNDARY.md`)

> 本文件定義 **Cibo Supernova (`cbs-nova-tree`)** 前端 TypeScript 層與桌面端 Rust (Tauri v2) 層的職責分工、序列化契約與優雅降級規則。

---

## 1. 職責分工

| 層級 | 位置 | 職責 | 禁止事項 |
| :--- | :--- | :--- | :--- |
| **Rust 核心與命令層** | `src-tauri/src/lib.rs`<br>`src-tauri/src/tree_core.rs` | 提供桌面端執行環境資訊、原生高效能樹狀語法解析（`parse_tree_tokens_rust`） | 嚴禁 `unwrap()` / `expect()` / `panic!()`；所有跨語言結構必須標註 `#[serde(rename_all = "camelCase")]` |
| **前端橋接層** | `src/shell/nativeBridge.ts` | 偵測 Tauri 執行環境、封裝 IPC 呼叫、於純瀏覽器／PWA 環境無縫回傳 `null` 降級 | 嚴禁在純瀏覽器環境拋出未捕獲的 IPC 例外 |
| **前端純邏輯層** | `src/tools/*/logic/` | 完整可獨立運行的演算法實作（瀏覽器／PWA 零依賴主引擎） | 嚴禁 import React / DOM（由 ESLint 隔間鎖強制把關） |

---

## 2. IPC 命令與 JSON 序列化欄位對照表

### `get_runtime_info`
- **Rust 回傳型別**：`RuntimeInfo`（`#[serde(rename_all = "camelCase")]`）
- **TypeScript 對應型別**：`NativeRuntimeInfo`（`src/shell/nativeBridge.ts`）

| Rust 欄位 | JSON / TS 欄位 | 型別 | 說明 |
| :--- | :--- | :--- | :--- |
| `os` | `os` | `string` | `std::env::consts::OS` |
| `arch` | `arch` | `string` | `std::env::consts::ARCH` |
| `app_version` | `appVersion` | `string` | `env!("CARGO_PKG_VERSION")`（與 `package.json` 同步） |
| `engine` | `engine` | `string` | 固定回傳 `"rust-tauri-v2"` |

### `parse_tree_tokens_rust`
- **輸入參數**：`{ rawText: string }`（對應 Rust `raw_text: String`，Tauri v2 自動 camelCase → snake_case 轉換）
- **Rust 回傳型別**：`ParseTreeOutput`（`#[serde(rename_all = "camelCase")]`）
- **TypeScript 對應型別**：`{ readonly tokens: readonly (string | null)[]; readonly nonNullCount: number }`

| Rust 欄位 | JSON / TS 欄位 | 型別 | 說明 |
| :--- | :--- | :--- | :--- |
| `tokens` | `tokens` | `(string \| null)[]` | 層序解析後的節點 token 陣列 |
| `non_null_count` | `nonNullCount` | `number` | 非空節點總數 |

---

## 3. 環境偵測與優雅降級保證
1. `isNativeTauriRuntime()` 檢查 `window.__TAURI_INTERNALS__?.invoke` 是否為函式（SSR / Node 測試環境安全回傳 `false`）。
2. 所有 bridge 函式（`fetchNativeRuntimeInfo`、`tryParseTreeTokensNative`）在非 Tauri 環境或 IPC 失敗時一律安全回傳 `null`，由呼叫端自動回退至前端 TypeScript 純邏輯實作。
