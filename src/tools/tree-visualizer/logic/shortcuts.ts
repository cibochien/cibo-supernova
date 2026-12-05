export type PlaybackShortcutAction =
  | 'toggle-play'
  | 'step-prev'
  | 'step-next'
  | 'speed-up'
  | 'speed-down'
  | 'reset'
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
  if (event.key === 'r' || event.key === 'R') {
    return 'reset';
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

export {
  adjustAnimationSpeedMs,
  computeMotionDurationMs,
  formatSpeedMultiplier,
  MAX_SPEED_MS,
  MIN_SPEED_MS,
} from '../../../shell/playbackSpeed';
