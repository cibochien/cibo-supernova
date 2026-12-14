# Cibo Supernova — 全平台安裝與故障排查手冊 (`docs/TROUBLESHOOTING.md`)

> 適用版本：Cibo Supernova 桌面原生版（macOS / Windows / Linux）、Android 離線 APK 與網頁／PWA 版。  
> **克制式系統連動承諾**：本軟體僅提供標準安裝、應用程式捷徑與乾淨反安裝，絕不加入開機自啟、背景常駐服務或侵入式系統修改，且預設零第三方遙測。

---

## 1. 各平台安裝與首次開啟引導

### macOS (`.dmg`)
- **標準安裝**：雙擊 `.dmg`，將 `Cibo Supernova` 圖示拖曳至右側 `Applications` 資料夾即可離線執行（支援 macOS 10.15+）。
- **未簽章版本首次開啟被系統擋下**：
  1. 方式一（推薦）：在 `Applications` 中對 `Cibo Supernova` 按 **右鍵 → 打開（Open）**，於彈窗再次點選「打開」。
  2. 方式二：打開「系統設定 → 隱私權與安全性」，捲動至最下方點選「仍要打開」。
  3. 方式三（進階終端機）：若系統仍顯示檔案已損毀，可於終端機執行：
     ```bash
     xattr -cr "/Applications/Cibo Supernova.app"
     ```
- **乾淨反安裝**：將 `/Applications/Cibo Supernova.app` 移至垃圾桶即可（零殘留背景服務）。

### Windows (`.exe` NSIS 安裝精靈)
- **標準安裝**：雙擊 `.exe`，可自由選擇繁體中文／English／簡體中文介面；預設為目前使用者安裝（無需系統管理員權限）。
- **Windows Defender SmartScreen 提示**：首次執行若顯示「Windows 已保護您的電腦」，請點選 **「其他資訊（More info）」→「仍要執行（Run anyway）」**。
- **WebView2 Runtime 缺失（空白視窗或 `CS-BOOT-001`）**：
  - Windows 11 內建 WebView2；若使用精簡版 Windows 10 導致無法啟動，請至 Microsoft 官方下載並安裝「Microsoft Edge WebView2 Runtime（Evergreen Bootstrapper）」後重啟本軟體。
- **乾淨反安裝**：於「設定 → 應用程式 → 已安裝的應用程式」中解除安裝 `Cibo Supernova` 即可。

### Linux (`.AppImage` / `.deb`)
- **`.AppImage` 免安裝版**：
  ```bash
  chmod +x Cibo.Supernova_*_amd64.AppImage
  ./Cibo.Supernova_*_amd64.AppImage
  ```
  - 若系統缺少 `libfuse2` 無法掛載 AppImage，可改以解壓執行：
    ```bash
    ./Cibo.Supernova_*_amd64.AppImage --appimage-extract-and-run
    ```
- **`.deb` 套件版（Ubuntu / Debian）**：
  ```bash
  sudo apt install ./Cibo.Supernova_*_amd64.deb
  ```
  安裝後會自動建立「教育（Education）」分類桌面圖示。反安裝請執行 `sudo apt remove cibo-supernova`。

### Android (`.apk`) 與網頁／PWA
- **Android 離線 APK**：首次安裝若提示「未知的應用程式來源」，請允許安裝即可離線使用（不需連網）。
- **PWA 離線快取未更新**：若版本升級後畫面仍為舊版，請強制重新整理（`⌘⇧R` / `Ctrl+Shift+R`），或於瀏覽器站台設定清除快取與 Service Worker。

---

## 2. 結構化錯誤碼速查表

| 錯誤碼 | 層級 | 說明 | 建議處理方式 |
| :--- | :--- | :--- | :--- |
| `CS-BOOT-001` | 桌面啟動層 | Tauri 原生視窗或 WebView 環境初始化失敗 | 確認系統 WebView 元件（Windows WebView2 / Linux WebKitGTK 4.1）已安裝後重新啟動。 |
| `CS-BOOT-002` | 前端載入層 | 前端根節點或離線資源載入異常 | 強制重新整理頁面或清除瀏覽器站台快取與 Service Worker。 |
| `CS-CORE-001` | Rust 核心層 | 原生核心發生非預期 Panic | 重新啟動應用程式；若穩定重現，請附錯誤碼與操作步驟回報。 |
| `CS-CORE-002` | 跨層 IPC | Rust IPC 或資料解析失敗 | 系統會自動降級至前端純 TS 引擎運作；若資料異常請檢查輸入格式。 |
| `CS-UI-001` | React 介面層 | 畫面渲染發生未預期錯誤（由全域 ErrorBoundary 捕捉） | 先點選「重新載入頁面」；若仍發生，點選「重設偏好並重載」清除損壞的本機設定。 |
| `CS-UI-002` | 畫布互動層 | 大規模畫布操作或圖片匯出失敗 | 適度縮減節點數量或改用桌機版／新版瀏覽器重試。 |

---

## 3. 問題回報（隱私保護與脫敏）

- 請於應用程式「系統設定」底部點選 **「問題回報 ↗」**，或於錯誤救援畫面點選 **「回報此問題（已脫敏）↗」**。
- 系統會自動預填版本號、作業系統摘要、錯誤碼與已移除本機路徑／Email 的短摘要至 [GitHub Issues](https://github.com/cibochien/cibo-supernova/issues/new)。
- 送出前請再次確認貼上的文字或截圖不包含個人隱私資訊。
