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
