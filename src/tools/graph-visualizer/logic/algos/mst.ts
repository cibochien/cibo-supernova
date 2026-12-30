import { buildAdjacencyList } from '../presets';
import type { GraphModel, GraphStep } from '../types';
import { createBaseMaps, createStepRecorder, DisjointSet, IndexedMinHeap } from './shared';

/**
 * Prim 最小生成樹演算法（使用二元 Min-Heap）。
 * 演算法時間複雜度：O((V + E) log V)；空間複雜度：O(V + E)。
 */
export function runPrim(graph: GraphModel, startNodeId: string): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('prim', 'min-heap');

  const inMst = new Set<string>();
  const visitedOrder: string[] = [];
  const treeEdgeIds: string[] = [];
  const bestEdgeToNode = new Map<string, string>();
  const heap = new IndexedMinHeap();
  let totalWeight = 0;

  heap.upsert({ nodeId: startNodeId, priority: 0 });

  recorder.push({
    currentNodeId: startNodeId,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: heap.snapshot(labelMap),
    mstTotalWeight: totalWeight,
    messageKey: 'stepInit',
    messageParams: { node: labelMap.get(startNodeId) ?? startNodeId },
  });

  while (heap.size > 0) {
    const entry = heap.pop();
    if (!entry) break;

    if (inMst.has(entry.nodeId)) {
      recorder.push({
        currentNodeId: entry.nodeId,
        visitedNodeIds: visitedOrder,
        activeEdgeId: null,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: heap.snapshot(labelMap),
        mstTotalWeight: totalWeight,
        messageKey: 'stepSkipVisited',
        messageParams: { node: labelMap.get(entry.nodeId) ?? entry.nodeId },
      });
      continue;
    }

    inMst.add(entry.nodeId);
    visitedOrder.push(entry.nodeId);
    const viaEdge = bestEdgeToNode.get(entry.nodeId) ?? null;
    if (viaEdge) {
      treeEdgeIds.push(viaEdge);
      totalWeight += entry.priority;
    }

    recorder.push({
      currentNodeId: entry.nodeId,
      visitedNodeIds: visitedOrder,
      activeEdgeId: viaEdge,
      treeEdgeIds,
      distances,
      predecessors,
      structureItems: heap.snapshot(labelMap),
      mstTotalWeight: totalWeight,
      messageKey: viaEdge ? 'stepMstPickEdge' : 'stepPop',
      messageParams: {
        node: labelMap.get(entry.nodeId) ?? entry.nodeId,
        weight: entry.priority,
      },
    });

    const neighbors = adj.get(entry.nodeId) ?? [];
    for (const neighbor of neighbors) {
      if (inMst.has(neighbor.to)) continue;
      const existingKey = distances[neighbor.to] ?? Number.POSITIVE_INFINITY;
      if (neighbor.weight < existingKey) {
        distances[neighbor.to] = neighbor.weight;
        predecessors[neighbor.to] = entry.nodeId;
        bestEdgeToNode.set(neighbor.to, neighbor.edgeId);
        heap.upsert({ nodeId: neighbor.to, priority: neighbor.weight });

        recorder.push({
          currentNodeId: entry.nodeId,
          visitedNodeIds: visitedOrder,
          activeEdgeId: neighbor.edgeId,
          treeEdgeIds,
          distances,
          predecessors,
          structureItems: heap.snapshot(labelMap),
          mstTotalWeight: totalWeight,
          messageKey: 'stepRelax',
          messageParams: {
            from: labelMap.get(entry.nodeId) ?? entry.nodeId,
            to: labelMap.get(neighbor.to) ?? neighbor.to,
            weight: neighbor.weight,
          },
        });
      }
    }
  }

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: [],
    mstTotalWeight: totalWeight,
    messageKey: 'stepDone',
    messageParams: { count: treeEdgeIds.length, weight: totalWeight },
  });

  return recorder.steps;
}

/**
 * Kruskal 最小生成樹演算法（邊權排序 + 並查集 Union-Find）。
 * 演算法時間複雜度：O(E log E)；空間複雜度：O(V + E)。
 */
export function runKruskal(graph: GraphModel, startNodeId: string): GraphStep[] {
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('kruskal', 'union-find');
  const nodeIds = graph.nodes.map((n) => n.id);
  const dsu = new DisjointSet(nodeIds);

  const visitedSet = new Set<string>();
  const visitedOrder: string[] = [];
  const treeEdgeIds: string[] = [];
  let totalWeight = 0;

  const sortedEdges = [...graph.edges]
    .filter((edge) => edge.from !== edge.to)
    .map((edge) => ({
      ...edge,
      effectiveWeight: graph.weighted ? edge.weight : 1,
    }))
    .sort((a, b) => a.effectiveWeight - b.effectiveWeight || a.id.localeCompare(b.id));

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: dsu.snapshot(nodeIds, labelMap),
    mstTotalWeight: totalWeight,
    messageKey: 'stepInit',
    messageParams: { edges: sortedEdges.length },
  });

  const targetEdgeCount = Math.max(0, graph.nodes.length - 1);
  for (const edge of sortedEdges) {
    if (targetEdgeCount > 0 && treeEdgeIds.length >= targetEdgeCount) {
      break;
    }
    if (dsu.union(edge.from, edge.to)) {
      treeEdgeIds.push(edge.id);
      totalWeight += edge.effectiveWeight;
      if (!visitedSet.has(edge.from)) {
        visitedSet.add(edge.from);
        visitedOrder.push(edge.from);
      }
      if (!visitedSet.has(edge.to)) {
        visitedSet.add(edge.to);
        visitedOrder.push(edge.to);
      }
      predecessors[edge.to] = edge.from;
      distances[edge.to] = edge.effectiveWeight;

      recorder.push({
        currentNodeId: edge.to,
        visitedNodeIds: visitedOrder,
        activeEdgeId: edge.id,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: dsu.snapshot(nodeIds, labelMap),
        mstTotalWeight: totalWeight,
        messageKey: 'stepMstPickEdge',
        messageParams: {
          edge: `${labelMap.get(edge.from) ?? edge.from}-${labelMap.get(edge.to) ?? edge.to}`,
          weight: edge.effectiveWeight,
        },
      });
    } else {
      recorder.push({
        currentNodeId: null,
        visitedNodeIds: visitedOrder,
        activeEdgeId: edge.id,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: dsu.snapshot(nodeIds, labelMap),
        mstTotalWeight: totalWeight,
        messageKey: 'stepMstSkipCycle',
        messageParams: {
          edge: `${labelMap.get(edge.from) ?? edge.from}-${labelMap.get(edge.to) ?? edge.to}`,
        },
      });
    }
  }

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: dsu.snapshot(nodeIds, labelMap),
    mstTotalWeight: totalWeight,
    messageKey: 'stepDone',
    messageParams: { count: treeEdgeIds.length, weight: totalWeight },
  });

  return recorder.steps;
}
