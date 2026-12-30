import { buildAdjacencyList } from '../presets';
import type { GraphModel, GraphStep, GraphStructureItem } from '../types';
import { createBaseMaps, createStepRecorder } from './shared';

/**
 * 廣度優先搜尋（BFS，使用 Queue）。
 * 演算法時間複雜度：O(V + E)；單步快照僅用於教學視覺化。
 */
export function runBfs(graph: GraphModel, startNodeId: string): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('bfs', 'queue');

  const visitedOrder: string[] = [];
  const discovered = new Set<string>([startNodeId]);
  const treeEdgeIds: string[] = [];
  const queue: string[] = [startNodeId];
  let head = 0;

  const toQueueItems = (): GraphStructureItem[] =>
    queue.slice(head).map((nodeId) => ({
      nodeId,
      label: labelMap.get(nodeId) ?? nodeId,
    }));

  recorder.push({
    currentNodeId: startNodeId,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: toQueueItems(),
    messageKey: 'stepInit',
    messageParams: { node: labelMap.get(startNodeId) ?? startNodeId },
  });

  while (head < queue.length) {
    const current = queue[head++];
    if (current === undefined) break;
    visitedOrder.push(current);

    recorder.push({
      currentNodeId: current,
      visitedNodeIds: visitedOrder,
      activeEdgeId: null,
      treeEdgeIds,
      distances,
      predecessors,
      structureItems: toQueueItems(),
      messageKey: 'stepPop',
      messageParams: { node: labelMap.get(current) ?? current },
    });

    const neighbors = adj.get(current) ?? [];
    for (const neighbor of neighbors) {
      if (discovered.has(neighbor.to)) {
        continue;
      }
      discovered.add(neighbor.to);
      distances[neighbor.to] = (distances[current] ?? 0) + 1;
      predecessors[neighbor.to] = current;
      treeEdgeIds.push(neighbor.edgeId);
      queue.push(neighbor.to);

      recorder.push({
        currentNodeId: current,
        visitedNodeIds: visitedOrder,
        activeEdgeId: neighbor.edgeId,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: toQueueItems(),
        messageKey: 'stepDiscover',
        messageParams: {
          from: labelMap.get(current) ?? current,
          to: labelMap.get(neighbor.to) ?? neighbor.to,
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
    structureItems: [],
    messageKey: 'stepDone',
    messageParams: { count: visitedOrder.length },
  });

  return recorder.steps;
}

/**
 * 深度優先搜尋（DFS，使用顯式 Stack 避免深圖遞迴爆棧）。
 * 演算法時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function runDfs(graph: GraphModel, startNodeId: string): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('dfs', 'stack');

  const visited = new Set<string>();
  const visitedOrder: string[] = [];
  const treeEdgeIds: string[] = [];
  const stack: Array<{ nodeId: string; viaEdgeId: string | null; parentId: string | null }> = [
    { nodeId: startNodeId, viaEdgeId: null, parentId: null },
  ];

  const toStackItems = (): GraphStructureItem[] =>
    stack.map((item) => ({
      nodeId: item.nodeId,
      label: labelMap.get(item.nodeId) ?? item.nodeId,
    }));

  recorder.push({
    currentNodeId: startNodeId,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: toStackItems(),
    messageKey: 'stepInit',
    messageParams: { node: labelMap.get(startNodeId) ?? startNodeId },
  });

  while (stack.length > 0) {
    const entry = stack.pop();
    if (!entry) break;

    if (visited.has(entry.nodeId)) {
      recorder.push({
        currentNodeId: entry.nodeId,
        visitedNodeIds: visitedOrder,
        activeEdgeId: entry.viaEdgeId,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: toStackItems(),
        messageKey: 'stepSkipVisited',
        messageParams: { node: labelMap.get(entry.nodeId) ?? entry.nodeId },
      });
      continue;
    }

    visited.add(entry.nodeId);
    visitedOrder.push(entry.nodeId);
    if (entry.viaEdgeId && entry.parentId) {
      treeEdgeIds.push(entry.viaEdgeId);
      predecessors[entry.nodeId] = entry.parentId;
      distances[entry.nodeId] = (distances[entry.parentId] ?? 0) + 1;
    }

    recorder.push({
      currentNodeId: entry.nodeId,
      visitedNodeIds: visitedOrder,
      activeEdgeId: entry.viaEdgeId,
      treeEdgeIds,
      distances,
      predecessors,
      structureItems: toStackItems(),
      messageKey: 'stepPop',
      messageParams: { node: labelMap.get(entry.nodeId) ?? entry.nodeId },
    });

    const neighbors = adj.get(entry.nodeId) ?? [];
    // 反序推入堆疊，讓先出現的鄰居優先被彈出
    for (let i = neighbors.length - 1; i >= 0; i -= 1) {
      const neighbor = neighbors[i];
      if (!neighbor || visited.has(neighbor.to)) continue;
      stack.push({
        nodeId: neighbor.to,
        viaEdgeId: neighbor.edgeId,
        parentId: entry.nodeId,
      });

      recorder.push({
        currentNodeId: entry.nodeId,
        visitedNodeIds: visitedOrder,
        activeEdgeId: neighbor.edgeId,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: toStackItems(),
        messageKey: 'stepDiscover',
        messageParams: {
          from: labelMap.get(entry.nodeId) ?? entry.nodeId,
          to: labelMap.get(neighbor.to) ?? neighbor.to,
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
    structureItems: [],
    messageKey: 'stepDone',
    messageParams: { count: visitedOrder.length },
  });

  return recorder.steps;
}
