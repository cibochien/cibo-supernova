import { describe, expect, it } from 'vitest';
import {
  addFreeTreeChild,
  autoLayoutFreeTree,
  connectFreeTreeParent,
  deleteFreeTreeSubtree,
  getFreeTreeRootPath,
  INITIAL_FREE_TREE_NODES,
  nextFreeTreeId,
} from './freeTree';

describe('freeTree logic', () => {
  it('adds arbitrary number of children to a general tree node', () => {
    const updated = addFreeTreeChild(INITIAL_FREE_TREE_NODES, 'ft-1', 'Z');
    expect(updated.length).toBe(INITIAL_FREE_TREE_NODES.length + 1);
    const added = updated[updated.length - 1];
    expect(added?.parentId).toBe('ft-1');
    expect(added?.label).toBe('Z');
  });

  it('deletes a node and its entire subtree iteratively', () => {
    const updated = deleteFreeTreeSubtree(INITIAL_FREE_TREE_NODES, 'ft-2');
    const ids = new Set(updated.map((n) => n.id));
    expect(ids.has('ft-2')).toBe(false);
    expect(ids.has('ft-5')).toBe(false);
    expect(ids.has('ft-6')).toBe(false);
    expect(ids.has('ft-1')).toBe(true);
    expect(ids.has('ft-3')).toBe(true);
  });

  it('computes root-to-node path set', () => {
    const path = getFreeTreeRootPath(INITIAL_FREE_TREE_NODES, 'ft-6');
    expect(Array.from(path)).toEqual(['ft-6', 'ft-2', 'ft-1']);
  });

  it('auto-layouts general tree nodes cleanly by depth', () => {
    const laidOut = autoLayoutFreeTree(INITIAL_FREE_TREE_NODES);
    const root = laidOut.find((n) => n.id === 'ft-1');
    const child = laidOut.find((n) => n.id === 'ft-2');
    const grandChild = laidOut.find((n) => n.id === 'ft-5');
    expect(root?.y).toBe(80);
    expect(child?.y).toBe(190);
    expect(grandChild?.y).toBe(300);
  });

  it('generates deterministic, collision-free node ids', () => {
    expect(nextFreeTreeId(INITIAL_FREE_TREE_NODES)).toBe('ft-8');
    const added = addFreeTreeChild(INITIAL_FREE_TREE_NODES, 'ft-1', 'Z');
    expect(addFreeTreeChild(INITIAL_FREE_TREE_NODES, 'ft-1', 'Z')).toEqual(added);
    const ids = new Set(added.map((n) => n.id));
    expect(ids.size).toBe(added.length);
  });

  it('connectFreeTreeParent re-parents a node when no cycle forms', () => {
    const res = connectFreeTreeParent(INITIAL_FREE_TREE_NODES, 'ft-3', 'ft-7');
    expect(res.changed).toBe(true);
    expect(res.nodes.find((n) => n.id === 'ft-7')?.parentId).toBe('ft-3');
  });

  it('connectFreeTreeParent rejects self-link, cycles and unknown ids', () => {
    expect(connectFreeTreeParent(INITIAL_FREE_TREE_NODES, 'ft-1', 'ft-1').changed).toBe(false);
    // ft-1 是 ft-6 的祖先：把 ft-1 掛到 ft-6 底下會成環
    expect(connectFreeTreeParent(INITIAL_FREE_TREE_NODES, 'ft-6', 'ft-1').changed).toBe(false);
    expect(connectFreeTreeParent(INITIAL_FREE_TREE_NODES, 'nope', 'ft-1').changed).toBe(false);
    expect(connectFreeTreeParent(INITIAL_FREE_TREE_NODES, 'ft-1', 'nope').changed).toBe(false);
  });
});
