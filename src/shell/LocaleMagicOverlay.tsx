import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePreferences, type UiSkin } from './preferences';
import { playMagicBookLocaleSound } from './sound';

interface MagicGlyphSpec {
  readonly id: number;
  readonly tx: string;
  readonly ty: string;
  readonly rot: string;
  readonly scale: number;
  readonly delayMs: number;
  readonly sizeClass: string;
}

const ZH_GLYPHS = [
  '二元樹', '節點', '平衡', '堆積', '走訪', '圖論', '壓縮', '前綴',
  '超新星', '星光', '左子', '右子', '中序', '演算法', '鏈結', '森林',
  '排序', '搜尋', '旋轉', '✦', '✧', '樹高', '結構', '魔法',
] as const;

const EN_GLYPHS = [
  'Tree', 'Node', 'AVL', 'Heap', 'Graph', 'Trie', 'DFS', 'BFS',
  'Supernova', 'O(log N)', 'Left', 'Right', 'In-order', 'Code', 'Link', 'Forest',
  'Sort', 'Search', 'Rotate', '✦', '✧', 'Depth', 'Stack', 'Magic',
] as const;

const SKIN_ACCENT_GLYPHS: Readonly<Record<UiSkin, readonly string[]>> = {
  apple: ['🍎', '🍏', '🫧', '✨'],
  swiss: ['⚙️', '⚙️', '🔩', '📐'],
  default: ['✨', '🌟', '💫', '🚀'],
  geist: ['O(log N)', '2^h-1', 'AVL:±1', 'LNR/NLR'],
};

const SKIN_FONT_CLASS: Readonly<Record<UiSkin, string>> = {
  apple: 'font-sans tracking-tight',
  swiss: 'font-mono uppercase',
  default: 'font-sans',
  geist: 'font-mono tracking-wider',
};

/** 確定性 24 顆全屏扇形飛字軌跡（從底部中央如魔法書翻開向全屏旋轉飛出） */
const GLYPH_SPECS: readonly MagicGlyphSpec[] = Array.from({ length: 24 }, (_, idx) => {
  const angleDeg = -168 + (idx / 23) * 156;
  const rad = (angleDeg * Math.PI) / 180;
  const radiusVw = 34 + (idx % 4) * 13;
  const tx = `${(Math.cos(rad) * radiusVw).toFixed(1)}vw`;
  const ty = `${(Math.sin(rad) * (42 + (idx % 3) * 14) - 18).toFixed(1)}vh`;
  const spin = (idx % 2 === 0 ? 1 : -1) * (160 + (idx % 5) * 75);
  const scale = 0.95 + (idx % 4) * 0.22;
  const delayMs = (idx % 6) * 32;
  const sizeClass =
    idx % 5 === 0 ? 'text-2xl font-black' : idx % 3 === 0 ? 'text-lg font-bold' : 'text-sm font-semibold';
  return { id: idx, tx, ty, rot: `${spin}deg`, scale, delayMs, sizeClass };
});

/**
 * 中／英文切換「魔法書全屏飛字旋轉」覆蓋層（純 GPU O(1)，1.2 秒自動卸載）。
 */
export function LocaleMagicOverlay() {
  const { locale, uiSkin } = usePreferences();
  const prevLocaleRef = useRef(locale);
  const [burst, setBurst] = useState<{ readonly seq: number; readonly toLocale: 'zh-TW' | 'en' } | null>(
    null,
  );

  useEffect(() => {
    if (prevLocaleRef.current === locale) return;
    prevLocaleRef.current = locale;
    playMagicBookLocaleSound(locale);
    document.documentElement.setAttribute('data-locale-morph', 'true');
    setBurst((prev) => ({ seq: (prev?.seq ?? 0) + 1, toLocale: locale }));
    const morphTimer = window.setTimeout(() => {
      document.documentElement.removeAttribute('data-locale-morph');
    }, 400);
    const timer = window.setTimeout(() => setBurst(null), 920);
    return () => {
      window.clearTimeout(morphTimer);
      window.clearTimeout(timer);
      document.documentElement.removeAttribute('data-locale-morph');
    };
  }, [locale]);

  if (!burst) return null;

  const words = burst.toLocale === 'en' ? EN_GLYPHS : ZH_GLYPHS;
  const accents = SKIN_ACCENT_GLYPHS[uiSkin];
  const fontClass = SKIN_FONT_CLASS[uiSkin];

  return (
    <div
      key={burst.seq}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      {/* 魔法書翻頁微光與語言切換徽章 */}
      <div className="cbs-magic-book-glow absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_75%,rgba(129,140,248,0.22),rgba(251,191,36,0.08)_42%,transparent_72%)]">
        <div
          className={`rounded-full border border-amber-300/60 bg-slate-950/75 px-5 py-2 text-sm font-bold tracking-[0.2em] text-amber-200 shadow-[0_0_32px_rgba(251,191,36,0.35)] backdrop-blur-md ${fontClass}`}
        >
          {burst.toLocale === 'en' ? '📖 繁體中文 ✦ ENGLISH' : '📖 ENGLISH ✦ 繁體中文'}
        </div>
      </div>

      {/* 從底部中央魔法書旋轉飛向全屏的 24 個文字粒子（其中 4 顆為主題專屬點綴） */}
      {GLYPH_SPECS.map((spec) => {
        const style = {
          '--mg-tx': spec.tx,
          '--mg-ty': spec.ty,
          '--mg-rot': spec.rot,
          '--mg-scale': spec.scale,
          '--mg-delay': `${spec.delayMs}ms`,
        } as CSSProperties;
        const isAccentSlot = spec.id === 3 || spec.id === 9 || spec.id === 15 || spec.id === 21;
        const label = isAccentSlot
          ? accents[Math.floor(spec.id / 6) % accents.length]
          : words[spec.id % words.length];

        return (
          <span
            key={spec.id}
            style={style}
            className={`cbs-magic-glyph absolute bottom-6 left-1/2 -translate-x-1/2 select-none whitespace-nowrap drop-shadow-[0_0_12px_rgba(129,140,248,0.75)] ${fontClass} ${spec.sizeClass} ${
              spec.id % 3 === 0
                ? 'text-amber-300'
                : spec.id % 3 === 1
                  ? 'text-indigo-300'
                  : 'text-sky-200'
            }`}
          >
            {label}
          </span>
        );
      })}
    </div>
  );
}
