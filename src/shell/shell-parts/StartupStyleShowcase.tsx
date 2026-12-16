import { useState } from 'react';
import { usePreferences, type UiSkin } from '../preferences';

interface StyleCardMeta {
  readonly id: UiSkin;
  readonly emoji: string;
  readonly zh: string;
  readonly en: string;
  readonly fontLabel: string;
  readonly fontClass: string;
  readonly cardClass: string;
  readonly applyBtnClass: string;
  readonly sampleBtnLabelZh: string;
  readonly sampleBtnLabelEn: string;
  readonly taglineZh: string;
  readonly taglineEn: string;
  readonly descZh: string;
  readonly descEn: string;
}

const STYLE_CARDS: readonly StyleCardMeta[] = [
  {
    id: 'default',
    emoji: '📐',
    zh: '經典 Slate',
    en: 'Classic Slate',
    fontLabel: 'Sans · Drafting UI',
    fontClass: 'font-sans',
    cardClass:
      'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100',
    applyBtnClass: 'rounded-lg bg-slate-900 text-white hover:bg-amber-600 dark:bg-slate-100 dark:text-slate-950',
    sampleBtnLabelZh: '📐 講義白紙・暖橘光環',
    sampleBtnLabelEn: '📐 Exam Paper · Amber Halo',
    taglineZh: '工程製圖點陣紙・保留經典 Emoji',
    taglineEn: 'Drafting Grid · Classic Emoji Style',
    descZh: '高對比沉穩介面與俐落線框按鍵，保留親切 Emoji 標示，底部支援一鍵「講義白紙」純白截圖模式。',
    descEn: 'High-contrast crisp borders, friendly emoji icons, warm amber hover halos, and Exam Paper mode.',
  },
  {
    id: 'apple',
    emoji: '🫧',
    zh: 'Apple 玻璃',
    en: 'Apple Glass',
    fontLabel: 'SF Pro · Rounded Glass',
    fontClass: 'font-sans tracking-[-0.01em]',
    cardClass:
      'border-indigo-200/80 bg-gradient-to-br from-white/90 via-indigo-50/50 to-sky-50/60 text-zinc-900 shadow-inner dark:border-indigo-400/30 dark:from-zinc-900/80 dark:via-indigo-950/40 dark:to-slate-900/80 dark:text-zinc-100',
    applyBtnClass: 'rounded-full bg-indigo-500/90 text-white shadow-sm hover:bg-indigo-500',
    sampleBtnLabelZh: '🫧 圓潤通透膠囊・360° 玻璃球',
    sampleBtnLabelEn: '🫧 Liquid Pill · 360° Fresnel Orb',
    taglineZh: '圓潤玻璃膠囊・對角流光深淺過場',
    taglineEn: 'Rounded Glass Pills · Diagonal Sweep',
    descZh: '真實折射液態玻璃節點、雙週期有機水波紋與圓角通透按鍵，可在設定自由切換 3 種光學風格。',
    descEn: 'Refractive glass orbs, organic dual-wave ripples, rounded frosted capsules, and 3 optical modes.',
  },
  {
    id: 'geist',
    emoji: '⌨️',
    zh: 'Linear 極致',
    en: 'Linear Geist',
    fontLabel: 'JetBrains Mono · Terminal',
    fontClass: 'font-mono',
    cardClass:
      'border-sky-500/40 bg-zinc-950 text-zinc-100 shadow-[inset_0_0_24px_rgba(56,189,248,0.12)]',
    applyBtnClass: 'rounded-md border border-sky-400/80 bg-sky-500/15 font-mono text-sky-300 hover:bg-sky-400 hover:text-zinc-950',
    sampleBtnLabelZh: '⌘K 終端線框鍵・12 邊星環',
    sampleBtnLabelEn: '⌘K Terminal Key · 12-Point Star',
    taglineZh: '等寬工程字體・⌘K / 極速指令列',
    taglineEn: 'Monospace Font · ⌘K Command Palette',
    descZh: '極致冷冽暗黑線框質感、等寬終端字體，懸停節點展現單層 12 尖角旋轉星環，按 ⌘K 或 / 秒切功能。',
    descEn: 'Razor-sharp monospace terminal look, single-layer 12-point rotating star ring, and ⌘K / "/" shortcuts.',
  },
  {
    id: 'swiss',
    emoji: '⚙️',
    zh: 'Swiss 工業',
    en: 'Swiss Industrial',
    fontLabel: 'Helvetica Bold · Grid',
    fontClass: 'font-sans uppercase tracking-[0.04em]',
    cardClass:
      'border-orange-500/50 bg-stone-100 text-stone-900 dark:border-orange-500/40 dark:bg-stone-900 dark:text-stone-100',
    applyBtnClass: 'rounded-none bg-orange-600 font-mono font-black uppercase text-white hover:bg-orange-500',
    sampleBtnLabelZh: '⚙️ 工業銳角實體鍵・12 齒齒輪',
    sampleBtnLabelEn: '⚙️ Sharp Orange Key · 12-Tooth Gear',
    taglineZh: '瑞士網格粗體・底部棘輪倍速撥盤',
    taglineEn: 'Swiss Grid Bold · Ratchet Speed Dial',
    descZh: '經典瑞士工業橘灰配銳角實體按鍵，懸停節點轉動 12 齒機械齒輪，底部棘輪可直接撥動全站倍速。',
    descEn: 'Swiss industrial orange-stone palette, sharp tactical buttons, 12-tooth gear ring, and ratchet dial.',
  },
];

