# Changelog

本專案記錄所有重要變更與版本發佈內容，供 GitHub Releases 直接引用。

## [Unreleased]

## [0.9.1] - 2026-12-31

### Fixed
- **修復樹狀圖與全畫布長按齒輪／星環重疊異常**：將 `TreeCanvas`、`LcrsView`、`FreeTreeTool` 與 `GraphNodeLayer` 的長按蓄力外環與懸停外環改為互斥渲染，根治 Swiss 工業主題（及 Geist 極客主題）長按節點時正反旋轉齒輪／十二角星同時重疊顯示的問題。
- **實機演示中斷離開補回「跳回繼續學習」按鈕**：在 `LiveAutoDemoOverlay` 中點擊「退出動畫 (ESC)」、按 `ESC` 鍵或點擊畫面任意處離開演示時，皆會自動收合上方工具面板並跳出「✨ 跳回繼續學習」浮動按鈕，讓學習流程無縫接續。

### Changed
- **一般樹轉二元樹（LCRS）上方控制列改為可收合且預設收合**：將 `LcrsView` 頂部控制列收斂為單行精簡折疊列（預設收合，保留階段名稱與快速播放／單步膠囊，零功能刪減），大幅放大多工分割視窗下的畫布操作視野。
- **自由一般樹預設置中與建立樹匯出快捷**：自由一般樹初次載入自動置中顯示；二元樹「1. 建立樹」的 `📂 匯入` 旁新增 `📤 匯出` 按鈕（與頂部列原匯出按鈕共用 Export Studio，兩者並存零衝突）。
- **實機自動操作演示體驗升級**：自由樹拉線劇本改由節點左下角 `↗` 拉線按鈕精準出發；操作 `<select>` 選單時自動展開「選單功能一覽」浮層介紹內部選項（如圖論 4 大類演算法）；聚光燈焦點框掛載 `ResizeObserver` 與互動後重算，隨選項文字寬度自動拉長／縮短。
- **手機網頁與 Android APK 專屬觸控與渲染優化（與桌機 100% 隔離）**：手機版頂部列改為兩列分層（上列中英／黑白／設定膠囊、下列可橫滑工具切換列）徹底解決兩條 Bar 互卡；新增純觸控手勢引擎 `useCanvasTouchGestures`（單指 `rAF` 平移＋雙指中心點捏合縮放）並為全站 5 大畫布補齊 `touch-none`；修正 `mobile-optimize.css` 內 `svg { touch-action: manipulation }` 搶手勢問題並針對手機降低模糊濾鏡與閒置懸停動畫耗能，桌機版維持 100% 原樣。
- **同步更新「所有功能」說明目錄**：於 `AllFeaturesPanel` 與功能目錄資料新增「程式教學」分類與 5 張新功能卡，完整補齊 `v0.9.0`～`v0.9.1` 的圖論課本級演算法與考試步驟表、程式教學 C 語言架構與 AI 提示詞、分類式 14 支實機演示、彗星 Supernova 圖示與四大風格全站對齊等說明。

## [0.9.0] - 2026-12-31

### Added
- **圖論模組全面升級（Wave 1～3）**：新增 Sollin (Borůvka) MST、AOV 拓撲排序、AOE 關鍵路徑 (CPM)、連通分量／Tarjan SCC 演算法與按需 SVG 疊層；補齊課本級表示法（加權相鄰矩陣、相鄰串列、壓縮一維陣列）、Dijkstra／Prim／Kruskal 考試步驟表與 4 組 Horowitz Ch.6 經典預設圖。
- **全新「程式教學」工具與 C 語言架構拆解**：內建 5 大資料結構互動練習、Web Worker 隔離即時執行（1500ms 防死循環）、C 語言三步驟架構卡片（`struct` → `malloc`/指標 → 遞迴/迴圈骨架）、Python 對照與一鍵複製「請教 AI 導師」提示詞。
- **分類式 14 支實機教學動畫與專題腳本**：保留全部 8 支原有劇本並新增圖論、程式教學與應用模擬共 6 支劇本，搭配類多工分頁的工具分類切換列；新增 5000 節點樹與 400 節點圖邏輯層壓力測試及 `docs/DEMO_VIDEO_SCRIPT.md`。

