import { describe, expect, it } from 'vitest';
import {
  benchmarkCompareStructures,
  compareStructuresEngine,
  MAX_SAFE_BENCHMARK_N,
} from '../compareStructures';
import { compareStorageEngine, MAX_VISUAL_ARRAY_HEIGHT } from '../compareStorage';
import { SANDBOX_REGISTRY } from '../registry';

describe('sandbox engines (Phase 1 boundary & circuit-breaker suite)', () => {
  it('handles degraded ascending [1..5000] iteratively without stack overflow and keeps AVL balanced', () => {
    const n = 5000;
    const res = benchmarkCompareStructures(n, {
      pattern: 'ascending',
      timeBudgetMs: 5000,
    });
    expect(res.status).toBe('completed');
    if (res.status !== 'completed') return;

    const [, bst, avl] = res.metrics.items;
    expect(bst.height).toBe(n);
    expect(avl.height).toBeLessThanOrEqual(Math.floor(1.44 * Math.log2(n + 2)));
    expect(avl.rotations).toBeGreaterThan(0);
    expect(avl.searchComparisons).toBeLessThan(bst.searchComparisons / 100);
  });

  it('triggers h > 6 visual protection on 8 skewed nodes and computes exact 2^h - 1 waste ratio', () => {
    const snap = compareStorageEngine.simulate({
      values: [1, 2, 3, 4, 5, 6, 7, 8],
      shape: 'right-skewed',
    });

    expect(snap.height).toBe(8);
    expect(snap.height).toBeGreaterThan(MAX_VISUAL_ARRAY_HEIGHT);
    expect(snap.visualProtected).toBe(true);
    expect(snap.visualSlots).toHaveLength(0);
    expect(snap.arrayMetrics.allocatedSlots).toBe(255);
    expect(snap.arrayMetrics.usedSlots).toBe(8);
    expect(snap.arrayWasteRatio).toBeCloseTo((255 - 8) / 255, 6);
    expect(snap.pointerMetrics.allocatedSlots).toBe(8);
  });

  it('aborts cleanly on oversized sampleSize without throwing', () => {
    const res = compareStructuresEngine.benchmark(MAX_SAFE_BENCHMARK_N + 1);
    expect(res.status).toBe('aborted');
    if (res.status === 'aborted') {
      expect(res.reason).toContain('超出安全上限');
    }
  });

  it('aborts cleanly when benchmark exceeds timeBudgetMs', () => {
    let fakeNow = 0;
    const res = benchmarkCompareStructures(1000, {
      pattern: 'ascending',
      timeBudgetMs: 10,
      nowFn: () => {
        fakeNow += 6;
        return fakeNow;
      },
    });
    expect(res.status).toBe('aborted');
    if (res.status === 'aborted') {
      expect(res.reason).toContain('熔斷');
    }
  });

  it('registers modules in binary-tree-first order with valid binaryTreeBridge contracts', () => {
    const ids = SANDBOX_REGISTRY.map((entry) => entry.id);
    expect(ids).toEqual([
      'compare-structures',
      'compare-storage',
      'sim-huffman',
      'sim-leaderboard',
      'sim-autocomplete',
    ]);
    expect(SANDBOX_REGISTRY.filter((e) => e.ready)).toHaveLength(5);

    for (const entry of SANDBOX_REGISTRY) {
      const bridge = entry.binaryTreeBridge;
      expect(bridge.badgeLabel.length).toBeGreaterThan(0);
      expect(bridge.badgeLabelEn.length).toBeGreaterThan(0);
      expect(bridge.oneLineHook.length).toBeGreaterThan(0);
      expect(bridge.oneLineHook.length).toBeLessThanOrEqual(35);
      expect(bridge.mappingRule.length).toBeGreaterThan(0);
      expect(bridge.mappingRuleEn.length).toBeGreaterThan(0);
    }

    expect(compareStructuresEngine.binaryTreeBridge.relationType).toBe('core-binary-tree');
    expect(compareStorageEngine.binaryTreeBridge.relationType).toBe('storage-representation');
  });
});
