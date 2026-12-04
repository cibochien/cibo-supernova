import { describe, expect, it } from 'vitest';
import {
  computeLinkedListDeleteAnimation,
  computeLinkedListInsertAnimation,
} from '../linkedList';

describe('tree-visualizer Phase 4D: linked list insert & delete animation', () => {
  it('應支援於頭部、中間、尾端與空串列插入節點', () => {
    const insEmpty = computeLinkedListInsertAnimation([], '10', 0);
    expect(insEmpty.changed).toBe(true);
    expect(insEmpty.finalValues).toEqual(['10']);

    const insHead = computeLinkedListInsertAnimation(['10', '20'], '5', 0);
    expect(insHead.finalValues).toEqual(['5', '10', '20']);

    const insMid = computeLinkedListInsertAnimation(['10', '20', '30'], '15', 1);
    expect(insMid.finalValues).toEqual(['10', '15', '20', '30']);
    expect(insMid.frames.length).toBe(2);

    const insTail = computeLinkedListInsertAnimation(['10', '20'], '30');
    expect(insTail.finalValues).toEqual(['10', '20', '30']);
  });

  it('應支援刪除頭部、中間與找不到目標的安全防呆', () => {
    const delHead = computeLinkedListDeleteAnimation(['10', '20', '30'], '10');
    expect(delHead.changed).toBe(true);
    expect(delHead.finalValues).toEqual(['20', '30']);

    const delMid = computeLinkedListDeleteAnimation(['10', '20', '30'], '20');
    expect(delMid.changed).toBe(true);
    expect(delMid.finalValues).toEqual(['10', '30']);

    const delMissing = computeLinkedListDeleteAnimation(['10', '20'], '99');
    expect(delMissing.changed).toBe(false);
    expect(delMissing.finalValues).toEqual(['10', '20']);
  });
});