### Changed
- **彗星 Supernova 產品圖示與全平台 PWA 同步**：設計全新彗星 Supernova App Icon 並同步至 macOS `.icns`、Windows `.ico`、Linux／iOS／Android 與 Chrome PWA（含 `apple-touch-icon`、maskable icon 與動態分頁標題／主題色）；明確定義 🐋 鯨魚 Logo 為「CBS nova 工作室」專屬標誌，與產品 App Icon 分工不混用。
- **跨裝置排版與工具介面精簡**：強化電腦版與手機版差異化視覺間隔；樹狀圖檔案匯入縮短併入隨機產資同排；「程式教學」與「應用層面模擬」次要說明改為按需收合（零功能刪減）；實機演示節奏整體放慢至 `0.72x` 更適合教學觀看。

## [0.8.0] - 2026-12-16

### Added
- **實機自動操作演示引擎（Live Auto Demo）**：新增純 GPU 蘋果液態玻璃幽靈游標、低遮光度聚光燈、50ms 切片暫停／繼續、0.5x~2x 倍速與退出懸浮條，內建 3 支實機操作劇本（樹狀圖新增改值、Max/Min Heap、走訪與 NLR 分類著色），並整合至「自動演示與指南」。
- **非首屏工具懶載入與懸停預載**：將 `GraphVisualizerTool`、`FreeTreeTool`、`AppSimulatorTool` 改為 `React.lazy()` 動態分包並搭配側欄 `onPointerEnter` / `onFocus` 靜默預載，大幅降低主 Chunk 首屏解析負擔。

### Changed
- **Apple 玻璃主題全面精修**：更名為「Apple 玻璃（Apple Glass）」；滑鼠追蹤高光邊框擴展至歡迎導覽、聚光燈氣泡卡、左側工具抽屜與右側結構切換欄（收合時自動隱藏），並於 `useToolboxShellController` 實作單一 `rAF` 合批與 Read-then-Write 分離防掉幀；右上功能列與縮放列次要按鍵改為 Hover 才浮現；設定視窗「介面與進階」兩行化、ESC 靠右與純 GPU 方向過渡。

## [0.7.5] - 2026-12-16

### Added
- **CiBo 免費發行包裝與透明校驗**：全平台安裝包發行者與版權統一更新為 `CiBo`；CI 發行流程自動為所有平台安裝包產出 `SHA256SUMS.txt` 校驗檔；安裝中心新增「未知開發者」免卡關引導（含 macOS 一鍵複製 `xattr` 指令與 Windows SmartScreen 核對說明）。

### Changed
- **效能漏關全面封死與 Vite 分包修復**：將 `ThemeDelightOverlay` 的 `StarryWhaleFlybyOverlay` 改為 `React.lazy()` 動態載入消除主包拉入；於 `modal-surface.css` 補齊 4 處 `lite` 模式漏關（一般 Modal `backdrop-filter`、水波紋與反轉齒輪 `will-change`、蘋果淺色 `drop-shadow`）；`AppleGlassNodeOrb` 加入 `lite` 跳過與 `rAF` 合批。
- **核心外殼元件瘦身**：將 `ToolboxShell.tsx` 抽離 `useToolboxShellController.ts`、`OnboardingTour.tsx` 抽離 `useSpotlightTour.ts`，兩檔皆壓回 450 行以下，消除 ESLint `max-lines` 警告。

## [0.7.4] - 2026-12-16

### Added
- **蘋果高階模式鑽石切邊微液態玻璃與裝置效能評估**：新增 $O(1)$ 裝置效能評估（`assessDevicePerformance`）與低效能切換高階模式卡頓預警；`:root[data-skin='apple'][data-perf-mode='full']` 下大膠囊與右側視圖切換列啟用鑽石切邊微液態玻璃。
- **3D 鯨魚極客快捷鍵與全站歸位**：極客指令列新增 3D 星空鯨魚飛越（`Alt+Shift+W`），尾拍爆裂時同步觸發全站畫布歸位。

### Changed
- **歡迎導覽整理與首屏零卡頓**：`OnboardingTour` 轉為 `React.lazy()` 並延後 1 frame 掛載，主 Chunk 進一步壓降至 `455 kB`；歡迎導覽加入微液態玻璃黑白／中英快捷鈕、效能評估提示、設定關閉自動回導覽與 3 秒重播提示膠囊。
- **互動質感與 60fps 波紋優化**：下載與安裝中心升級為完整液態玻璃；蘋果節點水波紋改為純 GPU 單段無折點 60/120fps 動畫；工業（Swiss）與極客（Geist）長按 2 秒改為 2 秒線性加速反轉齒輪／星環；2D 鯨魚移除尾巴多餘線條。

## [0.7.3] - 2026-12-16

