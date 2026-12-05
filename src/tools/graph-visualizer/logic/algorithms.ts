import { err, ok } from '../../../shell/result';
import type { Result } from '../../../shell/result';
import { buildAdjacencyList } from './presets';
import type {
  GraphAlgoError,
  GraphAlgorithmId,
  GraphModel,
  GraphStep,
  GraphStructureItem,
  GraphStructureKind,
} from './types';

interface HeapEntry {
  readonly nodeId: string;
  readonly priority: number;
}

/**
 * 輕量二元 Min-Heap，供 Dijkstra 優先佇列使用。
 * push / pop 時間複雜度：O(log N)；空間複雜度：O(N)。
 */
class MinHeap {
  private readonly items: HeapEntry[] = [];

  get size(): number {
    return this.items.length;
  }

  push(entry: HeapEntry): void {
    this.items.push(entry);
    this.siftUp(this.items.length - 1);
  }

  pop(): HeapEntry | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0 && last) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  snapshot(labelMap: ReadonlyMap<string, string>): GraphStructureItem[] {
    return [...this.items]
      .sort((a, b) => a.priority - b.priority || a.nodeId.localeCompare(b.nodeId))
      .map((item) => ({
        nodeId: item.nodeId,
        label: labelMap.get(item.nodeId) ?? item.nodeId,
        priority: item.priority,
      }));
  }

  private siftUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      const parentItem = this.items[parent];
      const currentItem = this.items[idx];
      if (!parentItem || !currentItem || parentItem.priority <= currentItem.priority) break;
      this.items[parent] = currentItem;
      this.items[idx] = parentItem;
      idx = parent;
    }
  }

  private siftDown(index: number): void {
    let idx = index;
    const len = this.items.length;
    while (true) {
      const left = idx * 2 + 1;
      const right = left + 1;
      let smallest = idx;
      const leftItem = left < len ? this.items[left] : undefined;
      const rightItem = right < len ? this.items[right] : undefined;
      let smallestItem = this.items[smallest];
      if (!smallestItem) break;

      if (leftItem && leftItem.priority < smallestItem.priority) {
        smallest = left;
        smallestItem = leftItem;
      }
      if (rightItem && rightItem.priority < smallestItem.priority) {
        smallest = right;
        smallestItem = rightItem;
      }
      if (smallest === idx) break;
      const currentItem = this.items[idx];
      if (!currentItem) break;
      this.items[idx] = smallestItem;
      this.items[smallest] = currentItem;
      idx = smallest;
    }
  }
}

function createBaseMaps(graph: GraphModel, startNodeId: string): {
  labelMap: Map<string, string>;
  distances: Record<string, number>;
  predecessors: Record<string, string | null>;
} {
  const labelMap = new Map<string, string>();
  const distances: Record<string, number> = {};
  const predecessors: Record<string, string | null> = {};

  for (const node of graph.nodes) {
    labelMap.set(node.id, node.label);
    distances[node.id] = node.id === startNodeId ? 0 : Number.POSITIVE_INFINITY;
    predecessors[node.id] = null;
  }

  return { labelMap, distances, predecessors };
}

function createStepRecorder(
  algorithm: GraphAlgorithmId,
  structureKind: GraphStructureKind,
) {
  const steps: GraphStep[] = [];
  return {
    steps,
    push(params: {
      currentNodeId: string | null;
      visitedNodeIds: readonly string[];
      activeEdgeId: string | null;
      treeEdgeIds: readonly string[];
      distances: Readonly<Record<string, number>>;
      predecessors: Readonly<Record<string, string | null>>;
      structureItems: readonly GraphStructureItem[];
      mstTotalWeight?: number;
      messageKey: GraphStep['messageKey'];
      messageParams?: Readonly<Record<string, string | number>>;
    }): void {
      steps.push({
        stepIndex: steps.length,
        algorithm,
        structureKind,
        currentNodeId: params.currentNodeId,
        visitedNodeIds: [...params.visitedNodeIds],
        activeEdgeId: params.activeEdgeId,
        treeEdgeIds: [...params.treeEdgeIds],
        distances: { ...params.distances },
        predecessors: { ...params.predecessors },
        structureItems: [...params.structureItems],
        mstTotalWeight: params.mstTotalWeight,
        messageKey: params.messageKey,
        messageParams: params.messageParams,
      });
    },
  };
}

/**
 * 廣度優先搜尋（BFS，使用 Queue）。
 * 演算法時間複雜度：O(V + E)；單步快照僅用於教學視覺化。
 */
