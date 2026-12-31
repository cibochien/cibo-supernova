import { BETA_FEATURE_LIST, type PerfMode } from '../featureFlags';
import { usePreferences } from '../preferences';

const PERF_OPTIONS: ReadonlyArray<{
  readonly id: PerfMode;
  readonly zh: string;
  readonly en: string;
  readonly tagZh: string;
  readonly tagEn: string;
  readonly hintZh: string;
  readonly hintEn: string;
}> = [
  {
    id: 'auto',
    zh: '自動',
    en: 'Auto',
    tagZh: '智慧',
    tagEn: 'Smart',
    hintZh: '依裝置核心數、記憶體與系統無障礙設定自動指派「低 / 平衡 / 高」檔位。',
    hintEn: 'Automatically selects Low, Balanced, or High based on device hardware and OS preferences.',
  },
  {
    id: 'lite',
    zh: '低',
    en: 'Low',
    tagZh: '80+ FPS',
    tagEn: '80+ FPS',
    hintZh: '極速流暢優先：關閉全站毛玻璃模糊、重陰影與閒置動畫，適合老機與極致高幀率。',
    hintEn: 'Max framerate: disables blur filters and idle animations for 80+ FPS smoothness.',
  },
  {
    id: 'balanced',
    zh: '平衡',
    en: 'Balanced',
    tagZh: '70+ FPS',
    tagEn: '70+ FPS',
    hintZh: '推薦日常檔：大面板保留柔霧液態玻璃，節點改採純高光玻璃＋菲涅爾亮環，品牌色散懸停流動（保留 ≥75% 質感且穩跑高幀）。',
    hintEn: 'Recommended: keeps panel blur while using specular highlight glass on nodes & hover-only prism shimmer.',
  },
  {
    id: 'high',
    zh: '高',
    en: 'High',
    tagZh: '45–60+',
    tagEn: '45–60+',
    hintZh: '高質感不妥協：保留完整真液態玻璃節點，品牌色散懸停流動，拖曳／縮放畫布時平滑過渡減壓、鬆手即還原。',
    hintEn: 'Full Liquid Glass nodes with hover-only shimmer and smooth temporary blur easing during pan/zoom.',
  },
  {
    id: 'ultra',
    zh: '超高',
    en: 'Ultra',
    tagZh: '滿血',
    tagEn: 'Max',
    hintZh: '100% 滿血原味特效：全時段最高額真折射液態玻璃、品牌七彩色散全時流轉、不降級，專供高階電腦展示。',
    hintEn: 'Uncompromised 100% full optical glass and continuous rainbow prism shimmer for high-end desktops.',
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
        ? 'Active: Low'
        : '目前：低（極速）'
      : effectivePerfTier === 'balanced'
        ? isEn
          ? 'Active: Balanced'
          : '目前：平衡'
        : effectivePerfTier === 'high'
          ? isEn
            ? 'Active: High'
            : '目前：高'
          : isEn
            ? 'Active: Ultra'
            : '目前：超高（滿血）';

  const anyBetaEnabled = BETA_FEATURE_LIST.some((item) => betaFlags[item.id]);

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Performance Tiers (5 Levels)' : '效能與畫質檔位（5 段可調）'}
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn
                ? 'Choose between max FPS and full Liquid Glass fidelity.'
                : '自由平衡流暢幀率與液態玻璃光學質感。'}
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

        <div className="mt-3 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={isEn ? 'Performance mode' : '效能模式'}>
          {PERF_OPTIONS.map((opt) => {
            const active = perfMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPerfMode(opt.id)}
                className={`rounded-lg border px-1.5 py-2 text-center transition-colors ${
                  active
                    ? 'border-sky-500 bg-sky-500/15 text-sky-900 dark:border-sky-400 dark:bg-sky-400/15 dark:text-sky-100'
                    : 'border-zinc-200/80 bg-white/70 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300'
                }`}
              >
                <div className="text-[11px] font-bold">{isEn ? opt.en : opt.zh}</div>
                <div className="mt-0.5 font-mono text-[9px] opacity-70">
                  {isEn ? opt.tagEn : opt.tagZh}
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          {PERF_OPTIONS.find((opt) => opt.id === perfMode)?.[isEn ? 'hintEn' : 'hintZh']}
        </p>

        {(perfMode === 'high' || perfMode === 'ultra') && isLowDevice ? (
          <div
            role="alert"
            className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] font-medium leading-relaxed text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200"
          >
            {isEn
              ? 'Warning: Device assessed as low performance. High/Ultra Glass may cause frame drops; Balanced or Low is recommended.'
              : '請注意：系統評估目前裝置效能偏低，開啟「高 / 超高」檔位可能掉幀，建議改用「平衡」或「低」檔位。'}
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
