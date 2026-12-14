interface StarPoint {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly delay: number;
  readonly tint: 'violet' | 'fuchsia' | 'sky' | 'white';
  readonly sparkle?: boolean;
}

/** 固定 48 顆紫藍星海確定性星點（O(1) 空間，含大型十字星芒 ✦） */
const COSMIC_STARS: readonly StarPoint[] = [
  { x: 4, y: 12, size: 2.6, delay: 0, tint: 'white' },
  { x: 9, y: 27, size: 2.0, delay: 0.35, tint: 'violet' },
  { x: 14, y: 9, size: 3.4, delay: 0.7, tint: 'fuchsia', sparkle: true },
  { x: 19, y: 39, size: 2.3, delay: 0.2, tint: 'sky' },
  { x: 25, y: 18, size: 2.8, delay: 0.65, tint: 'white' },
  { x: 30, y: 8, size: 2.0, delay: 1.0, tint: 'violet' },
  { x: 36, y: 29, size: 3.2, delay: 0.3, tint: 'fuchsia' },
  { x: 42, y: 15, size: 2.4, delay: 0.8, tint: 'sky' },
  { x: 48, y: 36, size: 3.6, delay: 0.15, tint: 'white', sparkle: true },
  { x: 54, y: 11, size: 2.2, delay: 0.55, tint: 'violet' },
  { x: 60, y: 25, size: 3.3, delay: 0.95, tint: 'fuchsia' },
  { x: 66, y: 16, size: 2.0, delay: 0.45, tint: 'sky' },
  { x: 72, y: 33, size: 3.5, delay: 0.1, tint: 'white', sparkle: true },
  { x: 78, y: 13, size: 2.5, delay: 0.7, tint: 'violet' },
  { x: 85, y: 26, size: 3.0, delay: 0.4, tint: 'fuchsia' },
  { x: 92, y: 16, size: 2.2, delay: 0.9, tint: 'sky' },
  { x: 6, y: 54, size: 2.4, delay: 0.5, tint: 'violet' },
  { x: 12, y: 69, size: 2.9, delay: 0.15, tint: 'white' },
  { x: 18, y: 58, size: 2.1, delay: 0.85, tint: 'fuchsia' },
  { x: 24, y: 78, size: 3.3, delay: 0.4, tint: 'sky', sparkle: true },
  { x: 31, y: 51, size: 3.1, delay: 0.6, tint: 'white' },
  { x: 37, y: 67, size: 2.3, delay: 0.25, tint: 'violet' },
  { x: 44, y: 54, size: 2.9, delay: 0.8, tint: 'fuchsia' },
  { x: 51, y: 74, size: 2.6, delay: 0.35, tint: 'white' },
  { x: 57, y: 60, size: 2.2, delay: 0.7, tint: 'sky' },
  { x: 63, y: 77, size: 3.4, delay: 0.2, tint: 'violet', sparkle: true },
  { x: 70, y: 56, size: 2.4, delay: 0.65, tint: 'fuchsia' },
  { x: 77, y: 71, size: 2.7, delay: 0.3, tint: 'sky' },
  { x: 84, y: 49, size: 2.3, delay: 0.9, tint: 'white' },
  { x: 91, y: 64, size: 3.2, delay: 0.5, tint: 'fuchsia', sparkle: true },
  { x: 96, y: 42, size: 2.1, delay: 0.25, tint: 'violet' },
  { x: 8, y: 86, size: 2.2, delay: 0.5, tint: 'fuchsia' },
  { x: 17, y: 91, size: 2.5, delay: 0.1, tint: 'white' },
  { x: 28, y: 87, size: 2.7, delay: 0.75, tint: 'violet' },
  { x: 39, y: 92, size: 2.2, delay: 0.4, tint: 'sky' },
  { x: 49, y: 85, size: 3.0, delay: 0.85, tint: 'white' },
  { x: 61, y: 90, size: 2.6, delay: 0.2, tint: 'fuchsia' },
  { x: 73, y: 86, size: 2.9, delay: 0.6, tint: 'violet' },
  { x: 83, y: 89, size: 2.4, delay: 0.35, tint: 'sky' },
  { x: 93, y: 82, size: 2.8, delay: 0.75, tint: 'white' },
  { x: 22, y: 30, size: 1.9, delay: 0.5, tint: 'violet' },
  { x: 46, y: 45, size: 2.1, delay: 0.9, tint: 'fuchsia' },
  { x: 68, y: 43, size: 2.3, delay: 0.15, tint: 'sky' },
  { x: 88, y: 36, size: 2.5, delay: 0.6, tint: 'violet' },
  { x: 15, y: 46, size: 2.0, delay: 0.8, tint: 'white' },
  { x: 55, y: 48, size: 2.6, delay: 0.4, tint: 'fuchsia' },
  { x: 79, y: 40, size: 2.2, delay: 0.7, tint: 'white' },
  { x: 34, y: 63, size: 2.0, delay: 0.3, tint: 'sky' },
];