### Added
- **效能相容開關與 Beta 實驗計畫（`featureFlags.ts`）**：於系統設定新增「效能與 Beta」分頁，支援 `auto / lite / full` 效能模式（自動偵測系統減少動態／透明度降級 `lite`）與 `fresnelEdgeRefraction` Beta 實驗開關（含 Chromium 跨引擎防呆與 Safari/WKWebView 自動降級）。
- **混合菲涅爾液態玻璃與曲面高光**：於 `modal-surface.css` 實作三層漸進增強液態玻璃（`lite` 無模糊高對比、標準雙層菲涅爾高光、Beta 靜態 SVG 位移折射）；全站 Apple 圓形節點升級為滑鼠移入才顯現的不規則曲面柔光帶、強化菲涅爾雙色散折射環與加深外圈水波紋（零資料結構污染、0 新增 `!important`）。
- **雙軌防污染守門與死碼掃描（`scripts/audit-ratchet.mjs` / `knip.json`）**：建立 `.cbs-audit-baseline.json` 棘輪鎖死 `src/index.css` 行數上限（2,256 行）、無 `@layer` 之 `!important` 上限（68 條）、P0 零容忍與四檔版號對齊；對接 `npm run audit:deep` 與 `scripts/verify-autofix.mjs`。

### Changed
- **主 Bundle 載入瘦身（759 kB → 478 kB，-37.1%）**：將 11 個非首屏大型 Modal（`SettingsModal`、`HelpManualModal`、`ArchitectureInspectorModal`、`TreePerfSandboxModal` 等）改為 `React.lazy()` + `Suspense` 動態分包，徹底消除 Rollup 500 kB 警告。
- **開發者沙盒體驗升級**：所有開發者實驗室「← 返回設定」精準回到「介面與進階」分頁；`NodeLabModal` 新增 `112×112` 單顆放大特寫與高光／波紋即時對照開關。

### Fixed
- **CSS 去污染與孤兒檔清理**：移除未使用的 `CanvasExportPill.tsx` 與 `exportSvg.ts`；修正手機端 `mobile-optimize.css` 頂欄膠囊小鈕變形與玻璃模糊度鎖死；移除 `modal-surface.css` 遮罩 `!important`（改用 `:where(...)`）；補齊 `InstallCenterModal.tsx` 顯式 `dark:*`；`main.tsx` SW 註冊補 `{ once: true }`。

## [0.7.2] - 2026-12-15

### Fixed
- **聚光燈互動教學徹底修復與正名**：全面將「黑畫面互動教學」更名為「聚光燈互動教學」並同步潤飾雙語說明；改採純向量 SVG `fill-rule="evenodd"` 挖洞並將亮窗外框改用 `<span>`，徹底消除暗幕遮蔽與跨瀏覽器遮罩失效問題。
- **根除液態玻璃效果庫全域樣式污染**：自 `src/index.css` 刪除誤傷彈窗與聚光框的全域 `[role='dialog'] > div` 強制覆寫，並於 `src/styles/modal-surface.css` 拆分 `:not(.liquid-glass)` 職責（同步清理名詞百科詳解頁誤掛 class），讓所有液態玻璃彈窗完整恢復 `--glass-depth` 深淺拉桿與三套玻璃風格切換。

## [0.7.1] - 2026-12-15

### Fixed
- **操作狀態紅綠分流與搜尋未命中視覺回饋**：跨工具提示條改為正確操作顯示綠色勾勾（`✓`）且保留規則定義展開、違規操作顯示紅色驚嘆號（`!`）；搜尋（BST / BFS / DFS）未命中時，樹狀圖與鏈結串列最後檢查節點及走訪列同步標示紅色提醒。
- **資料結構邏輯攔截與知識科普**：於單向鏈結串列執行 BST 搜尋、於非 BST 結構執行 BST 搜尋，或於 LCRS 轉換視圖執行搜尋時，主動攔截並提供紅色警訊與規則科普。
- **一般樹轉二元樹（LCRS）體驗精修**：於「4. 旋轉為二元樹」旁新增獨立播放列並補齊轉換音效；懸浮播放列文字改為「回轉換」；純淨預覽模式隱藏頂部控制列；切入 LCRS 時自動收合並鎖定走訪頁籤（離開還原狀態，三連點附趣味提示）。
- **面板純 GPU 過渡動畫**：堆積陣列判定、樹形診斷與右側結構抽屜改採純 GPU 彈性彈出過渡動畫。

## [0.7.0] - 2026-12-15

