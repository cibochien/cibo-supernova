import { describe, expect, it } from 'vitest';
import { predictGhostChildPosition } from '../ghostPreview';
import type { PositionedNode } from '../types';

function makeNode(id: string, x: number, y: number, depth = 0): PositionedNode {
  return {
    id,
    value: id,
    x,
    y,
    depth,
    isRoot: depth === 0,
  };
}

describe('predictGhostChildPosition', () => {
  it('無鄰近節點時落在父節點左下方／右下方理想偏移', () => {
    const root = makeNode('root', 200, 72, 0);
    const left = predictGhostChildPosition([root], root, 'left');
    const right = predictGhostChildPosition([root], root, 'right');

    expect(left).toEqual({ x: 144, y: 164, side: 'left' });
    expect(right).toEqual({ x: 256, y: 164, side: 'right' });
  });

  it('同層理想落點附近已有其他節點時自動避開重疊', () => {
    const parent = makeNode('p', 200, 72, 0);
    const blocker = makeNode('b', 150, 164, 1);
    const left = predictGhostChildPosition([parent, blocker], parent, 'left');

    expect(Math.abs(left.x - blocker.x)).toBeGreaterThanOrEqual(48);
    expect(left.y).toBe(164);
  });

  it('同層極度擁擠時自動微幅下移避免直接蓋住既有節點', () => {
    const parent = makeNode('p', 200, 72, 0);
    const crowd = [
      parent,
      makeNode('c1', 174, 164, 1),
      makeNode('c2', 144, 164, 1),
      makeNode('c3', 114, 164, 1),
      makeNode('c4', 84, 164, 1),
    ];
    const left = predictGhostChildPosition(crowd, parent, 'left');

    expect(left.y).toBeGreaterThan(164);
  });
});
