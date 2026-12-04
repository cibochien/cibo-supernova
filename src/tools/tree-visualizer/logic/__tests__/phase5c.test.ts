import { describe, expect, it } from 'vitest';
import {
  buildExportFilename,
  computeExportViewBox,
  computePngDimensions,
} from '../svgExport';

describe('Phase 5C: SVG / PNG 匯出純邏輯測試', () => {
  it('computeExportViewBox 正確計算留白與 viewBox 字串', () => {
    const result = computeExportViewBox({ x: 10.4, y: -20.2, width: 300.3, height: 180.6 }, 24);
    expect(result).toEqual({
      x: -14,
      y: -45,
      width: 349,
      height: 229,
      viewBox: '-14 -45 349 229',
    });
  });

  it('computeExportViewBox 對空樹（寬或高為 0）或 NaN 回傳 null', () => {
    expect(computeExportViewBox({ x: 0, y: 0, width: 0, height: 100 })).toBeNull();
    expect(computeExportViewBox({ x: 0, y: 0, width: 100, height: 0 })).toBeNull();
    expect(computeExportViewBox({ x: Number.NaN, y: 0, width: 100, height: 100 })).toBeNull();
  });

  it('computePngDimensions 一般尺寸使用 2x 高解析且不觸發防呆', () => {
    const res = computePngDimensions(800, 500);
    expect(res).not.toBeNull();
    expect(res?.width).toBe(1600);
    expect(res?.height).toBe(1000);
    expect(res?.scale).toBe(2);
    expect(res?.clamped).toBe(false);
  });

  it('computePngDimensions 對極端斜樹（超高或超寬）自動縮放並標記 clamped', () => {
    const skewed = computePngDimensions(600, 9000);
    expect(skewed).not.toBeNull();
    expect(skewed?.clamped).toBe(true);
    expect(skewed!.height).toBeLessThanOrEqual(4096);
    expect(skewed!.width).toBeGreaterThanOrEqual(1);
    expect(skewed!.width * skewed!.height).toBeLessThanOrEqual(16_777_216);

    const hugeSquare = computePngDimensions(3000, 3000);
    expect(hugeSquare).not.toBeNull();
    expect(hugeSquare?.clamped).toBe(true);
    expect(hugeSquare!.width).toBeLessThanOrEqual(4096);
    expect(hugeSquare!.width * hugeSquare!.height).toBeLessThanOrEqual(16_777_216);
  });

  it('computePngDimensions 對非正數尺寸回傳 null', () => {
    expect(computePngDimensions(0, 100)).toBeNull();
    expect(computePngDimensions(100, -5)).toBeNull();
  });

  it('buildExportFilename 依視圖與格式產生標準檔名', () => {
    const fixedDate = new Date(2026, 11, 5, 9, 8, 7);
    expect(buildExportFilename('tree', 'svg', fixedDate)).toBe(
      'ai-kitchen-tree-20261205-090807.svg',
    );
    expect(buildExportFilename('singly-flattened', 'png', fixedDate)).toBe(
      'ai-kitchen-singly-flattened-20261205-090807.png',
    );
  });
});