### Added
- **受控自動化 AI 優化防作弊護欄（`scripts/verify-autofix.mjs`）**：整合於 `workflows/ai_autofix.toml`，內建 P0 永久禁區鎖定、維護／開發雙通道檔案數上限、防作弊語法掃描（禁止 `eslint-disable` / `@ts-ignore` / `any`）、金鑰隔離與 154 項 Vitest 測試數量棘輪。

## [0.6.2] - 2026-12-15

### Changed
- **預設深色模式**：首次啟動預設改為深色模式（Dark Mode），使用者仍可隨時切換並自動記憶偏好。

### Fixed
- **歡迎導覽視覺風格展示動畫與圓角過渡**：補回經典 Slate 暖橘光環呼吸與 Apple 紙白雙層水波紋擴散動畫；修正「視覺風格介紹」懸停圓角裁切並加上流暢展開／收合過渡動畫與旋轉箭頭。

## [0.6.1] - 2026-12-15

### Added
- **主題自適應向量圖示系統（`ThemeIcon`）**：經典 Slate 主題保留親切 Emoji；`Apple 紙白`、`Linear 極致`、`Swiss 工業` 自動切換為對應單色向量 SVG 圖示，提升非經典主題視覺一致性。
- **開發者監察報告擴充**：架構監測報告新增「Top 10 最大檔案（有效行數）」與「離線健康快照（`npm run snapshot:health`，自動偵測 `FRESH` / `STALE` / `NOT_RUN`）」，零拖慢 Vite HMR。
- **手機端安裝包針對性優化**：新增獨立 `mobile-optimize.css`，為 Android APK / iOS IPA / 手機 PWA 補齊瀏海與底部手勢條安全區（`env(safe-area-inset-*)`）、消除 300ms 點擊延遲、防 iOS 輸入框自動放大，並將手機端玻璃模糊上限降至 8px 維持 60fps。

### Fixed
- **介面質感與對比度修復**：獨立 `modal-surface.css` 解決五大彈窗透字問題並強化歡迎導覽淺色模式對比度；二元樹與圖論上方控制列預設收合以放大畫布可視空間；統一全站主題名稱與彈窗關閉鍵（`✕`）。
- **互動與版面修復**：底部彩蛋懸浮膠囊改停靠右下角避免橫跨 2P/4P 分割線、修正 4P 空視窗尾部多餘 `·`、修復極速指令列支援搜尋 `4P`/`Alt+W` 徽章並阻擋背景點擊穿透、釐清 Huffman 8-bit 壓縮率基準標示。

## [0.6.0] - 2026-12-15

### Added
- **全新啟動歡迎導覽與互動說明書系統**：啟動導覽擴充為 4 大入口（說明書、黑畫面聚光燈教學、名詞圖解百科、自動示範動畫）並加入可展開的「四大視覺風格展示」（含各主題專屬字體、Emoji、按鍵與節點動畫預覽）。
- **說明書全功能圖解目錄與零干擾跳轉**：說明書精簡為 5 大主分頁，新增「📚 所有功能」收錄 18 項完整操作指南、純 SVG 示意圖與中英即時搜尋，點擊「跳轉至工具」可在不影響畫布資料下切換並高亮提示 3 秒；同步內建「📖 名詞圖解」與「🎬 自動示範」動畫。
- **二元樹靈動島虛影新增與真隨機產樹**：懸停二元樹節點「+」泡泡即呈現彈性分離與半透明虛影預覽（輸入文字即時同步），並升級不重複整數洗牌真隨機產樹與流暢抹除綻放過場。
- **三套液態玻璃光學風格與四大主題專屬節點外圈**：系統設定重整為「外觀風格／介面與進階／更新日誌」三大分頁，支援原生液態、微色散水晶、極簡柔霧三套光學與可收合預覽條；同步新增 Swiss 12 齒旋轉機械齒輪與 Linear 極客單層 12 尖角旋轉星環外圈。
- **魔幻 3D 星空鯨魚彩蛋**：連點 `cibo` 品牌鋼印或透過 `⌘K` 召喚時，隨機呈現經典紫光鯨魚或全新 3D 魔幻星空鯨魚（真實鯨皮紋路、流動星河、伴游星魚、四色流星雨與空間破碎瞬衝特效及原生合成音效）。

### Fixed
- 黑畫面聚光燈教學改採單一全螢幕 SVG `<mask>` 與 `rAF` 同步插值，徹底修正 Safari/WKWebView 亮窗與發光框錯位；匯入檔案跳窗改用 Portal 避免被多工視窗裁切。

## [0.5.0] - 2026-12-14

