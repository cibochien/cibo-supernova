import { describe, expect, it, vi } from 'vitest';
import {
  dispatchStartLiveDemo,
  getLiveDemoScenario,
  getNextLiveDemoSpeed,
  isLitePerfMode,
  LIVE_DEMO_SCENARIOS,
  LIVE_DEMO_SPEEDS,
  LIVE_DEMO_START_EVENT,
  setReactControlledInputValue,
} from '../shell-parts/liveDemoEngine';

describe('liveDemoEngine', () => {
  it('defines all 14 required scenarios across all 5 tools with bilingual narration and valid steps', () => {
    expect(LIVE_DEMO_SCENARIOS).toHaveLength(14);
    for (const id of [
      'tree-add-edit',
      'heap-max-min',
      'traversal-nlr',
      'build-binary-tree',
      'free-tree-demo',
      'linked-list-view',
      'lcrs-convert',
      'copy-paste-sync',
      'graph-dijkstra-horowitz',
      'graph-mst-edit',
      'code-tutorial-js-run',
      'code-tutorial-c-arch',
      'app-sim-huffman-trie',
      'app-sim-import-canvas',
    ] as const) {
      const scenario = getLiveDemoScenario(id);
      expect(scenario).toBeDefined();
      expect(scenario?.toolId.length).toBeGreaterThan(0);
      expect(scenario?.steps.length).toBeGreaterThanOrEqual(1);
      for (const step of scenario?.steps ?? []) {
        expect(step.selector.length).toBeGreaterThan(0);
        expect(step.doingZh.length).toBeGreaterThan(0);
        expect(step.doingEn.length).toBeGreaterThan(0);
        expect(step.purposeZh.length).toBeGreaterThan(0);
        expect(step.purposeEn.length).toBeGreaterThan(0);
      }
    }
  });

  it('dispatches controlled input value updates with input and change events', () => {
    const events: string[] = [];
    const fakeInput = {
      value: '',
      dispatchEvent: vi.fn((ev: Event) => {
        events.push(ev.type);
        return true;
      }),
    } as unknown as HTMLInputElement;

    const origDescriptor = Object.getOwnPropertyDescriptor(
      globalThis.HTMLInputElement?.prototype ?? {},
      'value',
    );
    if (!origDescriptor) {
      // Node test environment without jsdom: fallback path sets value directly
      setReactControlledInputValue(fakeInput, '42');
      expect(fakeInput.value).toBe('42');
      expect(events).toEqual(['input', 'change']);
    } else {
      setReactControlledInputValue(fakeInput, '42');
      expect(events).toEqual(['input', 'change']);
    }
  });

  it('dispatches start event with scenarioId when window is available', () => {
    const dispatched: CustomEvent[] = [];
    const origWindow = globalThis.window;
    vi.stubGlobal('window', {
      dispatchEvent: (ev: CustomEvent) => {
        dispatched.push(ev);
        return true;
      },
    });
    try {
      dispatchStartLiveDemo('heap-max-min');
      expect(dispatched).toHaveLength(1);
      expect(dispatched[0]?.type).toBe(LIVE_DEMO_START_EVENT);
      expect(dispatched[0]?.detail).toEqual({ scenarioId: 'heap-max-min' });
    } finally {
      if (origWindow === undefined) {
        vi.unstubAllGlobals();
      } else {
        vi.stubGlobal('window', origWindow);
      }
    }
  });

  it('detects lite performance mode from documentElement dataset', () => {
    vi.stubGlobal('document', {
      documentElement: { dataset: { perfMode: 'lite' } },
    });
    expect(isLitePerfMode()).toBe(true);

    vi.stubGlobal('document', {
      documentElement: { dataset: { perfMode: 'full' } },
    });
    expect(isLitePerfMode()).toBe(false);
    vi.unstubAllGlobals();
  });

  it('cycles live demo playback speeds cleanly through 1x -> 0.5x -> 0.25x -> 1x', () => {
    expect(LIVE_DEMO_SPEEDS).toEqual([1, 0.5, 0.25]);
    expect(getNextLiveDemoSpeed(1)).toBe(0.5);
    expect(getNextLiveDemoSpeed(0.5)).toBe(0.25);
    expect(getNextLiveDemoSpeed(0.25)).toBe(1);
  });

  it('uses silent BST seeding for demo 1, fast pace for toggles, and correct demo 3 narration order', () => {
    const demo1 = getLiveDemoScenario('tree-add-edit');
    expect(demo1?.silentSeedTree).toBe('50, 30, 70, 20, 40, 60, 80');
    expect(demo1?.steps[0]?.id).toBe('open-mutate-tab');
    expect(demo1?.steps[0]?.pace).toBe('fast');

    const demo3 = getLiveDemoScenario('traversal-nlr');
    const stepIds = demo3?.steps.map((s) => s.id) ?? [];
    expect(stepIds.indexOf('click-preorder')).toBeLessThan(stepIds.indexOf('enable-nlr-color'));
    expect(stepIds.indexOf('enable-nlr-color')).toBeLessThan(stepIds.indexOf('play-traversal'));
    expect(stepIds.indexOf('play-traversal')).toBeLessThan(stepIds.indexOf('collapse-for-floating-pill'));
    expect(stepIds.indexOf('collapse-for-floating-pill')).toBeLessThan(
      stepIds.indexOf('observe-floating-pill'),
    );
  });

  it('guards against dead tree-tab-input selector and verifies demo 4 & demo 5 drag-connect steps', () => {
    for (const scenario of LIVE_DEMO_SCENARIOS) {
      for (const step of scenario.steps) {
        expect(step.selector).not.toContain('tree-tab-input');
      }
    }
    const demo4 = getLiveDemoScenario('build-binary-tree');
    expect(demo4?.steps[0]?.selector).toBe('[data-demo-id="tree-tab-build"]');

    const demo5 = getLiveDemoScenario('free-tree-demo');
    const dragStep = demo5?.steps.find((s) => s.action === 'drag-connect');
    expect(dragStep).toBeDefined();
    expect(dragStep?.handleSelector).toBe('[data-demo-id="free-tree-connect-handle"]');
    expect(dragStep?.targetSelector).toBe('[data-demo-free-node="last"]');
  });
});
