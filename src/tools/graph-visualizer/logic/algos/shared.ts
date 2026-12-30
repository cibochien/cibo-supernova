import type {
  GraphAlgorithmId,
  GraphModel,
  GraphStep,
  GraphStructureItem,
  GraphStructureKind,
} from '../types';

export interface HeapEntry {
  readonly nodeId: string;
  readonly priority: number;
}

/**
 * 索引式二元最小堆積（Indexed Binary Min-Heap，支援 O(log V) 原地 decreaseKey）。
 * 將堆積空間複雜度由 O(E) 嚴格收斂至 O(V)，且快照直接呈現真實二元堆積陣列（O(V)）。
 */
export class IndexedMinHeap {
  private readonly items: HeapEntry[] = [];
  private readonly pos = new Map<string, number>();

  get size(): number {
    return this.items.length;
  }

  upsert(entry: HeapEntry): void {
    const existingIdx = this.pos.get(entry.nodeId);
    if (existingIdx !== undefined) {
      const current = this.items[existingIdx];
      if (current && entry.priority < current.priority) {
        this.items[existingIdx] = entry;
        this.siftUp(existingIdx);
      }
      return;
    }
    const idx = this.items.length;
    this.items.push(entry);
    this.pos.set(entry.nodeId, idx);
    this.siftUp(idx);
  }

  pop(): HeapEntry | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    if (top) {
      this.pos.delete(top.nodeId);
    }
    const last = this.items.pop();
    if (this.items.length > 0 && last) {
      this.items[0] = last;
      this.pos.set(last.nodeId, 0);
      this.siftDown(0);
    }
    return top;
  }

  snapshot(labelMap: ReadonlyMap<string, string>): GraphStructureItem[] {
    return this.items.map((item) => ({
      nodeId: item.nodeId,
      label: labelMap.get(item.nodeId) ?? item.nodeId,
      priority: item.priority,
    }));
  }

  private swap(i: number, j: number): void {
    const a = this.items[i];
    const b = this.items[j];
    if (!a || !b) return;
    this.items[i] = b;
    this.items[j] = a;
    this.pos.set(b.nodeId, i);
    this.pos.set(a.nodeId, j);
  }

  private isHigherPriority(a: HeapEntry, b: HeapEntry): boolean {
    if (a.priority !== b.priority) {
      return a.priority < b.priority;
    }
    return a.nodeId < b.nodeId;
  }

  private siftUp(index: number): void {
    let idx = index;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      const parentItem = this.items[parent];
      const currentItem = this.items[idx];
      if (!parentItem || !currentItem || !this.isHigherPriority(currentItem, parentItem)) break;
      this.swap(parent, idx);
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

      if (leftItem && this.isHigherPriority(leftItem, smallestItem)) {
        smallest = left;
        smallestItem = leftItem;
      }
      if (rightItem && this.isHigherPriority(rightItem, smallestItem)) {
        smallest = right;
      }
      if (smallest === idx) break;
      this.swap(idx, smallest);
      idx = smallest;
    }
  }
}

/**
 * 並查集（Disjoint Set / Union-Find，路徑壓縮 + 按秩合併）。
 * 單次操作攤還時間複雜度：O(α(V))；空間複雜度：O(V)。
 */
export class DisjointSet {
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

export function createBaseMaps(graph: GraphModel, startNodeId: string): {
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

export interface StepPushParams {
  readonly currentNodeId: string | null;
  readonly visitedNodeIds: readonly string[];
  readonly activeEdgeId: string | null;
  readonly treeEdgeIds: readonly string[];
  readonly rejectedEdgeIds?: readonly string[];
  readonly distances: Readonly<Record<string, number>>;
  readonly predecessors: Readonly<Record<string, string | null>>;
  readonly structureItems: readonly GraphStructureItem[];
  readonly mstTotalWeight?: number;
  readonly round?: number;
  readonly componentGroups?: Readonly<Record<string, number>>;
  readonly nodeBadges?: Readonly<Record<string, string>>;
  readonly dagMeta?: GraphStep['dagMeta'];
  readonly aoeMetrics?: GraphStep['aoeMetrics'];
  readonly connectivityMeta?: GraphStep['connectivityMeta'];
  readonly messageKey: GraphStep['messageKey'];
  readonly messageParams?: Readonly<Record<string, string | number>>;
}

export function createStepRecorder(
  algorithm: GraphAlgorithmId,
  structureKind: GraphStructureKind,
) {
  const steps: GraphStep[] = [];
  return {
    steps,
    push(params: StepPushParams): void {
      steps.push({
        stepIndex: steps.length,
        algorithm,
        structureKind,
        currentNodeId: params.currentNodeId,
        visitedNodeIds: [...params.visitedNodeIds],
        activeEdgeId: params.activeEdgeId,
        treeEdgeIds: [...params.treeEdgeIds],
        rejectedEdgeIds: params.rejectedEdgeIds ? [...params.rejectedEdgeIds] : undefined,
        distances: { ...params.distances },
        predecessors: { ...params.predecessors },
        structureItems: [...params.structureItems],
        mstTotalWeight: params.mstTotalWeight,
        round: params.round,
        componentGroups: params.componentGroups ? { ...params.componentGroups } : undefined,
        nodeBadges: params.nodeBadges ? { ...params.nodeBadges } : undefined,
        dagMeta: params.dagMeta,
        aoeMetrics: params.aoeMetrics,
        connectivityMeta: params.connectivityMeta,
        messageKey: params.messageKey,
        messageParams: params.messageParams,
      });
    },
  };
}
