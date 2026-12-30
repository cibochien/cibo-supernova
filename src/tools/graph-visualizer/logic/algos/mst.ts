import { buildAdjacencyList } from '../presets';
import type { GraphEdge, GraphModel, GraphStep, GraphStructureItem } from '../types';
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
  const rejectedEdgeIds: string[] = [];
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
        rejectedEdgeIds,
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
      rejectedEdgeIds.push(edge.id);
      recorder.push({
        currentNodeId: null,
        visitedNodeIds: visitedOrder,
        activeEdgeId: edge.id,
        treeEdgeIds,
        rejectedEdgeIds,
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
    rejectedEdgeIds,
    distances,
    predecessors,
    structureItems: dsu.snapshot(nodeIds, labelMap),
    mstTotalWeight: totalWeight,
    messageKey: 'stepDone',
    messageParams: { count: treeEdgeIds.length, weight: totalWeight },
  });

  return recorder.steps;
}

function buildSollinForestItems(
  graph: GraphModel,
  compId: Readonly<Record<string, number>>,
): GraphStructureItem[] {
  const groups = new Map<number, string[]>();
  for (const node of graph.nodes) {
    const cid = compId[node.id] ?? 0;
    const list = groups.get(cid);
    if (list) list.push(node.label);
    else groups.set(cid, [node.label]);
  }
  return Array.from(groups.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([cid, labels]) => ({
      nodeId: `T${cid}`,
      label: `T${cid}: {${labels.join(', ')}}`,
      priority: labels.length,
    }));
}

interface WeightedEdge extends GraphEdge {
  readonly effectiveWeight: number;
}

function pickCheapestRoundEdges(
  edges: readonly WeightedEdge[],
  compId: Readonly<Record<string, number>>,
): WeightedEdge[] {
  const bestByComp = new Map<number, WeightedEdge>();
  for (const edge of edges) {
    const ci = compId[edge.from];
    const cj = compId[edge.to];
    if (ci === undefined || cj === undefined || ci === cj) continue;
    for (const cid of [ci, cj]) {
      const prev = bestByComp.get(cid);
      if (
        !prev ||
        edge.effectiveWeight < prev.effectiveWeight ||
        (edge.effectiveWeight === prev.effectiveWeight && edge.id < prev.id)
      ) {
        bestByComp.set(cid, edge);
      }
    }
  }
  const unique = new Map<string, WeightedEdge>();
  for (const edge of bestByComp.values()) unique.set(edge.id, edge);
  return Array.from(unique.values()).sort(
    (a, b) => a.effectiveWeight - b.effectiveWeight || a.id.localeCompare(b.id),
  );
}

/**
 * Sollin（Borůvka）最小生成樹演算法：初始 |V| 棵樹，逐回合同步合併 T_i, T_j → T_min(i,j)。
 * 演算法時間複雜度：O(E log V)；空間複雜度：O(V + E)。
 */
export function runSollin(graph: GraphModel): GraphStep[] {
  const { labelMap, distances, predecessors } = createBaseMaps(graph, '');
  const recorder = createStepRecorder('sollin', 'component-groups');
  const compId: Record<string, number> = {};
  graph.nodes.forEach((node, idx) => {
    compId[node.id] = idx;
  });

  const weightedEdges: WeightedEdge[] = graph.edges
    .filter((edge) => edge.from !== edge.to)
    .map((edge) => ({ ...edge, effectiveWeight: graph.weighted ? edge.weight : 1 }));

  const visitedSet = new Set<string>();
  const visitedOrder: string[] = [];
  const treeEdgeIds: string[] = [];
  const rejectedEdgeIds: string[] = [];
  let totalWeight = 0;
  let round = 0;

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: buildSollinForestItems(graph, compId),
    mstTotalWeight: totalWeight,
    round,
    componentGroups: compId,
    messageKey: 'stepInit',
    messageParams: { trees: graph.nodes.length },
  });

  const targetEdges = Math.max(0, graph.nodes.length - 1);
  while (treeEdgeIds.length < targetEdges) {
    const roundEdges = pickCheapestRoundEdges(weightedEdges, compId);
    if (roundEdges.length === 0) break;
    round += 1;

    for (const edge of roundEdges) {
      const ci = compId[edge.from];
      const cj = compId[edge.to];
      if (ci === undefined || cj === undefined) continue;
      if (ci === cj) {
        rejectedEdgeIds.push(edge.id);
        continue;
      }

      const keep = Math.min(ci, cj);
      const drop = Math.max(ci, cj);
      for (const node of graph.nodes) {
        if (compId[node.id] === drop) compId[node.id] = keep;
      }

      treeEdgeIds.push(edge.id);
      totalWeight += edge.effectiveWeight;
      for (const id of [edge.from, edge.to]) {
        if (!visitedSet.has(id)) {
          visitedSet.add(id);
          visitedOrder.push(id);
        }
      }
      predecessors[edge.to] = edge.from;
      distances[edge.to] = edge.effectiveWeight;

      recorder.push({
        currentNodeId: edge.to,
        visitedNodeIds: visitedOrder,
        activeEdgeId: edge.id,
        treeEdgeIds,
        rejectedEdgeIds,
        distances,
        predecessors,
        structureItems: buildSollinForestItems(graph, compId),
        mstTotalWeight: totalWeight,
        round,
        componentGroups: compId,
        messageKey: 'stepSollinRound',
        messageParams: {
          round,
          merge: `T${ci}+T${cj}->T${keep}`,
          edge: `${labelMap.get(edge.from) ?? edge.from}-${labelMap.get(edge.to) ?? edge.to}`,
          weight: edge.effectiveWeight,
        },
      });
    }
  }

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    rejectedEdgeIds,
    distances,
    predecessors,
    structureItems: buildSollinForestItems(graph, compId),
    mstTotalWeight: totalWeight,
    round,
    componentGroups: compId,
    messageKey: 'stepDone',
    messageParams: { rounds: round, count: treeEdgeIds.length, weight: totalWeight },
  });

  return recorder.steps;
}