### Added
- **全新第四工具「應用層面模擬」**：內建「無損壓縮（Huffman Tree）」與「即時搜尋補全（Trie）」互動模擬，支援一鍵將即時生成的樹結構匯入二元樹（LCRS）或自由多叉樹自動渲染置中。
- **Apple 液態玻璃節點與全主題玻璃深度控制**：全站升級液態玻璃光學折射與設定內玻璃深淺即時預覽拉桿；Apple 主題全視圖套用磁吸流光玻璃球、暖橘水波紋與亮綠長按讀秒圈。
- **主題專屬過場、魔法書語言切換與實用彩蛋**：新增深淺色流光／日出過場、中英切換魔法書特效；Linear `⌘K` 極速指令列、Swiss 棘輪齒輪調速、經典 Slate「講義白紙」純白截圖模式與品牌鋼印彩蛋。
- **演算法學習與畫布互動強化**：二元樹新增 NLR／層級著色與動態聚焦子樹；圖論新增課本記法 `(v, a)` / `<v, a>` 一鍵生圖與節點拉線接點；新增自由一般樹跨工具貼上至 LCRS、不合理操作規則定義卡、左下資訊卡收合與懸浮播放／暫停膠囊。
- **全平台原生安裝優化與故障排查維運通道**：優化 macOS DMG 拖曳引導、Windows NSIS 多語免管理員安裝與 Linux `.deb` 桌面分類；內建結構化錯誤碼（`CS-BOOT/CORE/UI-*`）、全域救援畫面、`docs/TROUBLESHOOTING.md` 與強制脫敏 GitHub Issues 回報入口。

### Fixed
- 樹狀圖、自由一般樹與 LCRS 連線端點內縮至節點圓周外緣，徹底消除 Apple 半透明玻璃節點內部透出底層線段的問題。
- 修正鏈結串列視圖琥珀橘路徑高亮、平板 PWA 視口鎖定、手機頂部列橫向滑動防擠壓，並統一各工具頂部列長按清空鍵與下載中心 OS Logo。

## [0.4.2] - 2026-12-08

### Added
- **圖論流光脈衝邊**：走訪／最短路徑時，目前活動邊會有一條流動虛線（`stroke-dashoffset`，僅掛載於活動邊，$O(1)$；速度連動動畫速度並尊重「減少動態效果」設定）。

### Changed
- **自由一般樹新節點 ID 改為確定性序號**（核心層不再依賴系統時鐘，避免極端情況下 ID 衝突）。
- 補強自由樹「拉線接節點」防成環單元測試（測試基線 107 項）。

## [0.4.1] - 2026-12-08

### Added
- **樹狀圖安全「清空畫布」鍵**：於「隨機產生」右側新增長按 0.8 秒蓄力清空畫布鍵（附 L4 鈍擊音效，中途放開立即取消防誤觸）。
- **液態玻璃果凍回彈與多工佈局 1→4 輪播預覽**：點擊任何液態玻璃膠囊按鍵時整顆膠囊同步彈性回彈；滑鼠懸停多工切換鍵時每 `420ms` 彈簧輪播預覽 `1 → 2 → 3 → 4` 分割圖示。

### Changed
- **四大視覺主題結構差異再強化**：Apple 紙白升級為奶油珍珠柔光漸層＋全圓潤膠囊按鈕＋蘋果藍；Linear 極致升級為 `24px` 銳利建築方格網線＋`3px` 極小直角＋0 陰影純黑白。
- **全站剩餘陳年按鍵全面統一**：升級下載中心卡片、走訪／搜尋列、BST／堆積增刪與建堆鍵、檔案匯入鍵為統一觸覺按鍵系統。

### Fixed
- 修復跨平台下載中心安裝包按鍵因瀏覽器攔截跨網域程式化點擊導致無法下載的問題（改為原生 `<a target="_blank">` 直連並保留即時提示）。

## [0.4.0] - 2026-12-08

### Added
- **四大個性視覺主題 × 完整相容深淺色切換（4 × 2 = 8 種高對比組合）**：
  - **經典 Slate**：完整保留親切 Emoji 語彙（頂部 `✨ / ☀️🌙 / 🌐 / 📥 / ❓ / ⚙️` 與多工頁 `🌳 / 🕸️ / ✨`）。
  - **Apple 紙白**：溫潤象牙紙白 `#F7F5F0`（深色曜石黑 `#09090B`）、22px 建築點陣、`SF Pro` 排版、高透毛玻璃頂部列與蘋果藍單點語意色。
  - **Linear 極致**：純白／純黑零陰影極致銳利 1px 髮絲線風格。
  - **Swiss 工業**：工業暖灰 `#ECEAE4`（深色啞光炭 `#141413`）、16px 工程座標格點、等寬字體、單點國際橘 `#FF5500` 與機械鍵帽硬底手感。