function StyleMiniPreview({ skin }: { readonly skin: UiSkin }) {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
      {skin === 'default' ? (
        <>
          <circle cx="32" cy="32" r="22" fill="none" stroke="#f59e0b" strokeWidth="2.2" className="cbs-preview-halo" />
          <circle cx="32" cy="32" r="14" fill="#334155" stroke="#f59e0b" strokeWidth="2" />
        </>
      ) : null}
      {skin === 'apple' ? (
        <>
          <circle cx="32" cy="32" r="22" fill="none" stroke="#818cf8" strokeWidth="1.6" className="cbs-preview-ripple" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="#38bdf8" strokeWidth="1.3" className="cbs-preview-ripple-delay" />
          <circle cx="32" cy="32" r="14" fill="rgba(129,140,248,0.32)" stroke="#e0e7ff" strokeWidth="1.8" />
        </>
      ) : null}
      {skin === 'geist' ? (
        <>
          <g transform="translate(32 32)">
            <g className="cbs-swiss-gear-spin">
              <path
                d="M23 0 L18.14 4.86 L19.92 11.5 L13.28 13.28 L11.5 19.92 L4.86 18.14 L0 23 L-4.86 18.14 L-11.5 19.92 L-13.28 13.28 L-19.92 11.5 L-18.14 4.86 L-23 0 L-18.14 -4.86 L-19.92 -11.5 L-13.28 -13.28 L-11.5 -19.92 L-4.86 -18.14 L0 -23 L4.86 -18.14 L11.5 -19.92 L13.28 -13.28 L19.92 -11.5 L18.14 -4.86 Z"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            </g>
          </g>
          <circle cx="32" cy="32" r="12" fill="#0f172a" stroke="#818cf8" strokeWidth="1.6" />
        </>
      ) : null}
      {skin === 'swiss' ? (
        <>
          <g transform="translate(32 32)">
            <g className="cbs-swiss-gear-spin">
              <circle r="21" fill="none" stroke="#ea580c" strokeWidth="3.5" strokeDasharray="4.5 6.5" strokeOpacity="0.9" />
            </g>
          </g>
          <circle cx="32" cy="32" r="13" fill="#27272a" stroke="#ea580c" strokeWidth="1.8" />
        </>
      ) : null}
      <text x="32" y="36" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
        42
      </text>
    </svg>
  );
}

export function StartupStyleShowcase() {
  const { locale, uiSkin, setUiSkin } = usePreferences();
  const isEn = locale === 'en';
  const [expanded, setExpanded] = useState(false);
  const [focusedSkin, setFocusedSkin] = useState<UiSkin>(uiSkin);

  const selected = STYLE_CARDS.find((c) => c.id === focusedSkin) ?? STYLE_CARDS[0]!;

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/65 dark:border-zinc-700/80 dark:bg-zinc-900/60">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300">
            ✦
          </span>
          <div>
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Visual Style Showcase (4 Themes)' : '視覺風格介紹（展開 4 大主題特色）'}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn
                ? '📐 Classic · 🫧 Apple Glass · ⌨️ Linear Geist · ⚙️ Swiss'
                : '📐 經典 Slate · 🫧 Apple 玻璃 · ⌨️ Linear 極致 · ⚙️ Swiss 工業'}
            </div>
          </div>
        </div>
        <span
          className={`font-mono text-xs font-bold text-zinc-400 transition-transform duration-300 ${
            expanded ? 'rotate-180' : ''
          }`}
        >
          ▾
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 border-t border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {STYLE_CARDS.map((card) => {
              const active = focusedSkin === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setFocusedSkin(card.id)}
                  className={`rounded-xl border px-2 py-1.5 text-center text-[11px] font-bold transition ${card.fontClass} ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-indigo-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {card.emoji} {isEn ? card.en : card.zh}
                </button>
              );
            })}
          </div>

          <div className={`flex items-center gap-3 rounded-xl border p-3.5 transition-all ${selected.cardClass} ${selected.fontClass}`}>
            <StyleMiniPreview skin={selected.id} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold">
                    {selected.emoji} {isEn ? selected.en : selected.zh}
                  </span>
                  <span className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[9px] opacity-80 dark:bg-white/10">
                    {selected.fontLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setUiSkin(selected.id)}
                  className={`px-2.5 py-1 text-[10px] font-bold transition ${
                    uiSkin === selected.id
                      ? 'rounded-lg bg-emerald-600 text-white'
                      : selected.applyBtnClass
                  }`}
                >
                  {uiSkin === selected.id
                    ? isEn
                      ? 'Active ✓'
                      : '使用中 ✓'
                    : isEn
                      ? 'Apply Theme'
                      : '立即套用'}
                </button>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-black/8 px-2 py-0.5 text-[10px] font-semibold dark:bg-white/10">
                  {isEn ? selected.sampleBtnLabelEn : selected.sampleBtnLabelZh}
                </span>
                <span className="text-[10px] opacity-75">
                  {isEn ? selected.taglineEn : selected.taglineZh}
                </span>
              </div>
              <p className="mt-1.5 font-sans text-[11px] leading-relaxed normal-case tracking-normal opacity-85">
                {isEn ? selected.descEn : selected.descZh}
              </p>
            </div>
          </div>

          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
            {isEn
              ? 'Tip: Switch themes and Liquid Glass optics anytime in top-right Settings (⚙) → Appearance.'
              : '提示：日後隨時可點右上角「⚙ 系統設定 → 外觀風格」自由切換四大主題與液態玻璃質感。'}
          </p>
          </div>
        </div>
      </div>
    </div>
  );
}
