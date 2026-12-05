import { describe, expect, it } from 'vitest';
import {
  adjustAnimationSpeedMs,
  computeMotionDurationMs,
  formatSpeedMultiplier,
  MAX_SPEED_MS,
  MIN_SPEED_MS,
} from '../playbackSpeed';

describe('playbackSpeed 共用速度換算與邊界防呆', () => {
  it('adjustAnimationSpeedMs 正確加減速度並夾限於安全區間', () => {
    expect(adjustAnimationSpeedMs(550, 'faster')).toBe(450);
    expect(adjustAnimationSpeedMs(550, 'slower')).toBe(650);
    expect(adjustAnimationSpeedMs(MIN_SPEED_MS, 'faster')).toBe(MIN_SPEED_MS);
    expect(adjustAnimationSpeedMs(MAX_SPEED_MS, 'slower')).toBe(MAX_SPEED_MS);
  });

  it('formatSpeedMultiplier 將 550ms 顯示為 1x 並處理極端輸入', () => {
    expect(formatSpeedMultiplier(550)).toBe('1x');
    expect(formatSpeedMultiplier(275)).toBe('2x');
    expect(formatSpeedMultiplier(1100)).toBe('0.5x');
    expect(formatSpeedMultiplier(10)).toBe(formatSpeedMultiplier(MIN_SPEED_MS));
  });

  it('computeMotionDurationMs 依步進間隔線性連動 CSS 過渡時長', () => {
    expect(computeMotionDurationMs(400)).toBe(300);
    expect(computeMotionDurationMs(10)).toBe(Math.round(MIN_SPEED_MS * 0.75));
    expect(computeMotionDurationMs(9999)).toBe(Math.round(MAX_SPEED_MS * 0.75));
  });
});