- **光學級雙層 Apple 液態玻璃（Liquid Glass）與頂部微互動**：
  - 小浮動膠囊採 `.liquid-glass`（動態追尋滑鼠折射光斑 `--lg-x/--lg-y`、點擊彈性回彈 `liquid-glass-rebound`）；大按鍵與多工選擇卡採 `.liquid-glass-soft`（柔霧層次不搶戲）。
  - 頂部右側 6 顆專屬 Hover 微互動：純淨預覽冒出小星星、太陽 ↔ 月亮預覽變換、EN ↔ 中文垂直翻轉、下載箭頭向下點頭、問號冒出小問號、齒輪順時針旋轉 `90°`。
  - 黑白切換新增「太陽光破曉降下 ↔ 夜幕降臨」全畫面柔光過場動畫，以及全站跳窗縮放過渡、側欄／右側抽屜／上方控制面板絲滑收合。
- **全站四層分層觸覺音效與情境按鍵全面實裝**：
  - 單一全域事件委派自動依層級發聲（L1 頂部殼層水晶滴答 / L2 頁籤軟卡榫 / L3 動作微點擊 / L4 危險鈍擊，皆帶 $\pm 3.5\%$ Multi-sampled 音高抖動）。
  - 全面實裝幾何形變 `PlayPauseButton`（含多視窗「全部播放」）、自動整理 360° 旋轉、瑞士反白（套用建樹）、機械鍵帽（隨機產生）、複製形變勾勾（樹狀圖 & 自由樹）、物理磁吸（新樹）、長按 0.8s 安全清空、滑動膠囊分段切換。
- **統一多頁面匯出（Export Studio）與系統設定中心**：
  - 將圖片匯出抽離至頂部單一下載圖示，可勾選 1～4 個視窗批量匯出 PNG / SVG（含自由一般樹）。
  - 新增齒輪「系統設定」彈窗，內建精簡版 **`v0.1.0` ～ `v0.4.0` 全歷程更新日誌** 與可折疊「開發人員選項（收納 UI 動效與按鍵實驗室）」。

### Changed
- **時間與空間複雜度再收斂**：
  - `FreeTreeTool` 節點懸停路徑改複用既有 `nodeMap`（$O(N) \to O(H)$）；`LinkedListView` 預建 `parentEdgeByChild` 索引表（懸停 $O(N) \to O(H)$）。
  - `TreeVisualizerTool` 的 `inspectorMap` 改為僅在樹狀圖視圖建立（節省 $O(N)$ 時間與空間）；拖曳中跳過全域液態玻璃追光查詢；所有計時器與 `requestAnimationFrame` 於元件卸載時完整清理零洩漏。

## [0.3.3] - 2026-12-08

### Added
- **1 / 2 / 3 / 4 圖多工視窗系統**：
  - 頂部單一精簡 Bar 整合 4 款 SVG 佈局切換（`1 圖 / 2 圖 / 3 圖 / 4 圖`）、拖曳調整上下左右分割比例、單一放大（`⤢ / ⤡`）、最小化（`—`）、`✨ 純淨預覽` 與多視窗 **`☑ 同時播放`** 廣播控制。
  - 新視窗選擇器提供三顆大按鈕（樹狀圖 / 圖論 / 自由一般樹）與細項展開，選定視圖進入後右側抽屜自動收合以最大化畫布。
  - 3 / 4 圖模式透過 React Portal 將焦點視窗控制列投射至上方共用 Bar，其餘格子維持 100% 純畫布。
- **全新三號工具「自由一般樹（Free Tree）」**：
  - 支援不限分枝數的一般樹與森林（多棵樹）、自由拖曳節點、一鍵 `↺ 自動整理`、左鍵長按框選（整批移動／複製貼上／Delete 刪除）、右鍵或中鍵隨時平移畫布，以及拖曳左下角 `🔗` 接頭拉線接節點（自動防成環）。
- **全視圖直接節點編修與 Canva 風格微互動**：
  - 同步低飽和 Hover `+ / ×` 按鈕、節點呼吸與雙層光暈漣漪（$O(1)$ GPU 合成層）、根節點 → Hover 節點琥珀金路徑高亮、長按 2 秒蓄力環彈簧改值（BST / Max-Heap / Min-Heap 自動規則防呆），以及跨視窗 `Cmd/Ctrl + C / V` 複製貼上。
