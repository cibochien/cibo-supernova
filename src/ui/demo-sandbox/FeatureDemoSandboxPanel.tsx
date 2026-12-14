import { useEffect, useState } from 'react';
import { DEMO_SCENARIOS, type DemoScenarioId } from './demoScripts';
import { DynamicIslandStage } from './DynamicIslandStage';
import { GenericDemoStage } from './GenericDemoStage';

interface FeatureDemoSandboxPanelProps {
  readonly isEn: boolean;
}

/**
 * 完全隔離的「說明欄：滑鼠自動操作所有功能」展示沙盒。
 * 不讀寫任何主畫布狀態、不引入 src/tools/* 元件，安全驗證互動與靈動島分離手感。
 */
export function FeatureDemoSandboxPanel({ isEn }: FeatureDemoSandboxPanelProps) {
  const [scenarioId, setScenarioId] = useState<DemoScenarioId>('dynamic-island-add');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [playAll, setPlayAll] = useState(true);
  const [speedMs, setSpeedMs] = useState<number>(1750);
  const [interactiveHover, setInteractiveHover] = useState(false);
  const [manualCommitted, setManualCommitted] = useState(false);

  const scenarioIndex = Math.max(
    0,
    DEMO_SCENARIOS.findIndex((s) => s.id === scenarioId),
  );
  const scenario = DEMO_SCENARIOS[scenarioIndex] ?? DEMO_SCENARIOS[0];
  const steps = scenario?.steps ?? [];
  const stepsLength = Math.max(1, steps.length);
  const safeStepIdx = stepIdx % stepsLength;
  const currentStep = steps[safeStepIdx] ?? steps[0];

  useEffect(() => {
    if (!playing || interactiveHover) return undefined;
    const timer = window.setInterval(() => {
      setManualCommitted(false);
      setStepIdx((prev) => {
        if (prev + 1 < stepsLength) return prev + 1;
        if (playAll) {
          const nextScenario = DEMO_SCENARIOS[(scenarioIndex + 1) % DEMO_SCENARIOS.length];
          if (nextScenario) setScenarioId(nextScenario.id);
        }
        return 0;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [playing, interactiveHover, stepsLength, playAll, scenarioIndex, speedMs]);

  if (!scenario || !currentStep) return null;

  const handleSelectScenario = (id: DemoScenarioId) => {
    setScenarioId(id);
    setStepIdx(0);
    setInteractiveHover(false);
    setManualCommitted(false);
  };

  return (
    <div className="space-y-3">
      {/* 隔離聲明條 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3 py-2 text-[11px] text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-200">
        <span>
          {isEn
            ? 'Isolated Demo Sandbox — Auto-cursor walkthrough & Dynamic Island preview (zero impact on main canvas).'
            : '獨立隔離展示沙盒 — 虛擬滑鼠自動操作全功能，含靈動島液態分離新增節點（絕不污染主畫布）。'}
        </span>
        <span className="rounded-full bg-indigo-600/15 px-2 py-0.5 font-mono text-[10px] font-bold">
          {isEn ? scenario.badgeEn : scenario.badgeZh}
        </span>
      </div>

      {/* 5 大功能劇本選擇膠囊 */}
      <div className="flex flex-wrap gap-1.5">
        {DEMO_SCENARIOS.map((item) => {
          const active = item.id === scenario.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectScenario(item.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {isEn ? item.tabEn : item.tabZh}
            </button>
          );
        })}
      </div>

      {/* 視覺演示舞台 */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/40 p-3 dark:border-slate-700 dark:from-zinc-900 dark:to-indigo-950/25">
        {scenario.id === 'dynamic-island-add' ? (
          <DynamicIslandStage
            step={currentStep}
            isEn={isEn}
            interactiveHover={interactiveHover}
            onInteractiveHoverChange={(hovered) => {
              setInteractiveHover(hovered);
              if (!hovered) setManualCommitted(false);
            }}
            manualCommitted={manualCommitted}
            onManualCommit={() => setManualCommitted(true)}
          />
        ) : (
          <GenericDemoStage scenarioId={scenario.id} step={currentStep} isEn={isEn} />
        )}

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            {interactiveHover
              ? isEn
                ? 'Interactive Preview: Hovering "+" reveals the ghost child — click "+" to commit!'
                : '親自試手感中：懸停「+」呈現虛化預覽落點，直接點擊「+」可模擬落成新節點！'
              : isEn
                ? currentStep.captionEn
                : currentStep.captionZh}
          </p>
          <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">
            {safeStepIdx + 1} / {steps.length}
          </span>
        </div>
      </div>

      {/* 播放與連播控制列 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-[11px] dark:border-slate-700/80 dark:bg-slate-900/50">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="rounded-lg bg-indigo-600 px-2.5 py-1 font-bold text-white hover:bg-indigo-500"
          >
            {playing ? (isEn ? 'Pause' : '暫停') : isEn ? 'Play' : '播放'}
          </button>
          <button
            type="button"
            onClick={() => {
              setManualCommitted(false);
              setStepIdx((prev) => (prev - 1 + steps.length) % steps.length);
            }}
            className="rounded-lg border border-slate-300 px-2 py-1 font-semibold text-slate-700 hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isEn ? '← Prev' : '← 上一步'}
          </button>
          <button
            type="button"
            onClick={() => {
              setManualCommitted(false);
              setStepIdx((prev) => (prev + 1) % steps.length);
            }}
            className="rounded-lg border border-slate-300 px-2 py-1 font-semibold text-slate-700 hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isEn ? 'Next →' : '下一步 →'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1 text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={playAll}
              onChange={(e) => setPlayAll(e.target.checked)}
              className="accent-indigo-600"
            />
            <span>{isEn ? 'Auto-cycle all' : '全部連播'}</span>
          </label>
          <button
            type="button"
            onClick={() =>
              setSpeedMs((ms) => (ms === 1750 ? 1150 : ms === 1150 ? 2400 : 1750))
            }
            className="rounded-md border border-slate-300 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {speedMs === 1150 ? '1.5x' : speedMs === 2400 ? '0.75x' : '1.0x'}
          </button>
        </div>
      </div>
    </div>
  );
}
