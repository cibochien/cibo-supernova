# UI、微互動與觸覺音效改善資料庫 (`UI_DESIGN_REFERENCES.md`)

> 本文件收錄使用者精選的極簡 UI、物理動效、微互動與音效設計參考基準。
> **工程底線**：套用任何動效、微互動或音效時，必同步考量 **時間複雜度與空間複雜度**（優先 $O(1)$ GPU 合成層 `transform` / `opacity`、Web Audio 零素材正弦波合成、單一焦點／Hover 掛載、零演算法重算）。

---

## 1. 極簡 UI 音效基準（觸覺回饋）
- **Button Sounds (by Josh W. Comeau)**：多重採樣（Multi-sampled）物理微互動音效，每次點擊隨機微調音高／音色，避免連續點擊機械感（本專案可用 Web Audio API 隨機微調頻率 $\pm 3\%$ 達成零依賴、$O(1)$ 空間的 Multi-sampled 手感）。
- **SND.dev**：純粹正弦波（Sine waves）合成的極簡點擊與提示音，極小、乾淨、克制。
- **Pixabay - Minimalist UI Sound Effects**：`Minimalist Click` / `Soft Snap` 參考音色。

---

## 2. 自帶程式碼與設計規範的 UI / 動畫組件庫
- **Aceternity UI** (https://ui.aceternity.com/) — 聚光燈、流光邊框（Moving Border）、3D 卡片
- **Magic UI** (https://magicui.design/) — 現代極簡微互動與動態組件
- **shadcn/ui** (https://ui.shadcn.com/) — 極簡高質感無樣式組件基底
- **Motion Primitives** (https://motion-primitives.com/) — 極簡文字動態、彈簧過渡與細節微互動
- **Eldora UI** (https://www.eldoraui.site/) — 極簡排版與絲滑過渡
- **Cult UI** (https://www.cult-ui.com/) — Design Engineer 審美互動組件
- **Hover.dev** (https://www.hover.dev/) — 按鈕 Hover、導覽列與微互動
- **Uiverse** (https://uiverse.io/) — 純 CSS / Tailwind 按鈕、`clip-path` 填充與變形動畫
- **Animata** (https://animata.design/) — 手勢與微互動 Tailwind 動畫
- **Float UI** (https://floatui.com/) — 乾淨無多餘裝飾的極簡響應式區塊

---

## 3. 頂級設計系統與 Motion Tokens（克制、留白、物理曲線）
- **Vercel Geist Design System** (https://vercel.com/geist/introduction)
- **Linear Design** (https://linear.app/) — 深色模式、高資訊密度、零延遲互動
- **Apple HIG (Motion)** (https://developer.apple.com/design/human-interface-guidelines/motion)
- **Material Design 3 (Motion)** (https://m3.material.io/styles/motion/overview)
- **Radix UI** (https://www.radix-ui.com/) / **Park UI** (https://park-ui.com/) / **Base UI** (https://base-ui.com/)
- **Emil Kowalski's Blog** (https://emilkowal.ski/) — 彈簧曲線、抽屜與通知微互動
- **Josh W. Comeau's Blog** (https://www.joshwcomeau.com/) — CSS 物理動畫、SVG 與觸覺音效
- **Rauno Freiberg (UI Lab)** (https://rauno.me/craft) — 極致細節微互動原型

---

## 4. 動畫引擎、物理曲線與特效
- **Motion (Framer Motion)** (https://motion.dev/) / **React Spring** (https://www.react-spring.dev/)
- **GSAP** (https://gsap.com/) / **Anime.js** (https://animejs.com/) / **AutoAnimate** (https://auto-animate.formkit.com/)
- **Lenis** (https://lenis.darkroom.engineering/) / **Rive** (https://rive.app/) / **LottieFiles** (https://lottiefiles.com/) / **Theatre.js** (https://www.theatrejs.com/)
- **Easings.net** (https://easings.net/) — Cubic Bezier 緩動曲線對照
- **Codrops Magnetic Buttons** (https://tympanus.net/codrops/2020/08/05/magnetic-buttons/) / **Cuberto** (https://cuberto.com/) — 磁吸按鈕、液態變形與點到膠囊展開

---

## 5. 微互動錄影庫與極簡美學策展
- **微互動錄影**：Ripplix (https://www.ripplix.com/)、Mobbin (https://mobbin.com/)、60fps.design (https://60fps.design/)、UI Sources (https://www.uisources.com/)、Page Flows (https://pageflows.com/)、Refero (https://refero.design/)、Little Big Details (https://littlebigdetails.com/)、Collect UI (https://collectui.com/)、Codrops (https://tympanus.net/codrops/)、CodePen Trending (https://codepen.io/trending)
- **美學策展**：Awwwards Animation (https://www.awwwards.com/websites/animation/)、Godly (https://godly.website/)、Minimal Gallery (https://minimal.gallery/)、Maxibestof (https://maxibestof.one/)、Siteinspire (https://www.siteinspire.com/)、Httpster (https://httpster.net/)、Dark Mode Design (https://www.darkmodedesign.com/)、Footer Design (https://www.footer.design/)、Navbar Gallery (https://www.navbar.gallery/)、FWA (https://thefwa.com/)、Lapa Ninja (https://www.lapa.ninja/)