/**
 * 震撼級 Supernova 紫光星海鯨魚虛影（代表 Cibo Supernova 吉祥物）
 */
function SupernovaWhaleSilhouette() {
  return (
    <svg
      viewBox="0 0 700 280"
      className="h-[250px] w-[640px] max-w-[96vw] overflow-visible sm:h-[320px] sm:w-[780px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cbs-whale-body" x1="0%" y1="55%" x2="100%" y2="30%">
          <stop offset="0%" stopColor="#6d28d9" stopOpacity="0.24" />
          <stop offset="28%" stopColor="#9333ea" stopOpacity="0.62" />
          <stop offset="56%" stopColor="#c084fc" stopOpacity="0.82" />
          <stop offset="80%" stopColor="#7dd3fc" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="cbs-whale-wake-a" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#7c3aed" stopOpacity="0" />
          <stop offset="40%" stopColor="#a855f7" stopOpacity="0.34" />
          <stop offset="76%" stopColor="#d946ef" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id="cbs-whale-wake-b" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0" />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#f5d0fe" stopOpacity="0.68" />
        </linearGradient>
        <radialGradient id="cbs-supernova-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="28%" stopColor="#f0abfc" stopOpacity="0.72" />
          <stop offset="62%" stopColor="#8b5cf6" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
        </radialGradient>
        <filter id="cbs-whale-glow" x="-30%" y="-45%" width="165%" height="190%">
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* 雙重紫藍星雲尾跡光帶 */}
      <path
        d="M -340 156 C -190 108, -30 202, 148 148 C 186 136, 224 140, 260 146 L 252 172 C 166 190, 20 226, -142 190 C -228 172, -290 166, -340 156 Z"
        fill="url(#cbs-whale-wake-a)"
      />
      <path
        d="M -380 132 C -210 176, -40 82, 162 126"
        fill="none"
        stroke="url(#cbs-whale-wake-b)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray="8 12"
        opacity="0.85"
      />
      <path
        d="M -300 184 C -150 144, 10 218, 178 164"
        fill="none"
        stroke="url(#cbs-whale-wake-a)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray="4 10"
        opacity="0.75"
      />

      {/* 超新星爆發核心光輪 */}
      <circle cx="478" cy="136" r="88" fill="url(#cbs-supernova-core)" opacity="0.82" />
      <circle
        cx="478"
        cy="136"
        r="52"
        fill="none"
        stroke="#e879f9"
        strokeOpacity="0.48"
        strokeWidth="1.6"
        strokeDasharray="5 7"
      />

      {/* 超新星鯨魚巨影本體 */}
      <g filter="url(#cbs-whale-glow)">
        {/* 雄偉尾鰭 */}
        <path
          d="M 170 150 C 128 136, 90 96, 66 72 C 92 108, 98 132, 108 148 C 90 164, 68 190, 52 218 C 90 196, 128 172, 170 162 Z"
          fill="url(#cbs-whale-body)"
          opacity="0.92"
        />
        {/* 流線巨軀與鯨首 */}
        <path
          d="M 156 154
             C 214 114, 296 74, 404 68
             C 504 62, 594 88, 642 126
             C 662 140, 662 158, 640 168
             C 590 194, 504 208, 404 200
             C 308 192, 228 178, 156 160 Z"
          fill="url(#cbs-whale-body)"
        />
        {/* 長胸鰭（帶紫羅蘭流光） */}
        <path
          d="M 424 174 C 400 214, 352 252, 306 264 C 344 236, 370 206, 386 174 Z"
          fill="url(#cbs-whale-body)"
          opacity="0.84"
        />
        {/* 腹側光弧 */}
        <path
          d="M 456 178 C 526 186, 592 174, 638 154"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.72"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* 背部紫金星脊線 */}
        <path
          d="M 224 132 C 316 88, 438 78, 554 98"
          fill="none"
          stroke="#f5d0fe"
          strokeOpacity="0.7"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="4 8"
        />
        {/* 體內超新星星座圖騰 */}
        <polyline
          points="306,144 370,118 436,138 498,114 556,136"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />
        <circle cx="306" cy="144" r="3" fill="#f0abfc" />
        <circle cx="370" cy="118" r="3.8" fill="#ffffff" />
        <circle cx="436" cy="138" r="3.2" fill="#e0f2fe" />
        <circle cx="498" cy="114" r="4.4" fill="#ffffff" />
        <circle cx="556" cy="136" r="2.8" fill="#d8b4fe" />
        {/* 鯨眼星芒 */}
        <circle cx="596" cy="140" r="3.6" fill="#ffffff" />
      </g>
    </svg>
  );
}

