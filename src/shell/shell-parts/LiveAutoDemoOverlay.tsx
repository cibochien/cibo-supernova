import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferences } from '../preferences';
import {
  buildSpotlightOverlayPath,
  type SpotlightBox,
} from './useSpotlightTour';
import {
  DemoSelectMenuPreview,
  extractSelectMenuPreview,
  type SelectMenuPreviewState,
} from './DemoSelectMenuPreview';
import {
  getLiveDemoScenario,
  getNextLiveDemoSpeed,
  isLitePerfMode,
  LIVE_DEMO_START_EVENT,
  setReactControlledInputValue,
  type LiveDemoScenario,
  type LiveDemoScenarioId,
  type LiveDemoSpeed,
} from './liveDemoEngine';

interface CursorVisual {
  readonly x: number;
  readonly y: number;
  readonly pressing: boolean;
  readonly rippleSeq: number;
  readonly holdProgress: number; // 0..1
}

interface ActiveDemoState {
  readonly scenario: LiveDemoScenario;
  readonly stepIndex: number;
  readonly spotlight: SpotlightBox | null;
  readonly cursor: CursorVisual;
}

function getElementCenterBox(el: Element, pad = 6): { box: SpotlightBox; cx: number; cy: number } {
  const rect = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(4, rect.left - pad);
  const top = Math.max(4, rect.top - pad);
  const width = Math.min(Math.max(28, rect.width + pad * 2), Math.max(28, vw - left - 4));
  const height = Math.min(Math.max(24, rect.height + pad * 2), Math.max(24, vh - top - 4));
  return {
    box: { top, left, width, height },
    cx: rect.left + rect.width / 2,
    cy: rect.top + rect.height / 2,
  };
}

function collapseTreeTopPanels(isSyntheticRef: { current: boolean }): void {
  if (typeof document === 'undefined') return;
  const checks: ReadonlyArray<{ readonly panelSelector: string; readonly tabSelector: string }> = [
    { panelSelector: '#tree-input-textarea', tabSelector: '[data-demo-id="tree-tab-build"]' },
    {
      panelSelector: '[data-demo-id="traversal-nlr-toggle"]',
      tabSelector: '[data-demo-id="tree-tab-animate"]',
    },
    {
      panelSelector: '[data-demo-id="mutate-value-input"]',
      tabSelector: '[data-demo-id="tree-tab-mutate"]',
    },
  ];
  isSyntheticRef.current = true;
  try {
    for (const item of checks) {
      if (document.querySelector(item.panelSelector)) {
        const tabBtn = document.querySelector(item.tabSelector);
        if (tabBtn instanceof HTMLElement) {
          tabBtn.click();
        }
      }
    }
  } finally {
    isSyntheticRef.current = false;
  }
}

function ensureStandardTreeView(isSyntheticRef: { current: boolean }): void {
  if (typeof document === 'undefined') return;
  // 若畫布已處於標準樹狀圖，直接跳過避免多餘操作右側抽屜
  if (document.querySelector('[data-demo-id="tree-canvas-root-node"]')) return;
  isSyntheticRef.current = true;
  try {
    let stdBtn = document.querySelector('[data-demo-id="view-standard-tree"]');
    if (!stdBtn) {
      const expandBtn = document.querySelector('[data-demo-id="structure-drawer-expand"]');
      if (expandBtn instanceof HTMLElement) {
        expandBtn.click();
        stdBtn = document.querySelector('[data-demo-id="view-standard-tree"]');
      }
    }
    if (stdBtn instanceof HTMLElement) {
      stdBtn.click();
    }
  } finally {
    isSyntheticRef.current = false;
  }
}

function fitActiveCanvasesToCenter(isSyntheticRef: { current: boolean }): void {
  if (typeof document === 'undefined') return;
  const fitBtns = document.querySelectorAll('[data-demo-id="canvas-fit-view-btn"]');
  if (fitBtns.length === 0) return;
  isSyntheticRef.current = true;
  try {
    for (const btn of fitBtns) {
      if (btn instanceof HTMLElement) {
        btn.click();
      }
    }
  } finally {
    isSyntheticRef.current = false;
  }
}

