import { describe, expect, it } from 'vitest';
import {
  BETA_FEATURE_LIST,
  DEFAULT_PERF_MODE,
  assessDevicePerformance,
  detectSvgBackdropFilterSupport,
  getDefaultBetaFlags,
  readStoredBetaFlags,
  readStoredPerfMode,
  resolveEffectivePerfTier,
  writeStoredBetaFlags,
  writeStoredPerfMode,
} from '../featureFlags';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

function createThrowingStorage() {
  return {
    getItem: () => {
      throw new Error('SecurityError: storage disabled');
    },
    setItem: () => {
      throw new Error('QuotaExceededError: storage disabled');
    },
  };
}

describe('featureFlags & perfMode persistence', () => {
  it('reads and writes valid perfMode and falls back on corrupt or throwing storage', () => {
    const storage = createMemoryStorage();
    expect(readStoredPerfMode(storage)).toBe(DEFAULT_PERF_MODE);

    writeStoredPerfMode('lite', storage);
    expect(readStoredPerfMode(storage)).toBe('lite');

    writeStoredPerfMode('balanced', storage);
    expect(readStoredPerfMode(storage)).toBe('balanced');

    writeStoredPerfMode('high', storage);
    expect(readStoredPerfMode(storage)).toBe('high');

    writeStoredPerfMode('ultra', storage);
    expect(readStoredPerfMode(storage)).toBe('ultra');

    // Legacy stored values migrate cleanly
    const legacyFull = createMemoryStorage({ 'cibo-perf-mode': 'full' });
    expect(readStoredPerfMode(legacyFull)).toBe('ultra');

    const corrupt = createMemoryStorage({ 'cibo-perf-mode': 'ultra-invalid' });
    expect(readStoredPerfMode(corrupt)).toBe(DEFAULT_PERF_MODE);

    const throwing = createThrowingStorage();
    expect(readStoredPerfMode(throwing)).toBe(DEFAULT_PERF_MODE);
    expect(() => writeStoredPerfMode('lite', throwing)).not.toThrow();
  });

  it('validates betaFlags schema and recovers safely from corrupt JSON or incognito errors', () => {
    expect(BETA_FEATURE_LIST.length).toBeGreaterThanOrEqual(1);
    const defaults = getDefaultBetaFlags();

    const storage = createMemoryStorage();
    expect(readStoredBetaFlags(storage)).toEqual(defaults);

    writeStoredBetaFlags({ fresnelEdgeRefraction: true }, storage);
    expect(readStoredBetaFlags(storage)).toEqual({ fresnelEdgeRefraction: true });

    const badJson = createMemoryStorage({ 'cibo-beta-flags': '{not-json' });
    expect(readStoredBetaFlags(badJson)).toEqual(defaults);

    const arrayJson = createMemoryStorage({ 'cibo-beta-flags': '["bad"]' });
    expect(readStoredBetaFlags(arrayJson)).toEqual(defaults);

    const wrongType = createMemoryStorage({
      'cibo-beta-flags': JSON.stringify({ fresnelEdgeRefraction: 'yes' }),
    });
    expect(readStoredBetaFlags(wrongType)).toEqual(defaults);

    const throwing = createThrowingStorage();
    expect(readStoredBetaFlags(throwing)).toEqual(defaults);
    expect(() => writeStoredBetaFlags({ fresnelEdgeRefraction: true }, throwing)).not.toThrow();
  });

  it('resolves effective performance tier with OS reduced-motion and reduced-transparency fallback', () => {
    expect(resolveEffectivePerfTier('lite', false, false)).toBe('lite');
    expect(resolveEffectivePerfTier('balanced', true, true)).toBe('balanced');
    expect(resolveEffectivePerfTier('high', true, true)).toBe('high');
    expect(resolveEffectivePerfTier('ultra', true, true)).toBe('ultra');
    expect(resolveEffectivePerfTier('auto', false, false, 'low')).toBe('lite');
    expect(resolveEffectivePerfTier('auto', false, false, 'medium')).toBe('balanced');
    expect(resolveEffectivePerfTier('auto', false, false, 'high')).toBe('high');
    expect(resolveEffectivePerfTier('auto', true, false, 'high')).toBe('lite');
    expect(resolveEffectivePerfTier('auto', false, true, 'high')).toBe('lite');
  });

  it('blocks SVG backdrop-filter refraction on Safari/WKWebView and allows Chromium when supported', () => {
    const safariUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
    const wkWebViewUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
    const chromeUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
    const firefoxUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:128.0) Gecko/20100101 Firefox/128.0';

    expect(detectSvgBackdropFilterSupport({ userAgent: safariUa, cssSupports: () => true })).toBe(false);
    expect(detectSvgBackdropFilterSupport({ userAgent: wkWebViewUa, cssSupports: () => true })).toBe(false);
    expect(detectSvgBackdropFilterSupport({ userAgent: firefoxUa, cssSupports: () => true })).toBe(false);
    expect(detectSvgBackdropFilterSupport({ userAgent: chromeUa, cssSupports: () => false })).toBe(false);
    expect(detectSvgBackdropFilterSupport({ userAgent: chromeUa, cssSupports: () => true })).toBe(true);
  });

  it('assesses device performance tier in O(1) based on cores, memory, and OS accessibility flags', () => {
    expect(assessDevicePerformance({ hardwareConcurrency: 2, deviceMemory: 4 })).toBe('low');
    expect(assessDevicePerformance({ hardwareConcurrency: 12, prefersReducedMotion: true })).toBe('low');
    expect(assessDevicePerformance({ hardwareConcurrency: 6, deviceMemory: 8 })).toBe('medium');
    expect(assessDevicePerformance({ hardwareConcurrency: 10, deviceMemory: 16 })).toBe('high');
    expect(assessDevicePerformance({ hardwareConcurrency: 8 })).toBe('high');
  });
});
