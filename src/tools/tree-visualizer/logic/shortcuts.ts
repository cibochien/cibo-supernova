export type PlaybackShortcutAction =
  | 'toggle-play'
  | 'step-prev'
  | 'step-next'
  | 'speed-up'
  | 'speed-down'
  | 'clear-pin';

export interface ShortcutEventLike {
  readonly key: string;
  readonly code?: string;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly targetTagName?: string | null;
  readonly targetIsContentEditable?: boolean;
}

const EDITABLE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * 將鍵盤事件映射為樹狀圖模擬器的播放／檢視快捷指令。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function resolvePlaybackShortcut(
  event: ShortcutEventLike,
): PlaybackShortcutAction | null {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return null;
  }

  if (event.targetIsContentEditable) {
    return null;
  }

  const normalizedTag = event.targetTagName?.toUpperCase() ?? '';
  if (EDITABLE_TAG_NAMES.has(normalizedTag)) {
    return null;
  }

  if (event.key === ' ' || event.code === 'Space') {
    return 'toggle-play';
  }
  if (event.key === 'ArrowLeft') {
    return 'step-prev';
  }
  if (event.key === 'ArrowRight') {
    return 'step-next';
  }
  if (event.key === 'ArrowUp') {
    return 'speed-up';
  }
  if (event.key === 'ArrowDown') {
    return 'speed-down';
  }
  if (event.key === 'Escape') {
    return 'clear-pin';
  }

  return null;
}

/**
 * 決定畫布目前要顯示定義卡與路徑高亮的目標節點。
 * 鎖定節點（pinned）優先於懸停節點（hovered）；若樹結構更新導致節點已不存在，則安全回退。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function resolveInspectedNodeId(
  pinnedNodeId: string | null,
  hoveredNodeId: string | null,
  inspectorMap?: ReadonlyMap<string, unknown>,
): string | null {
  if (!inspectorMap || inspectorMap.size === 0) {
    return null;
  }

  if (pinnedNodeId && inspectorMap.has(pinnedNodeId)) {
    return pinnedNodeId;
  }

  if (hoveredNodeId && inspectorMap.has(hoveredNodeId)) {
    return hoveredNodeId;
  }

  return null;
}

export const MIN_SPEED_MS = 80;
export const MAX_SPEED_MS = 1600;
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