async function silentSeedDemoTree(
  seedValue: string,
  isSyntheticRef: { current: boolean },
  sleepFn: (ms: number) => Promise<boolean>,
): Promise<boolean> {
  if (typeof document === 'undefined') return true;
  if (!document.querySelector('#tree-input-textarea')) {
    const inputTab = document.querySelector('[data-demo-id="tree-tab-build"]');
    if (inputTab instanceof HTMLElement) {
      isSyntheticRef.current = true;
      try {
        inputTab.click();
      } finally {
        isSyntheticRef.current = false;
      }
    }
  }
  let textarea: Element | null = null;
  for (let i = 0; i < 6 && !textarea; i += 1) {
    textarea = document.querySelector('#tree-input-textarea');
    if (!textarea && !(await sleepFn(60))) return false;
  }
  const buildBtn = document.querySelector('[data-demo-id="input-build-btn"]');
  if (textarea instanceof HTMLTextAreaElement && buildBtn instanceof HTMLElement) {
    isSyntheticRef.current = true;
    try {
      setReactControlledInputValue(textarea, seedValue);
      if (!(await sleepFn(60))) return false;
      buildBtn.click();
    } finally {
      isSyntheticRef.current = false;
    }
    if (!(await sleepFn(120))) return false;
  }
  collapseTreeTopPanels(isSyntheticRef);
  return sleepFn(80);
}

