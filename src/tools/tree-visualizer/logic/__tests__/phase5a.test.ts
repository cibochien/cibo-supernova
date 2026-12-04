import { describe, expect, it } from 'vitest';
import { buildBinaryTreeFromLevelOrder } from '../builder';
import { buildNodeInspectorMap } from '../inspector';
import {
  adjustAnimationSpeedMs,
  computeMotionDurationMs,
  formatSpeedMultiplier,
  MAX_SPEED_MS,
  MIN_SPEED_MS,
  resolveInspectedNodeId,
  resolvePlaybackShortcut,
} from '../shortcuts';

describe('Phase 5A: 鍵盤快捷鍵與節點定義卡鎖定邏輯', () => {
  it('能正確映射 Space、左右方向鍵與 Escape 快捷鍵', () => {
    expect(resolvePlaybackShortcut({ key: ' ', code: 'Space', targetTagName: 'BODY' })).toBe(
      'toggle-play',
    );
    expect(resolvePlaybackShortcut({ key: 'ArrowLeft', targetTagName: 'DIV' })).toBe('step-prev');
    expect(resolvePlaybackShortcut({ key: 'ArrowRight', targetTagName: 'BUTTON' })).toBe(
      'step-next',
    );
    expect(resolvePlaybackShortcut({ key: 'ArrowUp', targetTagName: 'BODY' })).toBe('speed-up');
    expect(resolvePlaybackShortcut({ key: 'ArrowDown', targetTagName: 'BODY' })).toBe('speed-down');
    expect(resolvePlaybackShortcut({ key: 'Escape', targetTagName: 'BODY' })).toBe('clear-pin');
    expect(resolvePlaybackShortcut({ key: 'Enter', targetTagName: 'BODY' })).toBeNull();
  });

  it('在表單輸入元素或 contentEditable 中不攔截快捷鍵', () => {
    expect(resolvePlaybackShortcut({ key: ' ', code: 'Space', targetTagName: 'INPUT' })).toBeNull();
    expect(resolvePlaybackShortcut({ key: 'ArrowLeft', targetTagName: 'textarea' })).toBeNull();
    expect(resolvePlaybackShortcut({ key: 'ArrowRight', targetTagName: 'SELECT' })).toBeNull();
    expect(
      resolvePlaybackShortcut({
        key: ' ',
        code: 'Space',
        targetTagName: 'DIV',
        targetIsContentEditable: true,
      }),
    ).toBeNull();
  });

  it('按下 Ctrl / Meta / Alt 組合鍵時不觸發快捷鍵', () => {
    expect(resolvePlaybackShortcut({ key: ' ', ctrlKey: true })).toBeNull();
    expect(resolvePlaybackShortcut({ key: 'ArrowLeft', metaKey: true })).toBeNull();
    expect(resolvePlaybackShortcut({ key: 'ArrowRight', altKey: true })).toBeNull();
  });

  it('鎖定節點優先於懸停節點，且在空樹或節點被刪除後能安全回退', () => {
    const emptyMap = buildNodeInspectorMap(null);
    expect(resolveInspectedNodeId('n-0', 'n-1', emptyMap)).toBeNull();
    expect(resolveInspectedNodeId('n-0', 'n-1', undefined)).toBeNull();

    const built = buildBinaryTreeFromLevelOrder(['10', '5', '15']);
    const map = buildNodeInspectorMap(built.root);
    const ids = Array.from(map.keys());
    const rootId = ids[0] ?? null;
    const leftId = ids[1] ?? null;

    expect(rootId).not.toBeNull();
    expect(leftId).not.toBeNull();

    // 鎖定優先於懸停
    expect(resolveInspectedNodeId(rootId, leftId, map)).toBe(rootId);
    // 沒有鎖定時回退到懸停
    expect(resolveInspectedNodeId(null, leftId, map)).toBe(leftId);
    // 舊的已刪除鎖定 ID 會回退到有效的懸停節點，否則回傳 null
    expect(resolveInspectedNodeId('deleted-node', leftId, map)).toBe(leftId);
    expect(resolveInspectedNodeId('deleted-node', null, map)).toBeNull();
  });

  it('能動態加減動畫速度並限制在安全區間內', () => {
    expect(adjustAnimationSpeedMs(550, 'faster')).toBe(450);
    expect(adjustAnimationSpeedMs(550, 'slower')).toBe(650);
    expect(adjustAnimationSpeedMs(MIN_SPEED_MS, 'faster')).toBe(MIN_SPEED_MS);
    expect(adjustAnimationSpeedMs(MAX_SPEED_MS, 'slower')).toBe(MAX_SPEED_MS);
    expect(formatSpeedMultiplier(550)).toBe('1x');
    expect(formatSpeedMultiplier(275)).toBe('2x');
    expect(computeMotionDurationMs(1600)).toBe(1200);
    expect(computeMotionDurationMs(80)).toBe(60);
  });
});
