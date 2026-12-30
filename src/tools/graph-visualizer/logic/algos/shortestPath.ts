import { buildAdjacencyList } from '../presets';
import type { GraphModel, GraphStep } from '../types';
import { createBaseMaps, createStepRecorder, IndexedMinHeap } from './shared';

/**
 * Dijkstra 最短路徑演算法（使用二元 Min-Heap）。
 * 演算法時間複雜度：O((V + E) log V)；空間複雜度：O(V + E)。
 */
export function runDijkstra(graph: GraphModel, startNodeId: string): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('dijkstra', 'min-heap');

  const settled = new Set<string>();
  const visitedOrder: string[] = [];
  const bestEdgeToNode = new Map<string, string>();
  const heap = new IndexedMinHeap();
  heap.upsert({ nodeId: startNodeId, priority: 0 });

  const getTreeEdgeIds = (): string[] => Array.from(bestEdgeToNode.values());

  recorder.push({
    currentNodeId: startNodeId,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds: getTreeEdgeIds(),
    distances,
    predecessors,
    structureItems: heap.snapshot(labelMap),
    messageKey: 'stepInit',
    messageParams: { node: labelMap.get(startNodeId) ?? startNodeId },
  });

  while (heap.size > 0) {
    const entry = heap.pop();
    if (!entry) break;

    if (settled.has(entry.nodeId)) {
      recorder.push({
        currentNodeId: entry.nodeId,
        visitedNodeIds: visitedOrder,
        activeEdgeId: null,
        treeEdgeIds: getTreeEdgeIds(),
        distances,
        predecessors,
        structureItems: heap.snapshot(labelMap),
        messageKey: 'stepSkipVisited',
        messageParams: { node: labelMap.get(entry.nodeId) ?? entry.nodeId },
      });
      continue;
    }

    settled.add(entry.nodeId);
    visitedOrder.push(entry.nodeId);

    recorder.push({
      currentNodeId: entry.nodeId,
      visitedNodeIds: visitedOrder,
      activeEdgeId: bestEdgeToNode.get(entry.nodeId) ?? null,
      treeEdgeIds: getTreeEdgeIds(),
      distances,
      predecessors,
      structureItems: heap.snapshot(labelMap),
      messageKey: 'stepPop',
      messageParams: {
        node: labelMap.get(entry.nodeId) ?? entry.nodeId,
        dist: entry.priority,
      },
    });

    const neighbors = adj.get(entry.nodeId) ?? [];
    const currentDist = distances[entry.nodeId] ?? Number.POSITIVE_INFINITY;
    for (const neighbor of neighbors) {
      if (settled.has(neighbor.to)) continue;
      const candidate = currentDist + neighbor.weight;
      const existingDist = distances[neighbor.to] ?? Number.POSITIVE_INFINITY;
      if (candidate < existingDist) {
        distances[neighbor.to] = candidate;
        predecessors[neighbor.to] = entry.nodeId;
        bestEdgeToNode.set(neighbor.to, neighbor.edgeId);
        heap.upsert({ nodeId: neighbor.to, priority: candidate });

        recorder.push({
          currentNodeId: entry.nodeId,
          visitedNodeIds: visitedOrder,
          activeEdgeId: neighbor.edgeId,
          treeEdgeIds: getTreeEdgeIds(),
          distances,
          predecessors,
          structureItems: heap.snapshot(labelMap),
          messageKey: 'stepRelax',
          messageParams: {
            from: labelMap.get(entry.nodeId) ?? entry.nodeId,
            to: labelMap.get(neighbor.to) ?? neighbor.to,
            dist: candidate,
          },
        });
      } else {
        recorder.push({
          currentNodeId: entry.nodeId,
          visitedNodeIds: visitedOrder,
          activeEdgeId: neighbor.edgeId,
          treeEdgeIds: getTreeEdgeIds(),
          distances,
          predecessors,
          structureItems: heap.snapshot(labelMap),
          messageKey: 'stepNoRelax',
          messageParams: {
            from: labelMap.get(entry.nodeId) ?? entry.nodeId,
            to: labelMap.get(neighbor.to) ?? neighbor.to,
          },
        });
      }
    }
  }

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds: getTreeEdgeIds(),
    distances,
    predecessors,
    structureItems: [],
    messageKey: 'stepDone',
    messageParams: { count: visitedOrder.length },
  });

  return recorder.steps;
}
