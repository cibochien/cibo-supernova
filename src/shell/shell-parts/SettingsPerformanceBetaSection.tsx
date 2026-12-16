import { BETA_FEATURE_LIST, type PerfMode } from '../featureFlags';
import { usePreferences } from '../preferences';

const PERF_OPTIONS: ReadonlyArray<{
  readonly id: PerfMode;
  readonly zh: string;
  readonly en: string;
  readonly hintZh: string;
  readonly hintEn: string;
}> = [
  {
    id: 'auto',
    zh: '自動偵測',
    en: 'Auto',
    hintZh: '依系統「減少動態／減少透明度」設定自動切換標準玻璃或輕量模式。',
    hintEn: 'Follows OS reduced-motion and reduced-transparency preferences automatically.',
  },
  {
    id: 'lite',
    zh: '節省效能（相容）',
    en: 'Lite (Compat)',
    hintZh: '關閉毛玻璃濾鏡與昂貴陰影，改用高不透明度底色與輕量邊線高光，適合舊機與省電。',
    hintEn: 'Disables backdrop-filter and heavy shadows with higher opacity for smooth performance on older devices.',
  },
  {
    id: 'full',
    zh: '高階完整效果',
    en: 'Full Glass',
    hintZh: '強制啟用完整液態玻璃立體高光與可選的菲涅爾折射效果。',
    hintEn: 'Forces full Liquid Glass specular layers and optional Fresnel edge refraction.',
  },
];

export function SettingsPerformanceBetaSection() {
  const {
    locale,
    perfMode,
    effectivePerfTier,
    devicePerfTier,
    betaFlags,
    svgBackdropSupported,
    setPerfMode,
    setBetaFeature,
    resetBetaFeatures,
  } = usePreferences();
  const isEn = locale === 'en';
  const isLowDevice = devicePerfTier === 'low';

  const devicePerfLabel =
    devicePerfTier === 'high'
      ? isEn
        ? 'Device: High'
        : '裝置評估：高效能'
      : devicePerfTier === 'low'
        ? isEn
          ? 'Device: Low'
          : '裝置評估：效能偏低'
        : isEn
          ? 'Device: Standard'
          : '裝置評估：標準效能';

  const tierLabel =
    effectivePerfTier === 'lite'
      ? isEn
        ? 'Lite (No Blur)'
        : '輕量模式（無模糊濾鏡）'
      : effectivePerfTier === 'full'
        ? isEn
          ? 'Full Liquid Glass'
          : '完整液態玻璃'
        : isEn
          ? 'Standard Liquid Glass'
          : '標準液態玻璃';

  const anyBetaEnabled = BETA_FEATURE_LIST.some((item) => betaFlags[item.id]);

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Performance & Compatibility' : '效能與相容性模式'}
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'Tune Liquid Glass rendering cost for older GPUs or battery saving.'
                : '依裝置效能調整液態玻璃渲染成本，兼顧舊機流暢度與文字清晰度。'}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {tierLabel}
            </span>
            <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
              {devicePerfLabel}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={isEn ? 'Performance mode' : '效能模式'}>
          {PERF_OPTIONS.map((opt) => {
            const active = perfMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPerfMode(opt.id)}
                className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-sky-500 bg-sky-500/15 text-sky-900 dark:border-sky-400 dark:bg-sky-400/15 dark:text-sky-100'
                    : 'border-zinc-200/80 bg-white/70 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300'
                }`}
              >
                <div className="text-[11px] font-bold">{isEn ? opt.en : opt.zh}</div>
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          {PERF_OPTIONS.find((opt) => opt.id === perfMode)?.[isEn ? 'hintEn' : 'hintZh']}
        </p>

        {perfMode === 'full' && isLowDevice ? (
          <div
            role="alert"
            className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] font-medium leading-relaxed text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200"
          >
            {isEn
              ? 'Warning: Your device performance is assessed as low. Full Glass mode (including Apple diamond-bevel capsules) may cause frame drops. Auto or Lite mode is recommended.'
              : '請注意：系統評估目前電腦效能偏低，開啟「高階完整效果」（含蘋果主題鑽石切邊微液態玻璃）可能導致畫面卡頓，建議改回「自動偵測」或「節省效能」模式。'}
          </div>
        ) : perfMode === 'full' ? (
          <div className="mt-2.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] leading-relaxed text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200">
            {isEn
              ? 'Full Glass active: Apple theme enables diamond-bevel micro liquid glass on major capsules and the right-side view switcher.'
              : '已啟用高階完整效果：在 Apple 主題下，頂欄膠囊、懸浮播放鍵與右側結構視圖切換列將自動呈現鑽石切邊微液態玻璃質感。'}
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 dark:border-amber-400/25 dark:bg-amber-500/10">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200">
              {isEn ? 'Beta Labs' : 'Beta 實驗計畫'}
            </h3>
            <p className="mt-0.5 text-[11px] text-amber-800/80 dark:text-amber-300/80">
              {isEn
                ? 'Experimental rendering features. May behave differently across browser engines.'
                : '實驗性視覺與引擎功能，可能因瀏覽器核心不同而有差異，隨時可一鍵重設。'}
            </p>
          </div>
          <button
            type="button"
            disabled={!anyBetaEnabled}
            onClick={resetBetaFeatures}
            className="shrink-0 rounded-md border border-amber-600/30 px-2 py-1 text-[10px] font-bold text-amber-800 transition-opacity hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-40 dark:border-amber-400/30 dark:text-amber-200"
          >
            {isEn ? 'Reset Beta' : '重設實驗設定'}
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {BETA_FEATURE_LIST.map((feature) => {
            const enabled = betaFlags[feature.id];
            const engineBlocked = Boolean(feature.requiresSvgBackdropFilter && !svgBackdropSupported);
            const liteBlocked = effectivePerfTier === 'lite';

            return (
              <div
                key={feature.id}
                className="rounded-lg border border-zinc-200/80 bg-white/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/75"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {isEn ? feature.titleEn : feature.titleZh}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                      {isEn ? feature.descEn : feature.descZh}
                    </p>
                    <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-300/90">
                      {isEn ? feature.riskEn : feature.riskZh}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={isEn ? feature.titleEn : feature.titleZh}
                    onClick={() => setBetaFeature(feature.id, !enabled)}
                    className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      enabled ? 'bg-sky-500' : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        enabled ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {engineBlocked ? (
                  <p className="mt-2 rounded-md border border-zinc-200 bg-zinc-100/80 px-2.5 py-1.5 text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300">
                    {isEn
                      ? 'Current browser/WebView engine does not support SVG backdrop refraction; standard Liquid Glass is kept automatically.'
                      : '目前裝置引擎不支援高階折射，已自動維持標準液態玻璃。'}
                  </p>
                ) : liteBlocked && enabled ? (
                  <p className="mt-2 rounded-md border border-zinc-200 bg-zinc-100/80 px-2.5 py-1.5 text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300">
                    {isEn
                      ? 'Paused while Lite performance mode is active.'
                      : '目前處於節省效能模式，已暫停高階折射。'}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
