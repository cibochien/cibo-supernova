import { describe, expect, it } from 'vitest';
import { detectBannerTone, matchRuleDefinition } from '../RuleViolationBanner';

describe('RuleViolationBanner helpers', () => {
  it('classifies successful operations as success tone', () => {
    expect(detectBannerTone('已更新樹狀圖。')).toBe('success');
    expect(detectBannerTone('已安全清空畫布。')).toBe('success');
    expect(detectBannerTone('Tree updated.')).toBe('success');
    expect(detectBannerTone('已建立 BST 節點 42')).toBe('success');
  });

  it('classifies rule violations and errors as error tone', () => {
    expect(detectBannerTone('修改數值後違反 BST 排序規則')).toBe('error');
    expect(detectBannerTone('剪貼簿目前為空，請先複製節點。')).toBe('error');
    expect(detectBannerTone('Cannot create a cycle in a tree.')).toBe('error');
    expect(detectBannerTone('Dijkstra 不支援負權重邊')).toBe('error');
  });

  it('matches rule definitions for both success and error messages', () => {
    expect(matchRuleDefinition('已建立 BST 節點 42')?.id).toBe('bst');
    expect(matchRuleDefinition('違反 Max-Heap 規則')?.id).toBe('max-heap');
    expect(matchRuleDefinition('單向鏈結串列無法使用 BST 搜尋')?.id).toBe('singly-linked-list-bst');
    expect(matchRuleDefinition('已安全清空畫布。')).toBeNull();
  });
});
