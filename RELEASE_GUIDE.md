# Cibo Supernova — 發版同步與 Release Log 規範 (`RELEASE_GUIDE.md`)

> 本手冊為升版、推送網頁與打包全平台安裝包的**強制執行 SOP**。  
> 凡推出新版本（Patch / Minor / Major），**必須依序完成以下全部步驟**，並由 `npm run verify` 內的確定性版本同步測試自動防呆把關。

---

## 1. 版本號與日誌同步清單（必改 6 處）

每次升版至 `X.Y.Z` 時，必同步更新以下檔案（缺少任一項，`npm run verify` 將直接 Hard-Fail）：

| # | 檔案路徑 | 同步內容 |
| :-: | :--- | :--- |
| 1 | `package.json` | `"version": "X.Y.Z"`（**單一事實來源**） |
| 2 | `src-tauri/tauri.conf.json` | `"version": "X.Y.Z"` |
| 3 | `src-tauri/Cargo.toml` | `[package]` 區段 `version = "X.Y.Z"` |
| 4 | `public/sw.js` | `const CACHE_NAME = 'cibo-supernova-vX.Y.Z';`（強制刷新 PWA 離線快取） |
| 5 | `CHANGELOG.md` | 於最上方新增 `## [X.Y.Z] - YYYY-MM-DD` 精簡條目 |
| 6 | `src/shell/releaseNotes.ts` | 於 `RELEASE_NOTES` 陣列最前方新增中／英雙語版本紀錄（供設定中心「更新日誌」即時顯示） |

> **下載連結自動定錨**：`src/shell/downloads.ts` 會自動讀取 `package.json` 的 `version`，將所有安裝包連結定錨至  
> `https://github.com/cibochien/cibo-supernova/releases/download/vX.Y.Z/...`（已納入自動化測試驗證）。

---

## 2. 驗證與推版指令（缺一不可）

```bash
# 1. 更新開發者監測面板的語言與程式碼統計（隨版本提交，零污染）
npm run generate:lang-stats

# 2. 型別檢查 + ESLint + 單元測試（含 6 處版本同步與下載定錨防呆測試）
npm run verify

# 3. Rust Clippy + 單元測試（同步對齊 src-tauri/Cargo.lock 版本號）
npm run verify:rust

# 4. 正式版打包驗證
npm run build

# 5. 隱私掃描（確認零本機使用者路徑與敏感資訊）
git diff --cached | grep -iE "/Users/[^<]|/home/[^<]" || echo "CLEAN"

# 6. 提交版本並建立 Tag
git add -A
git commit -m "chore(release): bump version to vX.Y.Z"
git tag vX.Y.Z

# 7. 對齊最新 HEAD 產生本機離線健康快照（使監測面板顯示 FRESH）
npm run snapshot:health

# 8. 同時推送 main（觸發 GitHub Pages 網頁更新）與 vX.Y.Z（觸發全平台安裝包 CI 打包）
git push origin main vX.Y.Z
```

- **推送 `main`** → 自動觸發 `.github/workflows/deploy-pages.yml`，更新線上網頁版與 PWA。
- **推送 `vX.Y.Z`** → 自動觸發 `.github/workflows/release.yml`，自動編譯並上傳 macOS (`.dmg`)、Windows (`.exe`)、Linux (`.AppImage` / `.deb`)、Android (`.apk`) 至 GitHub Draft Release。
- 若剛完成階段性開發，同步更新 `HANDOFF.md` 的版本號與測試基線數。

---

## 3. GitHub Release Log 強制輸出格式

推版完成後，**必須在回覆中直接附上一份可直接複製貼上至 GitHub Releases 的精簡 Release Log**，格式如下：

````markdown
## Cibo Supernova vX.Y.Z — <一句話版本標題>

### 重點更新
- **<分類一>**：<精簡描述，1 句講清使用者有感的改動>
- **<分類二>**：<精簡描述>
- **<修復與優化>**：<精簡描述>

### 下載與線上使用
- **線上網頁版 / PWA**：<https://cibochien.github.io/cibo-supernova/>（已自動同步）
- **離線安裝包**：請見下方 Assets（macOS `.dmg` / Windows `.exe` / Linux `.AppImage` / Android `.apk`）
````

---

## 4. 緊急回滾 SOP（若標籤誤推或 CI 失敗需撤回）

```bash
# 刪除本地與遠端錯誤標籤（切勿 force-push main，改用新 commit 修復後重打標籤）
git tag -d vX.Y.Z
git push origin :refs/tags/vX.Y.Z
```