function runBfs(graph: GraphModel, startNodeId: string): GraphStep[] {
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
function runDfs(graph: GraphModel, startNodeId: string): GraphStep[] {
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

/**
 * Dijkstra 最短路徑演算法（使用二元 Min-Heap）。
 * 演算法時間複雜度：O((V + E) log V)；空間複雜度：O(V + E)。
 */
function runDijkstra(graph: GraphModel, startNodeId: string): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('dijkstra', 'min-heap');

  const settled = new Set<string>();
  const visitedOrder: string[] = [];
  const bestEdgeToNode = new Map<string, string>();
  const heap = new MinHeap();
  heap.push({ nodeId: startNodeId, priority: 0 });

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
        heap.push({ nodeId: neighbor.to, priority: candidate });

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

/**
 * 並查集（Disjoint Set / Union-Find，路徑壓縮 + 按秩合併）。
 * 單次操作攤還時間複雜度：O(α(V))；空間複雜度：O(V)。
 */
class DisjointSet {
  private readonly parent = new Map<string, string>();
  private readonly rank = new Map<string, number>();

  constructor(nodeIds: readonly string[]) {
    for (const id of nodeIds) {
      this.parent.set(id, id);
      this.rank.set(id, 0);
    }
  }

  find(id: string): string {
    let root = id;
    while (true) {
      const p = this.parent.get(root);
      if (!p || p === root) break;
      root = p;
    }
    let curr = id;
    while (curr !== root) {
      const next = this.parent.get(curr);
      this.parent.set(curr, root);
      if (!next) break;
      curr = next;
    }
    return root;
  }

  union(a: string, b: string): boolean {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;
    const rankA = this.rank.get(rootA) ?? 0;
    const rankB = this.rank.get(rootB) ?? 0;
    if (rankA < rankB) {
      this.parent.set(rootA, rootB);
    } else if (rankA > rankB) {
      this.parent.set(rootB, rootA);
    } else {
      this.parent.set(rootB, rootA);
      this.rank.set(rootA, rankA + 1);
    }
    return true;
  }

  snapshot(nodeIds: readonly string[], labelMap: ReadonlyMap<string, string>): GraphStructureItem[] {
    return nodeIds.map((id) => {
      const root = this.find(id);
      return {
        nodeId: id,
        label: `${labelMap.get(id) ?? id}∈${labelMap.get(root) ?? root}`,
      };
    });
  }
}

/**
 * Prim 最小生成樹演算法（使用二元 Min-Heap）。
 * 演算法時間複雜度：O((V + E) log V)；空間複雜度：O(V + E)。
 */
function runPrim(graph: GraphModel, startNodeId: string): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, startNodeId);
  const recorder = createStepRecorder('prim', 'min-heap');

  const inMst = new Set<string>();
  const visitedOrder: string[] = [];
  const treeEdgeIds: string[] = [];
  const bestEdgeToNode = new Map<string, string>();
  const heap = new MinHeap();
  let totalWeight = 0;

  heap.push({ nodeId: startNodeId, priority: 0 });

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
        heap.push({ nodeId: neighbor.to, priority: neighbor.weight });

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
function runKruskal(graph: GraphModel, startNodeId: string): GraphStep[] {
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

  for (const edge of sortedEdges) {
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

/**
 * 統一入口：驗證圖邊界並產生對應演算法的教學步驟序列。
 */
export function generateGraphSteps(
  graph: GraphModel,
  algorithm: GraphAlgorithmId,
  startNodeId: string,
): Result<GraphStep[], GraphAlgoError> {
  if (graph.nodes.length === 0) {
    return err({ code: 'EMPTY_GRAPH' });
  }

  const hasStart = graph.nodes.some((node) => node.id === startNodeId);
  if (!hasStart) {
    return err({ code: 'START_NODE_NOT_FOUND', detail: startNodeId });
  }

  if ((algorithm === 'prim' || algorithm === 'kruskal') && graph.directed) {
    return err({ code: 'DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST' });
  }

  if (algorithm === 'dijkstra' && graph.weighted) {
    const negativeEdge = graph.edges.find((edge) => edge.weight < 0);
    if (negativeEdge) {
      return err({
        code: 'NEGATIVE_WEIGHT_NOT_SUPPORTED',
        detail: `${negativeEdge.from}->${negativeEdge.to} (${negativeEdge.weight})`,
      });
    }
  }

  switch (algorithm) {
    case 'bfs':
      return ok(runBfs(graph, startNodeId));
    case 'dfs':
      return ok(runDfs(graph, startNodeId));
    case 'dijkstra':
      return ok(runDijkstra(graph, startNodeId));
    case 'prim':
      return ok(runPrim(graph, startNodeId));
    case 'kruskal':
      return ok(runKruskal(graph, startNodeId));
  }
}