- **內建雙語《操作說明書》與因材施教「新手懸停提示」開關**：
  - 頂部右側新增 `?` 五大分頁雙語手冊，並內建可記憶於 `localStorage` 的新手懸停提示開關（僅作用於精選進階按鍵，關閉時零 DOM 負擔，不干擾畫布節點）。
- **Multi-sampled 觸覺音效與物理彈簧 Motion Tokens**：
  - Web Audio 音效加入 $\pm 3.5\%$ / $\pm 1.5\%$ 音高隨機微調消除機械感；新增 `--ease-spring` / `--ease-snappy` 物理曲線與 `prefers-reduced-motion` 無障礙護欄。

### Changed
- **介面精簡與去重**：移除樹狀圖重複的「節點介紹」鈕與三工具重複的「縮放列」鈕；圖論與樹狀圖統一支援點擊當前頁籤收合面板；樹狀圖第 3 頁籤更名為更直覺的 `3. BST / 堆積`（`3. BST & Heap`）。
- **手動輸入強化**：樹狀圖層序輸入完整支援純空格、純逗號以及逗號與空格混用分隔（同時保留引號字串與 CSV 空欄位）。
- **渲染與計算效能優化**：`TreeVisualizerTool` 的 `pointerLayout`、`flattenedList`、`classification`、`heapAnalysis` 改為依視圖／面板狀態 Lazy Memo；補齊同步播放 `useEffect` 依賴陣列；多視窗分割拖曳加入 `requestAnimationFrame` 節流。

### Fixed
- 修正單向鏈結串列視圖在 Lazy Memo 後因誤判空樹導致無法渲染與自動置中的問題。

## [0.3.2] - 2026-12-05

### Added
- **跨工具畫布互動與結構全面統一（Phase 8E）**：
  - 抽離共用 `CanvasZoomBar`（縮小 `−` / `100%` / 放大 `+` / `置中適應`）、`CanvasExportPill`（左灰 SVG ｜ 右靛藍 PNG ＋ 防連點匯出狀態）與 `PlayStateOverlay`（播放／暫停中央動態徽章）。
  - 圖論模擬器補齊**空白處拖曳平移（Pan）、滾輪縮放（Zoom）、一鍵置中適應**、反向視埠座標換算（縮放平移後拖曳與新增節點依然精準跟手）、左下角浮動圓角圖例與**右側貼邊可收合資料結構抽屜（`▶ / ◀`）**。
  - **跨平台下載中心與 CI 打包擴充（含 Android `.apk` 與 Linux `.AppImage`）**：下載中心升級為 5 大平台卡片（PWA、macOS `.dmg`、Windows `.exe`、Android `.apk`、Linux `.AppImage`），並於 `release.yml` 啟用 Linux 打包與獨立離線 Android `.apk` 自動編譯掛載管線。

### Changed
- **演算法與渲染複雜度再壓低**：
  - 將圖論 `MinHeap` 升級為支援 `O(log V)` 原地 `decreaseKey` 的 **`IndexedMinHeap`**，空間複雜度由 `O(E)` 嚴格收斂至 `O(V)`，並移除每步 `O(E log E)` 快照重排（降至 `O(V)`）；Kruskal 收齊 `V - 1` 條邊即提前終止。
  - 解耦圖論「拓撲結構」與「節點座標雜湊表」，拖曳節點（120Hz）時僅 `O(1)` 更新座標，演算法重算次數降為 `0`。
  - 消除樹狀圖重複呼叫 `parseTreeText` 與待插入錨點 `O(N)` 線性查找（改為 `O(1)` `Map` 索引）。

### Fixed
- 修正圖論匯出按鈕顏色不一致與裁切問題（支援 `[data-export-content="true"]` 全視圖自動計算包圍盒匯出）。
- 修復 `LinkedListView` 與 `LcrsView` 滾輪縮放的 passive event listener 警告，補齊樹狀圖 `R` 鍵重置快捷鍵與全區英文模式（`EN`）殘留中文字串，並移除 `public/downloads` 舊版 3MB 殘留檔。

## [0.3.1] - 2026-12-05

