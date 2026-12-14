export const MIN_SPEED_MS = 80;
export const MAX_SPEED_MS = 1600;
export const DEFAULT_SPEED_MS = 550;
const SPEED_STEP_MS = 100;

/**
 * 動態調整動畫步進間隔（ms）。
 * faster（加快）減少間隔、slower（放慢）增加間隔，並限制於安全區間內。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function adjustAnimationSpeedMs(
  currentMs: number,
  direction: 'faster' | 'slower',
): number {
  const delta = direction === 'faster' ? -SPEED_STEP_MS : SPEED_STEP_MS;
  return Math.min(MAX_SPEED_MS, Math.max(MIN_SPEED_MS, currentMs + delta));
}

/**
 * 將間隔毫秒換算為以 550ms 為基準（1.0x）的可讀倍速文字。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function formatSpeedMultiplier(speedMs: number): string {
  const clamped = Math.min(MAX_SPEED_MS, Math.max(MIN_SPEED_MS, speedMs));
  const multiplier = 550 / clamped;
  return `${multiplier.toFixed(multiplier >= 2 ? 1 : 2).replace(/\.?0+$/, '')}x`;
}

/**
 * 依據步進間隔計算 CSS 過渡動畫本身的動作時長（ms），
 * 確保調慢速度時不只是等待變長，節點移動／縮放／變色動作本身也會同步變慢。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function computeMotionDurationMs(speedMs: number): number {
  const clamped = Math.min(MAX_SPEED_MS, Math.max(MIN_SPEED_MS, speedMs));
  return Math.round(clamped * 0.75);
}