export function LiveAutoDemoOverlay() {
  const { locale, uiSkin } = usePreferences();
  const isEn = locale === 'en';
  const [demo, setDemo] = useState<ActiveDemoState | null>(null);
  const [selectPreview, setSelectPreview] = useState<SelectMenuPreviewState | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [showReturnPill, setShowReturnPill] = useState(false);
  const [paused, setPaused] = useState(false);
  const returnPillTimerRef = useRef<number | null>(null);
  const activeTargetElRef = useRef<Element | null>(null);
  const [speed, setSpeed] = useState<LiveDemoSpeed>(1);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const pausedRef = useRef(false);
  const speedRef = useRef<LiveDemoSpeed>(1);
  const isSyntheticActionRef = useRef(false);
  const runIdRef = useRef(0);

  const abortRef = useRef<{ cancelled: boolean; timers: number[]; rafs: number[] }>({
    cancelled: false,
    timers: [],
    rafs: [],
  });

  const dismissReturnPill = useCallback(() => {
    if (returnPillTimerRef.current !== null) {
      window.clearTimeout(returnPillTimerRef.current);
      returnPillTimerRef.current = null;
    }
    setShowReturnPill(false);
  }, []);

  const triggerReturnPill = useCallback(() => {
    dismissReturnPill();
    setShowReturnPill(true);
    returnPillTimerRef.current = window.setTimeout(() => {
      returnPillTimerRef.current = null;
      setShowReturnPill(false);
    }, 5000);
  }, [dismissReturnPill]);

  const stopDemo = useCallback(() => {
    runIdRef.current += 1;
    abortRef.current.cancelled = true;
    for (const id of abortRef.current.timers) window.clearTimeout(id);
    for (const id of abortRef.current.rafs) window.cancelAnimationFrame(id);
    abortRef.current.timers = [];
    abortRef.current.rafs = [];
    pausedRef.current = false;
    speedRef.current = 1;
    setPaused(false);
    setSpeed(1);
    setPreparing(false);
    setSelectPreview(null);
    activeTargetElRef.current = null;
    setDemo(null);
  }, []);

  const syncSpotlightToElement = useCallback((el: Element | null) => {
    if (!el || !el.isConnected) return;
    const { box } = getElementCenterBox(el);
    setDemo((prev) => (prev ? { ...prev, spotlight: box } : null));
  }, []);

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

  const cycleSpeed = useCallback(() => {
    const next = getNextLiveDemoSpeed(speedRef.current);
    speedRef.current = next;
    setSpeed(next);
  }, []);

  const sleep = useCallback((baseMs: number) => {
    return new Promise<boolean>((resolve) => {
      if (abortRef.current.cancelled) {
        resolve(false);
        return;
      }
      let remaining = baseMs;
      const tick = () => {
        if (abortRef.current.cancelled) {
          resolve(false);
          return;
        }
        if (!pausedRef.current) {
          remaining -= 36 * speedRef.current;
        }
        if (remaining <= 0) {
          resolve(true);
          return;
        }
        const id = window.setTimeout(tick, 50);
        abortRef.current.timers.push(id);
      };
      const id = window.setTimeout(tick, 50);
      abortRef.current.timers.push(id);
    });
  }, []);

  const runScenario = useCallback(
    async (scenarioId: LiveDemoScenarioId) => {
      const scenario = getLiveDemoScenario(scenarioId);
      if (!scenario) return;

      // 演示完成後自動收合上方功能面板
      collapseTreeTopPanels(isSyntheticActionRef);
      dismissReturnPill();
      stopDemo();
      setPreparing(true);
      const myRunId = runIdRef.current;
      abortRef.current = { cancelled: false, timers: [], rafs: [] };

      // 切換至目標工具並等待懶載入與 DOM 就緒（通用相容所有 React.lazy() 工具，零平時效能損耗）
      window.dispatchEvent(
        new CustomEvent('cbs:select-tool', { detail: { toolId: scenario.toolId } }),
      );
      if (!(await sleep(220))) return;
      const firstRequiredSelector =
        scenario.toolId === 'free-tree'
          ? 'svg[aria-label="Free General Tree Canvas"]'
          : scenario.steps.find((s) => !s.optional)?.selector;
      if (firstRequiredSelector) {
        for (let wait = 0; wait < 10; wait += 1) {
          if (document.querySelector(firstRequiredSelector)) break;
          if (!(await sleep(200))) return;
        }
      }

      // 若劇本需要標準樹狀圖視圖，自動切回標準樹狀圖（避免停在 LCRS / 鏈結串列導致面板停用或出錯）
      if (scenario.ensureStandardTreeView) {
        ensureStandardTreeView(isSyntheticActionRef);
        if (!(await sleep(220))) return;
      }

      // 演示開始前先收合上方功能面板，避免 toggle 誤關導致找不到目標元素
      collapseTreeTopPanels(isSyntheticActionRef);
      // 若劇本需要預設可演示樹，於游標進場前背景靜默建樹
      if (scenario.silentSeedTree) {
        if (!(await silentSeedDemoTree(scenario.silentSeedTree, isSyntheticActionRef, sleep))) {
          return;
        }
      }
      // 讓標準樹狀圖與自由一般樹等所有畫布在演示前自動置中對齊
      fitActiveCanvasesToCenter(isSyntheticActionRef);
      if (!(await sleep(120))) return;
      setPreparing(false);

      const initX = Math.round(window.innerWidth * 0.5);
      const initY = Math.round(window.innerHeight * 0.5);
      let rippleSeq = 0;

      for (let i = 0; i < scenario.steps.length; i += 1) {
        if (abortRef.current.cancelled || runIdRef.current !== myRunId) return;
        const step = scenario.steps[i];
        if (!step) continue;

        // 若此步驟是展開面板且目標面板已展開，直接跳過避免 toggle 反關
        if (step.ensureOpenPanelSelector && document.querySelector(step.ensureOpenPanelSelector)) {
          continue;
        }

        let targetEl = document.querySelector(step.selector);
        if (!targetEl && !step.optional) {
          for (let retry = 0; retry < 5 && !targetEl; retry += 1) {
            if (!(await sleep(260))) return;
            targetEl = document.querySelector(step.selector);
          }
        }
        if (!targetEl || abortRef.current.cancelled) continue;

        activeTargetElRef.current = targetEl;
        const { box, cx, cy } = getElementCenterBox(targetEl);
        setSelectPreview(null);
        setDemo((prev) => ({
          scenario,
          stepIndex: i,
          spotlight: box,
          cursor: {
            x: cx,
            y: cy,
            pressing: false,
            rippleSeq: prev?.cursor.rippleSeq ?? 0,
            holdProgress: 0,
          },
        }));

        // 分級節奏：開關/分頁/收合採輕快節奏（340ms 飛行 + 110ms 按下），核心視覺操作保留充足觀察時間
        const isFastStep = step.pace === 'fast';
        if (!(await sleep(isFastStep ? 340 : 620))) return;

        if (step.action === 'click' || step.action === 'ensure-checked') {
          const alreadyChecked =
            step.action === 'ensure-checked' && targetEl.getAttribute('aria-checked') === 'true';
          rippleSeq += 1;
          setDemo((prev) =>
            prev
              ? { ...prev, cursor: { ...prev.cursor, pressing: true, rippleSeq } }
              : null,
          );
          if (!(await sleep(isFastStep ? 110 : 180))) return;
          if (!alreadyChecked && targetEl instanceof HTMLElement) {
            isSyntheticActionRef.current = true;
            try {
              targetEl.click();
            } finally {
              isSyntheticActionRef.current = false;
            }
          }
          setDemo((prev) =>
            prev ? { ...prev, cursor: { ...prev.cursor, pressing: false } } : null,
          );
          window.requestAnimationFrame(() => syncSpotlightToElement(targetEl));
        } else if (
          step.action === 'type' &&
          (targetEl instanceof HTMLInputElement ||
            targetEl instanceof HTMLTextAreaElement ||
            targetEl instanceof HTMLSelectElement)
        ) {
          rippleSeq += 1;
          setDemo((prev) =>
            prev ? { ...prev, cursor: { ...prev.cursor, pressing: true, rippleSeq } } : null,
          );
          targetEl.focus();
          if (targetEl instanceof HTMLSelectElement) {
            const targetVal = step.value ?? '';
            const previewState = extractSelectMenuPreview(targetEl, box, targetVal);
            setSelectPreview(previewState);
            setDemo((prev) =>
              prev ? { ...prev, cursor: { ...prev.cursor, pressing: false } } : null,
            );
            if (!(await sleep(850))) return;
            setSelectPreview((prev) => (prev ? { ...prev, highlightTarget: true } : null));
            rippleSeq += 1;
            setDemo((prev) =>
              prev ? { ...prev, cursor: { ...prev.cursor, pressing: true, rippleSeq } } : null,
            );
            if (!(await sleep(550))) return;
            setReactControlledInputValue(targetEl, targetVal);
            setSelectPreview(null);
            setDemo((prev) =>
              prev ? { ...prev, cursor: { ...prev.cursor, pressing: false } } : null,
            );
            // 選完後重算焦點框尺寸，確保框線隨新文字寬度拉長或縮短
            if (!(await sleep(90))) return;
            syncSpotlightToElement(targetEl);
          } else {
            if (!(await sleep(160))) return;
            setReactControlledInputValue(targetEl, step.value ?? '');
            setDemo((prev) =>
              prev ? { ...prev, cursor: { ...prev.cursor, pressing: false } } : null,
            );
            window.requestAnimationFrame(() => syncSpotlightToElement(targetEl));
          }
        } else if (step.action === 'long-press') {
          const holdMs = step.holdMs ?? 2150;
          rippleSeq += 1;
          isSyntheticActionRef.current = true;
          try {
            targetEl.dispatchEvent(
              new PointerEvent('pointerdown', {
                bubbles: true,
                button: 0,
                clientX: cx,
                clientY: cy,
              }),
            );
          } finally {
            isSyntheticActionRef.current = false;
          }
          let elapsed = 0;
          let lastTs = performance.now();
          await new Promise<void>((resolve) => {
            const tick = (now: number) => {
              if (abortRef.current.cancelled) {
                resolve();
                return;
              }
              const dt = now - lastTs;
              lastTs = now;
              if (!pausedRef.current) {
                elapsed += dt * speedRef.current;
              }
              const p = Math.min(1, elapsed / holdMs);
              setDemo((prev) =>
                prev
                  ? {
                      ...prev,
                      cursor: { ...prev.cursor, pressing: true, rippleSeq, holdProgress: p },
                    }
                  : null,
              );
              if (p < 1) {
                const rafId = window.requestAnimationFrame(tick);
                abortRef.current.rafs.push(rafId);
              } else {
                resolve();
              }
            };
            const rafId = window.requestAnimationFrame(tick);
            abortRef.current.rafs.push(rafId);
          });
          if (abortRef.current.cancelled) {
            targetEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            return;
          }
          targetEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
          setDemo((prev) =>
            prev
              ? { ...prev, cursor: { ...prev.cursor, pressing: false, holdProgress: 0 } }
              : null,
          );
        } else if (step.action === 'drag-connect' && step.targetSelector) {
          const destEl = document.querySelector(step.targetSelector);
          if (destEl) {
            const dest = getElementCenterBox(destEl);
            isSyntheticActionRef.current = true;
            try {
              targetEl.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, clientX: cx, clientY: cy }));
              targetEl.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false, clientX: cx, clientY: cy }));
              targetEl.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, clientX: cx, clientY: cy }));
              targetEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false, clientX: cx, clientY: cy }));
            } finally {
              isSyntheticActionRef.current = false;
            }
            if (!(await sleep(260))) return;
            const handleEl = step.handleSelector
              ? (document.querySelector(step.handleSelector) ?? targetEl)
              : targetEl;
            const startPt = getElementCenterBox(handleEl);
            activeTargetElRef.current = handleEl;
            // 先將游標與聚光燈精準移至左下角 ↗ 拉線按鈕並稍停，讓觀眾看清楚拉線起點
            setDemo((prev) =>
              prev
                ? {
                    ...prev,
                    spotlight: startPt.box,
                    cursor: { ...prev.cursor, x: startPt.cx, y: startPt.cy, pressing: false },
                  }
                : null,
            );
            if (!(await sleep(440))) return;
            rippleSeq += 1;
            isSyntheticActionRef.current = true;
            try {
              handleEl.dispatchEvent(
                new PointerEvent('pointerdown', {
                  bubbles: true,
                  button: 0,
                  pointerId: 1,
                  clientX: startPt.cx,
                  clientY: startPt.cy,
                }),
              );
            } finally {
              isSyntheticActionRef.current = false;
            }
            const dragHost =
              handleEl.closest('[data-demo-id="free-tree-canvas"]') ??
              handleEl.closest('div') ??
              document.body;
            const dragMs = 1050;
            let elapsed = 0;
            let lastTs = performance.now();
            await new Promise<void>((resolve) => {
              const tick = (now: number) => {
                if (abortRef.current.cancelled) {
                  resolve();
                  return;
                }
                const dt = now - lastTs;
                lastTs = now;
                if (!pausedRef.current) elapsed += dt * speedRef.current;
                const t = Math.min(1, elapsed / dragMs);
                const nx = startPt.cx + (dest.cx - startPt.cx) * t;
                const ny = startPt.cy + (dest.cy - startPt.cy) * t;
                setDemo((prev) =>
                  prev
                    ? { ...prev, cursor: { ...prev.cursor, x: nx, y: ny, pressing: true, rippleSeq } }
                    : null,
                );
                isSyntheticActionRef.current = true;
                try {
                  dragHost.dispatchEvent(
                    new PointerEvent('pointermove', {
                      bubbles: true,
                      button: 0,
                      buttons: 1,
                      pointerId: 1,
                      clientX: nx,
                      clientY: ny,
                    }),
                  );
                } finally {
                  isSyntheticActionRef.current = false;
                }
                if (t < 1) {
                  const rafId = window.requestAnimationFrame(tick);
                  abortRef.current.rafs.push(rafId);
                } else {
                  resolve();
                }
              };
              const rafId = window.requestAnimationFrame(tick);
              abortRef.current.rafs.push(rafId);
            });
            if (!abortRef.current.cancelled) {
              isSyntheticActionRef.current = true;
              try {
                dragHost.dispatchEvent(
                  new PointerEvent('pointerup', {
                    bubbles: true,
                    button: 0,
                    pointerId: 1,
                    clientX: dest.cx,
                    clientY: dest.cy,
                  }),
                );
              } finally {
                isSyntheticActionRef.current = false;
              }
            }
            setDemo((prev) =>
              prev ? { ...prev, cursor: { ...prev.cursor, pressing: false } } : null,
            );
          }
        } else {
          // observe step: gently park cursor near bottom-right of spotlight
          setDemo((prev) =>
            prev
              ? {
                  ...prev,
                  cursor: {
                    ...prev.cursor,
                    x: Math.min(window.innerWidth - 48, initX + 120),
                    y: Math.min(window.innerHeight - 48, initY + 80),
                  },
                }
              : null,
          );
        }

        if (!(await sleep(step.delayAfterMs))) return;
      }

      // 演示完成後自動收合上方功能面板並顯示 5 秒「跳回繼續學習」按鈕
      collapseTreeTopPanels(isSyntheticActionRef);
      stopDemo();
      triggerReturnPill();
    },
    [dismissReturnPill, sleep, stopDemo, syncSpotlightToElement, triggerReturnPill],
  );

  const exitDemoWithReturn = useCallback(() => {
    collapseTreeTopPanels(isSyntheticActionRef);
    stopDemo();
    triggerReturnPill();
  }, [stopDemo, triggerReturnPill]);

  useEffect(() => {
    const onStart = (event: Event) => {
      const detail = (event as CustomEvent<{ readonly scenarioId?: LiveDemoScenarioId }>).detail;
      if (detail?.scenarioId) {
        void runScenario(detail.scenarioId);
      }
    };
    window.addEventListener(LIVE_DEMO_START_EVENT, onStart);
    return () => {
      window.removeEventListener(LIVE_DEMO_START_EVENT, onStart);
      // 演示完成後自動收合上方功能面板
      collapseTreeTopPanels(isSyntheticActionRef);
      dismissReturnPill();
      stopDemo();
    };
  }, [dismissReturnPill, runScenario, stopDemo]);

  useEffect(() => {
    if (!demo) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        exitDemoWithReturn();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!event.isTrusted || isSyntheticActionRef.current) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[data-live-demo-capsule="true"]')) return;
      exitDemoWithReturn();
    };
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const el = activeTargetElRef.current;
      if (el && el.isConnected) {
        const { box, cx, cy } = getElementCenterBox(el);
        setDemo((prev) =>
          prev
            ? { ...prev, spotlight: box, cursor: { ...prev.cursor, x: cx, y: cy } }
            : null,
        );
      }
    };
    const observedEl = activeTargetElRef.current;
    let resizeObserver: ResizeObserver | null = null;
    if (observedEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        syncSpotlightToElement(observedEl);
      });
      resizeObserver.observe(observedEl);
    }
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', onResize);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', onResize);
    };
  }, [demo, exitDemoWithReturn, syncSpotlightToElement]);

  if (!demo) {
    if (preparing) {
      return (
        <div
          aria-live="polite"
          className="cbs-modal-sheet-enter pointer-events-none fixed left-1/2 top-1/2 z-[90] flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-2xl border border-indigo-300/75 bg-white/92 px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-2xl backdrop-blur-md dark:border-indigo-400/50 dark:bg-slate-900/92 dark:text-indigo-200"
        >
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <span>{isEn ? 'Preparing demo canvas…' : '正在準備演示畫面…'}</span>
        </div>
      );
    }
    if (!showReturnPill) return null;
    return (
      <button
        type="button"
        onClick={() => {
          dismissReturnPill();
          window.dispatchEvent(new CustomEvent('cbs:open-manual-guides'));
        }}
        className="cbs-modal-sheet-enter pointer-events-auto fixed bottom-6 left-1/2 z-[90] inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-indigo-400/75 bg-white/92 px-4 py-2 text-xs font-bold text-indigo-700 shadow-[0_12px_30px_-8px_rgba(79,70,229,0.42),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md transition-transform duration-150 hover:scale-[1.04] hover:border-indigo-500 hover:bg-white active:scale-[0.97] dark:border-indigo-400/55 dark:bg-slate-900/92 dark:text-indigo-200 dark:shadow-[0_14px_32px_-8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] dark:hover:bg-slate-900"
      >
        {uiSkin === 'default' ? (
          <span aria-hidden="true">✨</span>
        ) : (
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 1.5 8.3 5.2 12 6.5 8.3 7.8 7 11.5 5.7 7.8 2 6.5 5.7 5.2 7 1.5Z" />
          </svg>
        )}
        <span>{isEn ? 'Back to Learning' : '跳回繼續學習'}</span>
      </button>
    );
  }

  const lite = isLitePerfMode();
  const step = demo.scenario.steps[demo.stepIndex];
  if (!step) return null;
  const totalSteps = demo.scenario.steps.length;
  const progressPct = Math.round(((demo.stepIndex + 1) / totalSteps) * 100);
  const capsuleOnTop = demo.cursor.y > viewport.height * 0.62;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[85]"
      aria-live="polite"
      data-live-demo-active="true"
    >
      {/* 低遮光度聚光燈暗幕（保留演算法動畫細節清晰可見） */}
      <svg
        className="pointer-events-none fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        aria-hidden="true"
      >
        <path
          d={buildSpotlightOverlayPath(viewport.width, viewport.height, demo.spotlight, 14)}
          fill="rgba(9, 9, 11, 0.34)"
          fillRule="evenodd"
        />
      </svg>

      {demo.spotlight ? (
        <span
          aria-hidden="true"
          style={{
            top: `${demo.spotlight.top}px`,
            left: `${demo.spotlight.left}px`,
            width: `${demo.spotlight.width}px`,
            height: `${demo.spotlight.height}px`,
          }}
          className={`pointer-events-none fixed block rounded-xl border-2 border-indigo-400 transition-all duration-300 ${
            lite ? '' : 'shadow-[0_0_20px_rgba(99,102,241,0.55)]'
          }`}
        />
      ) : null}

      {selectPreview ? (
        <DemoSelectMenuPreview preview={selectPreview} isEn={isEn} viewport={viewport} />
      ) : null}

      {/* Pure GPU 蘋果液態玻璃幽靈游標（lite 模式降級為純色高對比） */}
      <div
        aria-hidden="true"
        style={{
          transform: `translate3d(${demo.cursor.x}px, ${demo.cursor.y}px, 0)`,
          transition: paused ? 'none' : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="pointer-events-none fixed left-0 top-0 z-[88] will-change-transform"
      >
        <div
          className={`relative -ml-3.5 -mt-3.5 flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-150 ${
            demo.cursor.pressing ? 'scale-75' : 'scale-100'
          } ${
            lite
              ? 'border-2 border-white bg-indigo-600'
              : 'border border-white/85 bg-white/35 shadow-[0_8px_22px_rgba(15,23,42,0.35),inset_0_1px_2px_rgba(255,255,255,0.9)] backdrop-blur-md'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${lite ? 'bg-white' : 'bg-indigo-600 shadow-[0_0_6px_#6366f1]'}`}
          />
          {demo.cursor.holdProgress > 0 ? (
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              className="pointer-events-none absolute -inset-1 -rotate-90"
            >
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="#6366f1"
                strokeWidth="3"
                strokeDasharray={94.25}
                strokeDashoffset={94.25 * (1 - demo.cursor.holdProgress)}
                strokeLinecap="round"
              />
            </svg>
          ) : null}
        </div>
        {!lite && demo.cursor.rippleSeq > 0 ? (
          <span
            key={demo.cursor.rippleSeq}
            className="pointer-events-none absolute -left-5 -top-5 h-10 w-10 animate-ping rounded-full border-2 border-indigo-400/75"
            style={{ animationIterationCount: 1, animationDuration: '420ms' }}
          />
        ) : null}
      </div>

      {/* 雙行即時解說膠囊（自動避開游標上下位置） */}
      <div
        data-live-demo-capsule="true"
        className={`pointer-events-auto fixed inset-x-0 z-[90] mx-auto w-[min(94vw,540px)] rounded-2xl border px-4 py-3 shadow-2xl transition-opacity duration-200 ${
          capsuleOnTop ? 'top-16' : 'bottom-5'
        } ${
          lite
            ? 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            : 'liquid-glass border-indigo-300/70 bg-white/92 text-slate-900 dark:border-indigo-500/40 dark:bg-slate-900/90 dark:text-slate-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
            <span>{isEn ? demo.scenario.labelEn : demo.scenario.labelZh}</span>
            <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px]">
              {demo.stepIndex + 1} / {totalSteps}
            </span>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={togglePause}
              className="w-[4.5rem] shrink-0 rounded-lg border border-slate-300/80 bg-white/80 py-0.5 text-center text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              {paused ? (isEn ? '▶ Resume' : '▶ 繼續') : isEn ? '⏸ Pause' : '⏸ 暫停'}
            </button>
            <button
              type="button"
              onClick={cycleSpeed}
              className="w-12 shrink-0 rounded-lg border border-indigo-300/80 bg-indigo-50/80 py-0.5 text-center font-mono text-[11px] font-bold tabular-nums text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              {speed}x
            </button>
            <button
              type="button"
              onClick={exitDemoWithReturn}
              className="shrink-0 rounded-lg border border-rose-300/80 bg-rose-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/60 dark:text-rose-200"
            >
              {isEn ? 'Exit Demo (ESC)' : '退出動畫 (ESC)'}
            </button>
          </div>
        </div>

        <div className="mt-2 space-y-1 text-xs">
          <p className="font-semibold text-slate-900 dark:text-white">
            <span className="text-indigo-600 dark:text-indigo-400">
              {isEn ? 'Doing: ' : '正在執行：'}
            </span>
            {isEn ? step.doingEn : step.doingZh}
          </p>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {isEn ? 'Why it matters: ' : '核心作用：'}
            </span>
            {isEn ? step.purposeEn : step.purposeZh}
          </p>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