### Added
- **跨工具共用播放控制列與匯出模組（Phase 8D-2）**：
  - 抽離共用 `src/shell/PlaybackBar.tsx`、`src/shell/playbackSpeed.ts` 與 `src/shell/exportSimpleSvg.ts`，統一樹狀圖模擬器與圖論模擬器的播放／暫停鍵、單步、重設、跳至結尾、連續音量拉條與連續動畫速度拉條（同步支援 `↑ / ↓` 動態調速快捷鍵）。
  - 圖論模擬器新增可收合「演算法名詞與複雜度白話卡」（`glossary.ts`）、播放列「重設圖形」快捷鍵與畫布右下角「匯出 SVG / PNG」（含 PNG `4096px` / `16M px` 防呆降倍率）。
  - 補齊播放速度邊界與圖論中英詞典／白話卡單元測試。

### Changed
- **圖論模擬器版面與視覺對比精修**：
  - 統一滿版三層工具列結構（`1. 演算法模擬 / 2. 編輯圖形` 主頁籤、單一控制面板、共用播放列）與全區按鍵音效。
  - 加深淺色模式側欄與頁籤字色、側欄模擬器按鈕外框、深色模式頁籤 hover 與淺色模式深色切換鍵 hover 反白；精簡副標題為「資料結構互動教學」並收斂樹狀圖重複資訊與輸入格式 hover 提示。

### Fixed
- 修正圖論畫布匯出獨立 SVG / PNG 時，因依賴外部 Tailwind class 導致節點與權重框退回全黑的問題（改為顯式 SVG 色彩與字級屬性）。

## [0.3.0] - 2026-12-05

### Added
- **二號工具：圖論模擬器（Phase 8A / 8B / 8C）**：
  - 支援 4 組教學預設圖（無向連通、有向加權、不連通、負權重邊測試）與手動新增節點、兩點連線、拖曳排版、有向箭頭與自環弧線。
  - 實作 **BFS（Queue）**、**顯式 Stack DFS**、**Dijkstra 最短路徑（Min-Heap + 負權重防呆）** 與 **Prim / Kruskal 最小生成樹（MST + 路徑壓縮按秩合併 Union-Find 並查集 + 有向圖防呆）**。
  - 右側同步呈現即時 Queue / Stack / Min-Heap / Union-Find 資料結構狀態、已造訪順序、MST 累計總權重與 `dist[] / prev[]` 距離表。
- **跨工具共用播放系統收斂（Phase 8D）**：
  - 將 Web Audio 音效引擎（`src/shell/sound.ts`）、純 reducer 單通道播放狀態機（`src/shell/useStepPlayback.ts`）與全域鍵盤快捷鍵（`src/shell/usePlaybackShortcuts.ts`）收斂至 `src/shell/`。
  - 圖論模擬器接入空白鍵／方向鍵／`R` 快捷鍵、可靜音音效開關與 `--anim-duration` 連動 SVG 過渡動畫。

### Changed
- **側欄分類與工具命名重構**：緊扣「樹 ↔ 圖 ↔ 資料結構互動教學」主軸，側欄新增「樹與圖形資料結構 / Trees & Graphs」分類群組、統一雙語工具名稱與簡介並納入雙語一致性測試。

### Fixed
- 修正圖論模擬器頂部控制列在窄視窗下與右上角深色／語言切換浮動膠囊重疊的問題。

## [0.2.1] - 2026-12-05

### Added
- **完整中英雙語支援（Phase 7A）**：補齊下載中心卡片與提示、一號工具（樹狀圖模擬器）所有頁籤、播放列、走訪搜尋、增刪、結構抽屜、樹型診斷與堆積視圖的英文翻譯，並新增下載清單雙語一致性測試。
- **輕量 `Result<T, E>` 與單一播放狀態機（Phase 7B）**：新增 `src/shell/result.ts`、`parseTreeTextSafe`，並將 `TreeVisualizerTool.tsx` 三組播放狀態與計時器收斂為單一互斥狀態機（`playbackMachine.ts` + `usePlaybackMachine.ts`）。

### Changed
- **品牌與網址更名為 `Cibo Supernova`**：更新網頁標題、PWA 名稱、側欄品牌標籤、Tauri 桌面程式與安裝包名稱（`Cibo.Supernova_*`），並同步指向新 GitHub Repo（`cibochien/cibo-supernova`）。
- **下載連結與工具徽章自動同步版本號**：`src/shell/downloads.ts` 與 `src/tools/tree-visualizer/index.ts` 改為自動讀取 `package.json` 版本號（`v0.2.1`）。

### Fixed
- 修正走訪／搜尋／操作步驟序列在 `overflow-x-auto` 下上緣外框被裁切的問題（改用 `py-1`）。
- 補齊深色模式 `bg-pink-50/100`、`text-pink-700/800/900` 與 `bg-emerald-50/60` 高對比覆寫。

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