export interface SupernovaWhaleOverlayProps {
  readonly seq: number;
  readonly isEn: boolean;
}

/**
 * 連點 5 下 cibo 鯨魚鋼印觸發的震撼紫藍星空＋鯨魚低鳴＋全場歸位浮層。
 */
export function SupernovaWhaleOverlay({ seq, isEn }: SupernovaWhaleOverlayProps) {
  if (seq <= 0) return null;

  return (
    <div
      key={seq}
      aria-hidden="true"
      className="cbs-starlight-stage pointer-events-none fixed inset-0 z-[85] overflow-hidden"
    >
      {/* 隨超新星鯨魚自左向右席捲整片螢幕的深紫星海幕 */}
      <div className="cbs-starfield-sweep absolute inset-0">
        <div className="cbs-starlight-aurora absolute inset-0" />
        {COSMIC_STARS.map((star, idx) =>
          star.sparkle ? (
            <span
              key={idx}
              className="cbs-star-twinkle absolute text-xs leading-none text-fuchsia-100 drop-shadow-[0_0_10px_rgba(232,121,249,0.95)]"
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                fontSize: `${star.size * 4.5}px`,
                animationDelay: `${star.delay}s`,
              }}
            >
              ✦
            </span>
          ) : (
            <span
              key={idx}
              className={`cbs-star-twinkle absolute rounded-full ${
                star.tint === 'violet'
                  ? 'bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.98)]'
                  : star.tint === 'fuchsia'
                    ? 'bg-fuchsia-200 shadow-[0_0_11px_rgba(232,121,249,0.98)]'
                    : star.tint === 'sky'
                      ? 'bg-sky-200 shadow-[0_0_10px_rgba(125,211,252,0.95)]'
                      : 'bg-white shadow-[0_0_12px_rgba(255,255,255,1)]'
              }`}
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size * 2}px`,
                height: `${star.size * 2}px`,
                animationDelay: `${star.delay}s`,
              }}
            />
          ),
        )}
        <span className="cbs-shooting-star" style={{ top: '16%', left: '12%' }} />
        <span
          className="cbs-shooting-star"
          style={{ top: '32%', left: '44%', animationDelay: '0.55s' }}
        />
        <span
          className="cbs-shooting-star"
          style={{ top: '56%', left: '22%', animationDelay: '1.05s' }}
        />
        <span
          className="cbs-shooting-star"
          style={{ top: '74%', left: '54%', animationDelay: '1.45s' }}
        />
        <span
          className="cbs-shooting-star"
          style={{ top: '24%', left: '70%', animationDelay: '1.85s' }}
        />
      </div>

      {/* 橫越整個螢幕的超新星鯨魚巨影 */}
      <div className="cbs-whale-flight absolute top-[26%] left-0">
        <div className="cbs-whale-bob">
          <SupernovaWhaleSilhouette />
        </div>
      </div>

      {/* 頂部浮現的 Supernova 全場歸位提示 */}
      <div className="absolute inset-x-0 top-14 flex justify-center px-4">
        <div className="liquid-glass inline-flex items-center gap-2.5 rounded-full border border-fuchsia-300/70 px-4 py-1.5 text-xs font-bold tracking-wide text-slate-900 shadow-2xl dark:border-violet-400/50 dark:text-fuchsia-100">
          <span className="text-sm">🐋✨</span>
          <span className="font-mono">cibo @CBS nova</span>
          <span className="text-[11px] font-semibold text-violet-700 dark:text-fuchsia-300">
            {isEn ? 'Supernova Whale · All Canvases Aligned' : '超新星鯨魚降臨・全場畫布已歸位'}
          </span>
        </div>
      </div>
    </div>
  );
}
