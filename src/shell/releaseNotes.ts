export interface ReleaseLogEntry {
  readonly version: string;
  readonly date: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly highlightsZh: readonly string[];
  readonly highlightsEn: readonly string[];
}

/**
 * 精簡版全歷程更新日誌（v0.1.0 ～ v0.9.1），供設定中心直接查閱。
 */
export const RELEASE_NOTES: readonly ReleaseLogEntry[] = [
  {
    version: '0.9.1',
    date: '2026-12-31',
    titleZh: '長按齒輪重疊修復 × 演示繼續學習引導 × LCRS 折疊控制列 × 全功能目錄更新',
    titleEn: 'Long-Press Ring Fix · Demo Resume Pill · Collapsible LCRS Bar · Updated Feature Catalog',
    highlightsZh: [
      '修復樹狀圖、LCRS、自由樹與圖論畫布長按節點時，Swiss 工業齒輪（及 Geist 星環）與懸停外環同時重疊旋轉的顯示異常。',
      '實機自動操作演示全面升級：所有離開路徑皆跳出「✨ 跳回繼續學習」；自由樹拉線改由 ↗ 拉線按鈕出發；下拉選單自動展開項目一覽介紹；聚光燈焦點框隨元素寬度動態拉長／縮短。',
      '一般樹轉二元樹（LCRS）上方工具列改為可折疊收合且預設收合；自由一般樹預設自動置中；建立樹「匯入」旁新增「匯出」快捷鈕（保留頂部原按鈕）。',
      '同步更新說明書「所有功能」頁面，新增「程式教學」分類並補齊 v0.9.0～v0.9.1 全部新工具與功能操作卡片。',
      '手機網頁與 Android APK 專屬優化（桌機零影響）：頂欄分上下兩列、根治手機右側排版溢位、全站 5 畫布支援單指 rAF 平移與雙指捏合縮放，並補齊 Android APK 彗星圖示。',
      '五檔效能系統（預設平衡檔：自動／低／平衡／高／超高）與四大風格質感升級：自訂彩色分類下拉選單、蘋果七彩色散字樣與淡莫蘭迪藍版號、開發者可拖移即時 FPS 監測 HUD 與「匯出與下載」整合彈窗。',
    ],
    highlightsEn: [
      'Fixed overlapping hover & long-press gear/star rings across Tree, LCRS, Free Tree, and Graph canvases when holding nodes.',
      'Upgraded Live Auto Demos: added "Back to Learning" pill on every exit path, started Free Tree drag-linking directly from the ↗ handle, added dropdown option overview popups, and dynamically resized spotlight frames.',
      'Made the LCRS top toolbar collapsible and collapsed by default, auto-centered Free General Tree on load, and added an Export button next to Import (preserving the top bar button).',
      'Updated the All Features manual catalog with a new Code Lab category and cards covering all v0.9.0–v0.9.1 algorithms, C architecture guides, 14 live demos, and Comet Supernova branding.',
      'Mobile Web & Android APK exclusive upgrades (desktop untouched): two-row header, zero right-edge overflow, rAF single-finger pan & two-finger pinch-zoom across all 5 canvases, plus full Comet Supernova icons in Android APK.',
      '5-tier performance system (Balanced by default: Auto/Low/Balanced/High/Ultra), draggable Dev Telemetry HUD, themed dropdowns with color-coded groups, Apple prism wordmark & Morandi blue version badge, and redesigned Export & Download modal.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-31',
    titleZh: '圖論課本級升級 × 程式教學 C 架構 × 彗星 Supernova 全平台圖示',
    titleEn: 'Textbook Graph Suite · Code Tutorial & C Architecture · Comet Supernova Icon',
    highlightsZh: [
      '圖論模組升級：新增 Sollin MST、AOV 拓撲、AOE 關鍵路徑 (CPM)、連通性/Tarjan SCC、課本三表示法、考試步驟表與 Horowitz Ch.6 經典預設圖，並強化手機 RWD 與電腦版視覺間隔。',
      '全新「程式教學」工具：支援 Web Worker 隔離即時執行 JS、5 大單元 C 語言三步驟架構卡片與骨架、Python 對照與零 API 消耗「請教 AI 導師」提示詞；同步精簡程式教學與應用模擬版面（零功能刪減）。',
      '全新彗星 Supernova 軟體圖示同步至全平台安裝包與 Chrome/iOS PWA（含動態分頁標題），並擴充為 14 支分類式實機教學動畫與 0.72x 舒緩節奏。',
    ],
    highlightsEn: [
      'Graph module upgrade: Sollin MST, AOV Topo, AOE CPM, CC/Tarjan SCC, textbook matrix/list/packed representations, exam step tables, Horowitz Ch.6 presets, and refined desktop/mobile spacing.',
      'New Code Tutorial tool with Web Worker JS sandbox, 3-step C architecture cards & skeletons, Python reference, and zero-API AI tutor prompt, alongside cleaner collapsible layouts for Code Tutorial and App Simulator.',
      'New Comet Supernova App Icon synced across all desktop/mobile installers and PWA (with dynamic tab titles), plus 14 categorized live auto-demo scripts at a calmer 0.72x pace.',
    ],
  },
  {
    version: '0.8.0',
    date: '2026-12-16',
    titleZh: '實機自動操作演示引擎 × Apple 玻璃追蹤切邊 × 工具懶載入',
    titleEn: 'Live Auto Demo Engine · Apple Glass Reactive Border · Lazy Tool Chunking',
    highlightsZh: [
      '全新實機自動操作演示引擎：蘋果液態玻璃幽靈游標、低遮光度聚光燈、暫停／繼續與 0.5x~2x 倍速，內建 3 支實機操作劇本並移除舊假沙盒。',
      '主題更名為「Apple 玻璃」，全框滑鼠追蹤高光邊框擴展至導覽、抽屜與結構切換欄（收合隱藏），並以 rAF 合批與讀寫分離防止掉幀；右上功能列與縮放列按鍵改為 Hover 才浮現。',
      '非首屏工具（圖論模擬器、自由一般樹、應用層面模擬）改為 React.lazy() 分包＋懸停預載，顯著縮減主 Chunk 體積。',
    ],
    highlightsEn: [
      'New Live Auto Demo engine with GPU liquid-glass ghost cursor, low-dim spotlight, pause/resume, 0.5x–2x speed control, and 3 live scripts replacing the old mock sandbox.',
      'Renamed theme to Apple Glass with pointer-reactive bevel borders across onboarding, drawers, and expanded structure rail (rAF-batched read-then-write), plus hover-only capsule action/zoom buttons.',
      'Code-split non-initial tools (Graph Visualizer, Free Tree, App Simulator) via React.lazy() with hover/focus preloading to reduce main bundle size.',
    ],
  },
  {
    version: '0.7.5',
    date: '2026-12-16',
    titleZh: '效能漏關封死 × CiBo 免費發行包裝 × 核心外殼瘦身',
    titleEn: 'Lite Perf Leak Fixes · CiBo Free Release Packaging · Shell Slimming',
    highlightsZh: [
      '修復 ThemeDelightOverlay 靜態匯入導致的 Vite 分包失效，並封死 modal-surface.css 4 處 lite 模式漏關與 AppleGlassNodeOrb 高頻排版讀取（rAF 合批 + lite 跳過）。',
      '全平台安裝包發行者統一為 CiBo，CI 發行流程自動附掛 SHA256SUMS.txt 校驗檔，安裝中心新增 macOS 一鍵複製解除隔離指令與 Windows 免卡關引導。',
      '將 ToolboxShell 與 OnboardingTour 抽離為獨立子 Hook，雙雙壓回 450 行以下，消除 ESLint max-lines 警告。',
    ],
    highlightsEn: [
      'Fixed Vite chunking leak in ThemeDelightOverlay via React.lazy(), closed 4 lite-mode CSS leaks in modal-surface.css, and added rAF batching + lite bypass to AppleGlassNodeOrb.',
      'Unified installer publisher/copyright to CiBo, added automatic SHA256SUMS.txt generation in release CI, and added macOS/Windows first-launch trust guidance in Install Center.',
      'Extracted useToolboxShellController and useSpotlightTour hooks to bring ToolboxShell and OnboardingTour under 450 lines with zero max-lines warnings.',
    ],
  },
  {
    version: '0.7.4',
    date: '2026-12-16',
    titleZh: '蘋果鑽石切邊玻璃 × 60fps 純 GPU 波紋 × 歡迎導覽零卡頓升級',
    titleEn: 'Apple Diamond-Bevel Glass · 60fps GPU Ripples · Zero-Jank Onboarding',
    highlightsZh: [
      '新增 O(1) 裝置效能評估與低效能卡頓預警；蘋果主題高階模式於大膠囊與右側視圖切換列啟用鑽石切邊微液態玻璃。',
      '歡迎導覽導入微液態玻璃黑白／中英切換、設定關閉自動回導覽與 3 秒提示膠囊，並以 React.lazy() + rAF 延後掛載消除首屏卡頓（主包壓降至 455 kB）。',
      '安裝中心全面液態玻璃化、蘋果節點波紋升級 60fps 純 GPU 單段動畫、工業／極客長按 2 秒改為線性加速反轉、3D 鯨魚接入極客 Alt+Shift+W 與尾拍全站歸位。',
    ],
    highlightsEn: [
      'Added O(1) device performance assessment with low-end warnings and Apple Full-mode diamond-bevel micro liquid glass on major capsules and view switchers.',
      'Polished Welcome Guide with micro-glass theme/locale toggles, return-on-settings-close flow, 3s replay toast, and lazy + rAF mounting to eliminate startup jank (455 kB main chunk).',
      'Upgraded Install Center to Liquid Glass, tuned 60fps GPU-only ripples, switched Swiss/Geist 2s hold to accelerating reverse spin, and wired 3D Whale Alt+Shift+W + fit-all.',
    ],
  },
  {
    version: '0.7.3',
    date: '2026-12-16',
    titleZh: '混合菲涅爾液態玻璃 × 效能與 Beta 開關 × 主包瘦身 37%',
    titleEn: 'Hybrid Fresnel Liquid Glass · Perf/Beta Flags · 37% Bundle Slimming',
    highlightsZh: [
      '系統設定新增「效能與 Beta」分頁（auto / lite / full 效能模式與菲涅爾邊角折射 Beta 實驗，自動保護舊機與 Safari/WKWebView）。',
      '全站 Apple 圓形節點升級為滑鼠移入才顯現的不規則曲面柔光帶、強化菲涅爾雙色散折射環與加深外圈水波紋；開發者實驗室返回設定精準回到原分頁。',
      '11 個非首屏大型 Modal 導入 React.lazy() 動態分包，主 Chunk 由 759 kB 壓降至 478 kB（-37.1%）；同步完成 CSS 去污染與雙軌防污染守門。',
    ],
    highlightsEn: [
      'Added Perf / Beta tab in Settings (auto / lite / full performance modes and Chromium-guarded Fresnel edge refraction Beta).',
      'Upgraded Apple circular glass nodes with hover-only organic specular bands, vivid Fresnel refraction rims, and bolder ripples; Lab back buttons now return to the Interface tab.',
      'Code-split 11 heavy non-first-paint modals with React.lazy(), cutting the main bundle from 759 kB to 478 kB (-37.1%), alongside CSS decontamination and dual-track audit guardrails.',
    ],
  },
  {
    version: '0.7.2',
    date: '2026-12-15',
    titleZh: '聚光燈互動教學修復 × 液態玻璃效果庫去污染',
    titleEn: 'Spotlight Tour Fix · Liquid Glass Style Decontamination',
    highlightsZh: [
      '「黑畫面互動教學」全面正名為「聚光燈互動教學」，暗幕改採純向量 SVG evenodd 挖洞並隔絕全域樣式干擾，徹底修復聚光亮窗顯示問題。',
      '根除 src/index.css 與 modal-surface.css 對液態玻璃彈窗的全域覆寫污染，所有液態玻璃彈窗恢復支援深淺拉桿（--glass-depth）與三套玻璃風格即時切換。',
    ],
    highlightsEn: [
      'Unified naming to Spotlight Tour, migrated cutout dimming to pure vector SVG evenodd paths, and isolated the highlight ring from global dialog styles.',
      'Removed global CSS overrides polluting Liquid Glass modals so glass depth and Apple / Prism / Minimal presets apply cleanly across all glass dialogs.',
    ],
  },
  {
    version: '0.7.1',
    date: '2026-12-15',
    titleZh: '操作回饋紅綠分流 × 搜尋未命中提醒 × LCRS 播放與互動精修',
    titleEn: 'Success/Error Banner Split · Search Miss Highlights · LCRS Playback & Polish',
    highlightsZh: [
      '跨工具提示條區分成功（綠色打勾＋規則定義）與錯誤（紅色驚嘆號），搜尋未命中時樹狀圖、鏈結串列與走訪列同步紅色提醒。',
      '補齊單向鏈結串列／非 BST 樹／LCRS 視圖之搜尋邏輯攔截與知識科普卡。',
      '一般樹轉二元樹（LCRS）新增獨立播放列與轉換音效、純淨模式隱藏頂欄、自動收合並鎖定走訪頁籤（含三連點彩蛋）。',
      '堆積陣列判定、樹形診斷與右側結構抽屜加入純 GPU 彈性彈出過渡動畫。',
    ],
    highlightsEn: [
      'Split status banners into green checkmarks for valid actions and red alerts for violations; search misses now highlight the final node and traversal chip in red.',
      'Added logic guards with educational rule cards when attempting BST search on singly linked lists, non-BST trees, or LCRS view.',
      'Added dedicated LCRS playback controls with step audio, clean-preview header hiding, and automatic traverse-tab locking with state restoration.',
      'Added GPU-accelerated pop-in transitions for Heap strip, Tree Classifier, and Structure Drawer.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-15',
    titleZh: '受控自動化 AI 防作弊護欄 × 全站質感與手機端優化里程碑',
    titleEn: 'Controlled AI Auto-Fix Guardrail · UI Polish & Mobile Optimization Milestone',
    highlightsZh: [
      '新增自動化 AI 優化防作弊驗證護欄（scripts/verify-autofix.mjs）與工作流整合，內建 P0 禁區鎖定、防作弊語法掃描、金鑰隔離與測試數量棘輪。',
      '整合 v0.6.x 階段成果：預設深色模式、主題自適應向量圖示、手機端安全區與 60fps 優化、以及開發者監察報告 Top 10 最大檔案與離線健康快照。',
    ],
    highlightsEn: [
      'Added anti-cheat guardrail script (scripts/verify-autofix.mjs) and workflow integration with P0 protected-path locks, cheat-syntax detection, key isolation, and test-count ratchet.',
      'Consolidates v0.6.x polish: Dark Mode default, theme-aware vector icons, mobile safe-area & 60fps tuning, and Dev Inspector Top 10 files + offline health snapshot.',
    ],
  },
  {
    version: '0.6.2',
    date: '2026-12-15',
    titleZh: '預設深色模式 × 歡迎導覽動畫與流暢展開修復',
    titleEn: 'Dark Mode Default · Welcome Showcase Animations & Smooth Accordion',
    highlightsZh: [
      '首次啟動預設改為深色模式（Dark Mode），保留深淺切換與偏好記憶。',
      '補回歡迎導覽「四大視覺風格展示」中經典 Slate 暖橘光環呼吸與 Apple 紙白雙層水波紋擴散動畫。',
      '修正「視覺風格介紹」滑鼠懸停圓角外框，並加入展開／收合平滑過渡動畫與箭頭旋轉。',
    ],
    highlightsEn: [
      'Switched default first-launch appearance to Dark Mode while preserving user theme preference persistence.',
      'Restored animated previews in the Welcome Guide Style Showcase for Classic Slate (amber halo pulse) and Apple Paper (dual liquid ripple).',
      'Fixed rounded hover clipping on the Visual Style Showcase toggle and added smooth expand/collapse grid transition.',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-15',
    titleZh: '介面去噪與對比度精修 × 手機端安裝包優化 × 監察報告擴充',
    titleEn: 'UI Polish & Contrast · Mobile Package Optimization · Dev Inspector Upgrade',
    highlightsZh: [
      '新增主題自適應圖示（ThemeIcon）：經典 Slate 保留 Emoji，Apple 紙白／Linear 極致／Swiss 工業自動切換單色向量 SVG。',
      '修復五大彈窗底層透字與歡迎導覽淺色模式對比度不足問題；二元樹與圖論上方控制列改為預設收合，釋放更大畫布空間。',
      '針對手機端安裝包新增獨立優化樣式：支援瀏海與手勢條安全區、消除觸控延遲、防 iOS 輸入自動放大，並降載手機端玻璃模糊維持 60fps。',
      '修復極速指令列搜尋 4P 徽章與點擊穿透、底部彩蛋膠囊橫跨分割線、4P 空視窗多餘中點與 Huffman 8-bit 基準標示。',
      '開發者監察報告擴充「Top 10 最大檔案」與離線健康快照（npm run snapshot:health），零拖慢熱更新。',
    ],
    highlightsEn: [
      'Added theme-aware ThemeIcon: Classic Slate keeps emojis while Apple Paper, Linear Geist, and Swiss Orange render crisp monochrome SVG icons.',
      'Fixed modal bleed-through and Startup Welcome Guide light-mode contrast; collapsed Tree & Graph top control bars by default for larger canvases.',
      'Added targeted mobile-only optimizations: safe-area insets for notches/gesture bars, zero 300ms tap delay, iOS input auto-zoom prevention, and 8px blur cap for 60fps.',
      'Fixed Command Palette badge search (e.g. 4P) and backdrop click-through, 2P/4P floating pill overlap, empty pane trailing dot, and Huffman 8-bit baseline label.',
      'Extended Dev Inspector AI report with Top 10 Largest Files and offline health snapshot (npm run snapshot:health) with zero HMR overhead.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-15',
    titleZh: '全功能互動說明書 × 靈動島虛影新增 × 魔幻 3D 星空鯨魚',
    titleEn: 'Interactive Manual Catalog · Ghost Node Preview · 3D Starry Whale',
    highlightsZh: [
      '啟動歡迎導覽擴充為 4 大主入口（說明書／黑畫面教學／名詞圖解／自動示範），並新增「四大視覺風格展示」一覽各主題專屬字體、Emoji 與節點動畫。',
      '操作說明書精簡為 5 大分頁，新增「📚 所有功能」收錄 18 項全功能圖解與即時搜尋，點「跳轉至工具」不改動畫布資料即可高亮定位 3 秒；同步加入「📖 名詞圖解」與「🎬 自動示範」。',
      '二元樹主畫布升級「靈動島彈性分離＋虛影預覽新增節點」，並加入不重複洗牌真隨機產樹、匯入跳窗防裁切與黑畫面教學 SVG 精準亮窗修復。',
      '系統設定重整為三大清晰分頁，新增三套液態玻璃光學風格與可開關預覽條，並全畫布同步 Swiss 12 齒機械齒輪與 Linear 極客單層 12 尖角旋轉星環。',
      '品牌鋼印與 ⌘K 召喚彩蛋新增 3D 魔幻星空鯨魚（真實鯨皮與流動星河、伴游星魚、四色流星雨與空間破碎瞬衝特效＋原生音效），與經典紫光鯨魚隨機登場。',
    ],
    highlightsEn: [
      'Expanded the Startup Welcome Guide to 4 main entries (Manual, Spotlight Tour, Visual Glossary, Auto Demo) plus a 4-Theme Visual Style Showcase.',
      'Reorganized the User Manual with a searchable "All Features" catalog (18 visual cards) featuring zero-data-mutation "Go to Tool" 3-second highlight tips, plus Visual Glossary and Auto Demo.',
      'Added Binary Tree Dynamic Island ghost-node add preview, unique-value Fisher-Yates random trees, Portal-safe file import modal, and pixel-synced SVG mask spotlight tour.',
      'Grouped Settings into 3 clean tabs with 3 Liquid Glass optical styles and toggleable preview; synced Swiss 12-tooth gear and Linear single-layer 12-point rotating star hover rings.',
      'Upgraded the brand seal / ⌘K easter egg to randomly summon either the classic whale or a new 3D Starry Whale with flowing nebula skin, companion fish, 4-color meteors, and space-shatter finale.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-14',
    titleZh: '應用層面模擬 × 液態玻璃美學 × 全平台安裝與維運大改版',
    titleEn: 'App Simulator · Liquid Glass Redesign · Cross-Platform Polish',
    highlightsZh: [
      '全新第四工具「應用層面模擬」：收錄 Huffman 無損壓縮與 Trie 即時搜尋補全，並支援一鍵將樹匯入二元樹（LCRS）或自由多叉樹自動渲染。',
      'Apple 主題全視圖升級液態玻璃節點（磁吸流光、暖橘水波紋、亮綠長按讀秒圈），連線精準止於節點外緣不透線；系統設定新增玻璃深淺即時預覽拉桿。',
      '新增深淺色流光／日出過場、魔法書中英切換動畫，以及各主題實用彩蛋（Linear ⌘K 指令列、Swiss 齒輪調速、經典 Slate 講義白紙模式）。',
      '二元樹新增 NLR／層級著色與動態聚焦子樹；圖論支援課本記法 (v, a) / <v, a> 一鍵生圖與拉線接點；補齊跨工具複製貼上、規則定義卡與懸浮播放膠囊。',
      '優化 macOS DMG、Windows NSIS 多語免管理員安裝與 Linux 套件設定，並內建錯誤碼救援畫面、排查手冊與強制脫敏問題回報入口。',
    ],
    highlightsEn: [
      'New 4th tool "App Simulator" featuring interactive Huffman compression and Trie autocomplete with one-click export & auto-render to LCRS / Free Tree.',
      'Upgraded Apple theme nodes to refractive Liquid Glass across all views with circle-clipped edges (zero bleed-through) and a live glass-depth slider in Settings.',
      'Added theme-aware dark/light transitions, magic-book locale switching, and theme delights (Linear ⌘K Command Palette, Swiss gear speed dial, Classic exam-paper mode).',
      'Added Binary Tree NLR/level coloring & subtree focus, Graph textbook edge notation (v, a) / <v, a> & drag-to-connect handles, cross-tool copy/paste, rule cards, and floating playback pill.',
      'Polished macOS DMG, multilingual Windows NSIS (current-user), and Linux bundles, plus structured error-code recovery, troubleshooting guide, and sanitized issue reporting.',
    ],
  },
  {
    version: '0.4.2',
    date: '2026-12-08',
    titleZh: '圖論流光脈衝邊 × 自由樹 ID 確定性修正',
    titleEn: 'Graph Pulse Edge · Deterministic Free-Tree IDs',
    highlightsZh: [
      '圖論走訪／最短路徑時，目前活動邊新增流動光點虛線，一眼看出演算法正走過哪條邊（僅活動邊、尊重減少動態效果）。',
      '自由一般樹新增節點 ID 改為確定性序號，杜絕極端情況下的 ID 衝突。',
      '補強自由樹拉線防成環測試，鎖死邊界行為。',
    ],
    highlightsEn: [
      'Graph traversal and shortest paths now show a flowing pulse on the active edge (active edge only, respects reduced motion).',
      'Free-tree node IDs are now deterministic, removing rare ID collisions.',
      'Added tests for free-tree link cycle guard to lock edge-case behavior.',
    ],
  },
  {
    version: '0.4.1',
    date: '2026-12-08',
    titleZh: '下載修復 × 四大主題結構再分化 × 液態果凍回彈',
    titleEn: 'Download Fix · Sharper 4 Themes · Liquid Capsule Bounce',
    highlightsZh: [
      '修復下載中心跨網域安裝包連結點擊無反應問題（改採原生直連並全面升級微霧玻璃卡片與觸覺按鍵）。',
      '樹狀圖「隨機產生」右側新增長按 0.8s 安全「清空畫布」鍵；走訪／搜尋與 BST／堆積面板陳年按鍵全面統一。',
      '大幅拉開 Apple（全圓膠囊＋奶油柔光漸層＋蘋果藍）與 Linear（3px 銳利直角＋24px 建築方格線＋0 陰影）視覺差異。',
      '液態玻璃升級整顆膠囊果凍彈性回彈，多工視窗切換鍵 Hover 輪播 1→4 彈簧跳動預覽。',
    ],
    highlightsEn: [
      'Fixed Download Center installer links with native anchors and upgraded cards/buttons to satin soft glass.',
      'Added 0.8s Hold-to-Clear Canvas button beside Random Generator and unified Traversal & Mutate panel buttons.',
      'Sharpened visual contrast between Apple (pill buttons + warm glow) and Linear (3px corners + 24px grid lines + zero shadow).',
      'Added full-capsule liquid gel rebound and 1→4 spring-pop hover preview on the Multi-View layout button.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-08',
    titleZh: '四大個性主題 × 雙層液態玻璃 × 分層音效 × 統一匯出',
    titleEn: '4 Distinct Themes · Liquid Glass · Layered Audio · Export Studio',
    highlightsZh: [
      '4 種鮮明視覺主題（經典 Slate Emoji / Apple 紙白 / Linear 極致 / Swiss 工業機械鍵帽），全數相容深淺色切換與破曉／夜幕過場。',
      '雙層 Apple 液態玻璃（動態追光折射＋點擊彈性回彈＋大按鍵微霧玻璃層次）與頂部 6 顆專屬 Hover 微互動。',
      '全站 4 層分層觸覺音效（殼層／頁籤／動作／危險）＋ 幾何 Play/Pause 形變鍵、滑動膠囊、複製變勾勾與長按防誤刪。',
      '獨立「多頁面統一匯出（Export Studio）」支援勾選 1～4 圖批量匯出 PNG / SVG；新增設定中心（齒輪）與開發人員選項。',
    ],
    highlightsEn: [
      '4 distinct themes (Classic Emoji / Apple Paper / Linear Geist / Swiss Keycap), all Light/Dark ready with sunrise/nightfall curtains.',
      'Two-tier Apple Liquid Glass (cursor-tracking specular light, elastic rebound, satin soft glass) and 6 bespoke top-bar hover interactions.',
      '4-layer acoustic UI hierarchy + morphing Play/Pause, sliding pills, copy-to-check morph, and hold-to-clear safety button.',
      'Unified multi-pane Export Studio (batch PNG/SVG across 1–4 views), Settings Center with Changelog, and Developer Options.',
    ],
  },
  {
    version: '0.3.3',
    date: '2026-12-08',
    titleZh: '1～4 圖多工視窗 × 自由一般樹 × 操作說明書',
    titleEn: '1–4 Multi-View Workspace · Free Tree · User Manual',
    highlightsZh: [
      '1 / 2 / 3 / 4 圖多工視窗（拖曳比例、單一放大／最小化、純淨預覽、多視窗同時播放與跨視窗複製貼上）。',
      '三號工具「自由一般樹」：支援多棵樹森林、左鍵框選、右鍵平移、拉線防成環與一鍵自動整理。',
      '全視圖 Hover `+ / ×` 編修、長按 2 秒彈簧改值（BST/堆積規則防呆）、雙語《操作說明書》與新手懸停提示開關。',
    ],
    highlightsEn: [
      '1–4 multi-view workspace with resizable dividers, focus/minimize, Clean Preview, Sync Play, and cross-pane copy/paste.',
      'Free General Tree tool: multi-branch forests, marquee select, right-drag pan, cycle-safe wire connect, and auto-layout.',
      'Canvas hover +/× editing, 2s long-press spring edit with BST/Heap guards, bilingual User Manual, and Beginner Hints toggle.',
    ],
  },
  {
    version: '0.3.2',
    date: '2026-12-05',
    titleZh: '跨工具畫布統一 × O(V) 堆積優化 × 五平台下載',
    titleEn: 'Unified Canvas · O(V) IndexedMinHeap · 5-Platform Downloads',
    highlightsZh: [
      '抽離共用縮放列、匯出與播放徽章；圖論補齊拖曳平移、滾輪縮放與右側資料結構抽屜。',
      '升級 IndexedMinHeap（O(log V) 原地降鍵、O(V) 空間）並解耦拓撲與座標，拖曳節點演算法重算次數為 0。',
      '下載中心擴充為 5 大平台（PWA / macOS / Windows / Android APK / Linux AppImage）。',
    ],
    highlightsEn: [
      'Unified zoom bar, export, and play overlay; added pan/zoom and structure drawer to Graph Visualizer.',
      'Upgraded to O(V) IndexedMinHeap and decoupled topology from coordinates for zero-recompute node dragging.',
      'Expanded Download Center to 5 platforms (PWA, macOS, Windows, Android APK, Linux AppImage).',
    ],
  },
  {
    version: '0.3.1',
    date: '2026-12-05',
    titleZh: '共用播放列 × 演算法白話卡 × 對比精修',
    titleEn: 'Shared PlaybackBar · Concept Cards · Contrast Polish',
    highlightsZh: [
      '統一樹狀圖與圖論的共用播放控制列、連續調速拉條與鍵盤快捷鍵。',
      '圖論新增演算法名詞與複雜度白話卡，修正獨立 SVG/PNG 匯出樣式。',
    ],
    highlightsEn: [
      'Unified PlaybackBar, continuous speed/volume sliders, and keyboard shortcuts across tools.',
      'Added algorithm concept & complexity cards and fixed standalone SVG/PNG export styling.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-05',
    titleZh: '二號工具「圖論演算法模擬器」登場',
    titleEn: 'Graph Algorithm Visualizer Launch',
    highlightsZh: [
      '實作 BFS、DFS、Dijkstra 最短路徑、Prim 與 Kruskal 最小生成樹（含並查集與負權重／有向圖防呆）。',
      '建立跨工具 Web Audio 音效引擎與純 Reducer 單通道播放狀態機。',
    ],
    highlightsEn: [
      'Implemented BFS, DFS, Dijkstra shortest path, and Prim/Kruskal MST with Union-Find and validation guards.',
      'Built shared Web Audio synthesizer and pure-reducer playback state machine.',
    ],
  },
  {
    version: '0.2.1',
    date: '2026-12-05',
    titleZh: '完整中英雙語 × Cibo Supernova 品牌定名',
    titleEn: 'Full Bilingual i18n · Cibo Supernova Rebrand',
    highlightsZh: [
      '補齊全區中英雙語與自動化詞典一致性測試，導入 Result<T, E> 與單一互斥播放狀態機。',
      '正式定名 Cibo Supernova，版本號與跨平台下載連結改為單一事實來源自動同步。',
    ],
    highlightsEn: [
      'Completed full bilingual support with automated key-parity tests and unified playback state machine.',
      'Rebranded to Cibo Supernova with single-source-of-truth versioning.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-05',
    titleZh: 'Rust / Tauri 桌面引擎 × 深色模式 × 多格式匯入',
    titleEn: 'Rust/Tauri Core · Dark Mode · Multi-Format Import',
    highlightsZh: [
      '導入 Rust 強型別核心（NodeId）與嚴格 Clippy 鐵閘，新增深色模式、語言切換與 .txt/.csv/.json 匯入。',
    ],
    highlightsEn: [
      'Added Rust/Tauri native core with strict Clippy gates, Dark Mode, language toggle, and .txt/.csv/.json import.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-04',
    titleZh: '初代核心：樹狀圖視覺化模擬器誕生',
    titleEn: 'Initial Release: Binary Tree Visualizer',
    highlightsZh: [
      '完成二元樹 O(N) 線性迭代排版、前中後層序走訪、BST/堆積增刪動畫、指標視圖與 LCRS 轉換。',
    ],
    highlightsEn: [
      'Launched O(N) iterative tree layout, traversals, BST/Heap animations, pointer views, and LCRS conversion.',
    ],
  },
];
