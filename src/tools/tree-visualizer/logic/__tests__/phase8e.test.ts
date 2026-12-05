import { describe, expect, it } from 'vitest';
import { TREE_GLOSSARY, TREE_GLOSSARY_EN } from '../inspector';
import { resolvePlaybackShortcut } from '../shortcuts';

describe('Phase 8E: 樹狀圖雙語詞彙與快捷鍵對齊測試', () => {
  it('TREE_GLOSSARY 與 TREE_GLOSSARY_EN 具備完全相同的 key 順序且內容非空', () => {
    expect(TREE_GLOSSARY_EN.map((t) => t.key)).toEqual(TREE_GLOSSARY.map((t) => t.key));
    for (const term of TREE_GLOSSARY_EN) {
      expect(term.title.trim().length).toBeGreaterThan(0);
      expect(term.summary.trim().length).toBeGreaterThan(0);
    }
  });

  it('resolvePlaybackShortcut 支援 r / R 重置播放，並忽略表單輸入框與修飾鍵', () => {
    expect(resolvePlaybackShortcut({ key: 'r' })).toBe('reset');
    expect(resolvePlaybackShortcut({ key: 'R' })).toBe('reset');
    expect(resolvePlaybackShortcut({ key: 'r', ctrlKey: true })).toBeNull();
    expect(resolvePlaybackShortcut({ key: 'r', targetTagName: 'INPUT' })).toBeNull();
  });
});
