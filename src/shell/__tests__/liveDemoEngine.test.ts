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
  it('defines all 8 required scenarios with bilingual narration and valid steps', () => {
    expect(LIVE_DEMO_SCENARIOS).toHaveLength(8);
    for (const id of [
      'tree-add-edit',
      'heap-max-min',
      'traversal-nlr',
      'build-binary-tree',
      'free-tree-demo',
      'linked-list-view',
      'lcrs-convert',
      'copy-paste-sync',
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

  it('cycles live demo playback speeds cleanly through 0.5x -> 1x -> 1.5x -> 2x -> 0.5x', () => {
    expect(LIVE_DEMO_SPEEDS).toEqual([0.5, 1, 1.5, 2]);
    expect(getNextLiveDemoSpeed(0.5)).toBe(1);
    expect(getNextLiveDemoSpeed(1)).toBe(1.5);
    expect(getNextLiveDemoSpeed(1.5)).toBe(2);
    expect(getNextLiveDemoSpeed(2)).toBe(0.5);
  });
});
