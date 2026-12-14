import { describe, expect, it } from 'vitest';
import { formatGraphEdge, formatGraphSets, parseGraphEdgeNotation } from './edgeNotation';

describe('graph edgeNotation', () => {
  it('formats undirected and directed edges with textbook notation', () => {
    expect(formatGraphEdge('v', 'a', false)).toBe('(v, a)');
    expect(formatGraphEdge('v', 'a', true)).toBe('<v, a>');
    expect(formatGraphEdge('v', 'a', true, 5)).toBe('<v, a>:5');
  });

  it('formats V and E sets cleanly', () => {
    const res = formatGraphSets(
      [
        { id: 'v', label: 'v' },
        { id: 'a', label: 'a' },
      ],
      [{ from: 'v', to: 'a', weight: 1 }],
      true,
    );
    expect(res.vertexSetText).toBe('V = { v, a }');
    expect(res.edgeSetText).toBe('E = { <v, a> }');
  });

  it('parses undirected and directed notation with optional weights', () => {
    const undirected = parseGraphEdgeNotation('(v, a), (a, b, 3)');
    expect(undirected.ok).toBe(true);
    if (undirected.ok) {
      expect(undirected.value.directed).toBe(false);
      expect(undirected.value.nodes.map((n) => n.id)).toEqual(['v', 'a', 'b']);
      expect(undirected.value.edges[1]?.weight).toBe(3);
    }

    const directed = parseGraphEdgeNotation('<v, a>, <a, c>');
    expect(directed.ok).toBe(true);
    if (directed.ok) {
      expect(directed.value.directed).toBe(true);
      expect(directed.value.edges).toHaveLength(2);
    }
  });

  it('rejects mixed directed and undirected brackets', () => {
    const mixed = parseGraphEdgeNotation('(v, a), <a, b>');
    expect(mixed.ok).toBe(false);
  });
});
