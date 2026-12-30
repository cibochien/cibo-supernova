import type { AdjacencyEntry, GraphModel, GraphPresetId } from './types';

export interface GraphPresetDefinition {
  readonly id: GraphPresetId;
  readonly defaultStartNodeId: string;
  readonly graph: GraphModel;
}

export const GRAPH_PRESETS: Readonly<Record<GraphPresetId, GraphPresetDefinition>> = {
  'undirected-connected': {
    id: 'undirected-connected',
    defaultStartNodeId: 'A',
    graph: {
      directed: false,
      weighted: true,
      nodes: [
        { id: 'A', label: 'A', x: 140, y: 200 },
        { id: 'B', label: 'B', x: 300, y: 95 },
        { id: 'C', label: 'C', x: 300, y: 305 },
        { id: 'D', label: 'D', x: 480, y: 95 },
        { id: 'E', label: 'E', x: 480, y: 305 },
        { id: 'F', label: 'F', x: 640, y: 200 },
      ],
      edges: [
        { id: 'e-ab', from: 'A', to: 'B', weight: 4 },
        { id: 'e-ac', from: 'A', to: 'C', weight: 2 },
        { id: 'e-bc', from: 'B', to: 'C', weight: 1 },
        { id: 'e-bd', from: 'B', to: 'D', weight: 5 },
        { id: 'e-ce', from: 'C', to: 'E', weight: 8 },
        { id: 'e-cd', from: 'C', to: 'D', weight: 3 },
        { id: 'e-de', from: 'D', to: 'E', weight: 2 },
        { id: 'e-df', from: 'D', to: 'F', weight: 6 },
        { id: 'e-ef', from: 'E', to: 'F', weight: 3 },
      ],
    },
  },
  'directed-weighted': {
    id: 'directed-weighted',
    defaultStartNodeId: 'S',
    graph: {
      directed: true,
      weighted: true,
      nodes: [
        { id: 'S', label: 'S', x: 130, y: 200 },
        { id: 'A', label: 'A', x: 300, y: 100 },
        { id: 'B', label: 'B', x: 300, y: 300 },
        { id: 'C', label: 'C', x: 490, y: 100 },
        { id: 'D', label: 'D', x: 490, y: 300 },
        { id: 'T', label: 'T', x: 660, y: 200 },
      ],
      edges: [
        { id: 'e-sa', from: 'S', to: 'A', weight: 4 },
        { id: 'e-sb', from: 'S', to: 'B', weight: 2 },
        { id: 'e-ba', from: 'B', to: 'A', weight: 1 },
        { id: 'e-ac', from: 'A', to: 'C', weight: 3 },
        { id: 'e-bd', from: 'B', to: 'D', weight: 5 },
        { id: 'e-cd', from: 'C', to: 'D', weight: 1 },
        { id: 'e-ct', from: 'C', to: 'T', weight: 6 },
        { id: 'e-dt', from: 'D', to: 'T', weight: 2 },
      ],
    },
  },
  disconnected: {
    id: 'disconnected',
    defaultStartNodeId: 'A',
    graph: {
      directed: false,
      weighted: true,
      nodes: [
        { id: 'A', label: 'A', x: 150, y: 140 },
        { id: 'B', label: 'B', x: 310, y: 100 },
        { id: 'C', label: 'C', x: 250, y: 280 },
        { id: 'X', label: 'X', x: 520, y: 140 },
        { id: 'Y', label: 'Y', x: 640, y: 260 },
      ],
      edges: [
        { id: 'e-ab', from: 'A', to: 'B', weight: 3 },
        { id: 'e-ac', from: 'A', to: 'C', weight: 2 },
        { id: 'e-bc', from: 'B', to: 'C', weight: 4 },
        { id: 'e-xy', from: 'X', to: 'Y', weight: 5 },
      ],
    },
  },
  'negative-weight': {
    id: 'negative-weight',
    defaultStartNodeId: 'A',
    graph: {
      directed: true,
      weighted: true,
      nodes: [
        { id: 'A', label: 'A', x: 160, y: 200 },
        { id: 'B', label: 'B', x: 360, y: 105 },
        { id: 'C', label: 'C', x: 360, y: 295 },
        { id: 'D', label: 'D', x: 580, y: 200 },
      ],
      edges: [
        { id: 'e-ab', from: 'A', to: 'B', weight: 4 },
        { id: 'e-ac', from: 'A', to: 'C', weight: 5 },
        { id: 'e-cb', from: 'C', to: 'B', weight: -3 },
        { id: 'e-bd', from: 'B', to: 'D', weight: 2 },
      ],
    },
  },
  'horowitz-mst': {
    id: 'horowitz-mst',
    defaultStartNodeId: '0',
    graph: {
      directed: false,
      weighted: true,
      nodes: [
        { id: '0', label: '0', x: 140, y: 120 },
        { id: '1', label: '1', x: 340, y: 80 },
        { id: '2', label: '2', x: 540, y: 140 },
        { id: '3', label: '3', x: 540, y: 290 },
        { id: '4', label: '4', x: 340, y: 330 },
        { id: '5', label: '5', x: 140, y: 260 },
        { id: '6', label: '6', x: 340, y: 205 },
      ],
      edges: [
        { id: 'h-0-1', from: '0', to: '1', weight: 28 },
        { id: 'h-0-5', from: '0', to: '5', weight: 10 },
        { id: 'h-1-2', from: '1', to: '2', weight: 16 },
        { id: 'h-1-6', from: '1', to: '6', weight: 14 },
        { id: 'h-2-3', from: '2', to: '3', weight: 12 },
        { id: 'h-3-4', from: '3', to: '4', weight: 22 },
        { id: 'h-3-6', from: '3', to: '6', weight: 18 },
        { id: 'h-4-5', from: '4', to: '5', weight: 25 },
        { id: 'h-4-6', from: '4', to: '6', weight: 24 },
      ],
    },
  },
  'horowitz-dijkstra': {
    id: 'horowitz-dijkstra',
    defaultStartNodeId: '0',
    graph: {
      directed: true,
      weighted: true,
      nodes: [
        { id: '0', label: '0', x: 120, y: 200 },
        { id: '1', label: '1', x: 280, y: 95 },
        { id: '2', label: '2', x: 280, y: 305 },
        { id: '3', label: '3', x: 460, y: 95 },
        { id: '4', label: '4', x: 460, y: 305 },
        { id: '5', label: '5', x: 640, y: 200 },
      ],
      edges: [
        { id: 'hd-0-1', from: '0', to: '1', weight: 50 },
        { id: 'hd-0-2', from: '0', to: '2', weight: 10 },
        { id: 'hd-0-4', from: '0', to: '4', weight: 45 },
        { id: 'hd-1-2', from: '1', to: '2', weight: 15 },
        { id: 'hd-1-4', from: '1', to: '4', weight: 10 },
        { id: 'hd-2-0', from: '2', to: '0', weight: 20 },
        { id: 'hd-2-3', from: '2', to: '3', weight: 15 },
        { id: 'hd-3-1', from: '3', to: '1', weight: 20 },
        { id: 'hd-3-4', from: '3', to: '4', weight: 35 },
        { id: 'hd-4-3', from: '4', to: '3', weight: 30 },
        { id: 'hd-5-3', from: '5', to: '3', weight: 3 },
      ],
    },
  },
  'horowitz-aov': {
    id: 'horowitz-aov',
    defaultStartNodeId: '0',
    graph: {
      directed: true,
      weighted: false,
      nodes: [
        { id: '0', label: '0', x: 130, y: 200 },
        { id: '1', label: '1', x: 300, y: 95 },
        { id: '2', label: '2', x: 300, y: 200 },
        { id: '3', label: '3', x: 300, y: 305 },
        { id: '4', label: '4', x: 510, y: 140 },
        { id: '5', label: '5', x: 510, y: 265 },
      ],
      edges: [
        { id: 'haov-0-1', from: '0', to: '1', weight: 1 },
        { id: 'haov-0-2', from: '0', to: '2', weight: 1 },
        { id: 'haov-0-3', from: '0', to: '3', weight: 1 },
        { id: 'haov-1-4', from: '1', to: '4', weight: 1 },
        { id: 'haov-2-4', from: '2', to: '4', weight: 1 },
        { id: 'haov-2-5', from: '2', to: '5', weight: 1 },
        { id: 'haov-3-5', from: '3', to: '5', weight: 1 },
      ],
    },
  },
  'horowitz-aoe': {
    id: 'horowitz-aoe',
    defaultStartNodeId: 'v0',
    graph: {
      directed: true,
      weighted: true,
      nodes: [
        { id: 'v0', label: 'v0', x: 90, y: 200 },
        { id: 'v1', label: 'v1', x: 220, y: 95 },
        { id: 'v2', label: 'v2', x: 220, y: 200 },
        { id: 'v3', label: 'v3', x: 220, y: 305 },
        { id: 'v4', label: 'v4', x: 370, y: 145 },
        { id: 'v5', label: 'v5', x: 370, y: 295 },
        { id: 'v6', label: 'v6', x: 520, y: 110 },
        { id: 'v7', label: 'v7', x: 520, y: 255 },
        { id: 'v8', label: 'v8', x: 670, y: 190 },
      ],
      edges: [
        { id: 'a1', from: 'v0', to: 'v1', weight: 6 },
        { id: 'a2', from: 'v0', to: 'v2', weight: 4 },
        { id: 'a3', from: 'v0', to: 'v3', weight: 5 },
        { id: 'a4', from: 'v1', to: 'v4', weight: 1 },
        { id: 'a5', from: 'v2', to: 'v4', weight: 1 },
        { id: 'a6', from: 'v3', to: 'v5', weight: 2 },
        { id: 'a7', from: 'v4', to: 'v6', weight: 9 },
        { id: 'a8', from: 'v4', to: 'v7', weight: 7 },
        { id: 'a9', from: 'v5', to: 'v7', weight: 4 },
        { id: 'a10', from: 'v6', to: 'v8', weight: 2 },
        { id: 'a11', from: 'v7', to: 'v8', weight: 4 },
      ],
    },
  },
};

/**
 * 建構鄰接表。
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function buildAdjacencyList(graph: GraphModel): Map<string, AdjacencyEntry[]> {
  const adj = new Map<string, AdjacencyEntry[]>();
  for (const node of graph.nodes) {
    adj.set(node.id, []);
  }

  for (const edge of graph.edges) {
    const fromList = adj.get(edge.from);
    const toList = adj.get(edge.to);
    if (!fromList || !toList) {
      continue;
    }
    const effectiveWeight = graph.weighted ? edge.weight : 1;
    fromList.push({ edgeId: edge.id, to: edge.to, weight: effectiveWeight });
    if (!graph.directed && edge.from !== edge.to) {
      toList.push({ edgeId: edge.id, to: edge.from, weight: effectiveWeight });
    }
  }

  return adj;
}
