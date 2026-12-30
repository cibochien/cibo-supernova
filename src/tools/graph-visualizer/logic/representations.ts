import type { GraphEdge, GraphNode } from './types';

export interface WeightedAdjacencyMatrix {
  readonly nodes: readonly Pick<GraphNode, 'id' | 'label'>[];
  /**
   * matrix[r][c]:
   * - r === c 且無自環時為 0（課本標準）
   * - 無邊時為 null（UI 顯示 ∞）
   * - 有邊時為有效權重（weighted=false 時為 1）
   */
  readonly matrix: readonly (readonly (number | null)[])[];
  /** 每列有效邊權重總合（不含 ∞） */
  readonly rowSums: readonly number[];
  /** 每行有效邊權重總合（不含 ∞） */
  readonly colSums: readonly number[];
  /** 每列非 ∞ 且非對角 0 的邊數（即 out-degree / 無向 degree） */
  readonly rowEdgeCounts: readonly number[];
  /** 每行非 ∞ 且非對角 0 的邊數（即 in-degree / 無向 degree） */
  readonly colEdgeCounts: readonly number[];
}

export interface WeightedAdjacencyListItem {
  readonly edgeId: string;
  readonly toId: string;
  readonly toLabel: string;
  readonly weight: number;
}

export interface WeightedAdjacencyListRow {
  readonly nodeId: string;
  readonly nodeLabel: string;
  readonly items: readonly WeightedAdjacencyListItem[];
}

export type CompressedArraySection = 'vertex' | 'delimiter' | 'edge';

export interface CompressedArrayCell {
  readonly index: number;
  readonly section: CompressedArraySection;
  /** 頂點區與分割標記存索引數字；邊內容區存相鄰頂點 label */
  readonly value: string | number;
  /** 輔助標籤：頂點區顯示頂點名稱；邊內容區顯示所屬頂點與權重 */
  readonly ownerLabel?: string;
  readonly weight?: number;
}

export interface CompressedArrayRepresentation {
  readonly directed: boolean;
  readonly vertexCount: number;
  readonly edgeSlotCount: number;
  readonly totalLength: number;
  readonly formulaLabel: string;
  readonly cells: readonly CompressedArrayCell[];
}

/**
 * 建構加權相鄰矩陣（對角為 0、無邊為 null→∞、並計算列行總合）。
 * 時間複雜度：O(V^2 + E)；空間複雜度：O(V^2)。
 */
export function buildWeightedAdjacencyMatrix(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  edges: readonly Pick<GraphEdge, 'from' | 'to' | 'weight'>[],
  directed: boolean,
  weighted: boolean,
): WeightedAdjacencyMatrix {
  const n = nodes.length;
  const indexById = new Map<string, number>();
  nodes.forEach((node, idx) => indexById.set(node.id, idx));

  const matrix: (number | null)[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? 0 : null)),
  );
  const rowSums = Array.from({ length: n }, () => 0);
  const colSums = Array.from({ length: n }, () => 0);
  const rowEdgeCounts = Array.from({ length: n }, () => 0);
  const colEdgeCounts = Array.from({ length: n }, () => 0);

  const applyEdge = (r: number, c: number, w: number) => {
    const prev = matrix[r]?.[c];
    // 若存在平行邊，保留較小權重；若是自環覆寫預設對角 0
    if (
      prev === undefined ||
      prev === null ||
      (r === c && rowEdgeCounts[r] === 0 && prev === 0) ||
      w < prev
    ) {
      if (matrix[r]) {
        matrix[r][c] = w;
      }
    }
  };

  const seenPairs = new Set<string>();
  for (const edge of edges) {
    const r = indexById.get(edge.from);
    const c = indexById.get(edge.to);
    if (r === undefined || c === undefined) continue;
    const w = weighted ? edge.weight : 1;
    applyEdge(r, c, w);
    seenPairs.add(`${r}:${c}`);
    if (!directed && r !== c) {
      applyEdge(c, r, w);
      seenPairs.add(`${c}:${r}`);
    }
  }

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const val = matrix[r]?.[c];
      if (val !== null && val !== undefined) {
        rowSums[r] = (rowSums[r] ?? 0) + val;
        colSums[c] = (colSums[c] ?? 0) + val;
      }
      if (seenPairs.has(`${r}:${c}`)) {
        rowEdgeCounts[r] = (rowEdgeCounts[r] ?? 0) + 1;
        colEdgeCounts[c] = (colEdgeCounts[c] ?? 0) + 1;
      }
    }
  }

  return {
    nodes,
    matrix,
    rowSums,
    colSums,
    rowEdgeCounts,
    colEdgeCounts,
  };
}

/**
 * 建構加權相鄰串列（穩定依頂點順序輸出）。
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function buildWeightedAdjacencyList(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  edges: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[],
  directed: boolean,
  weighted: boolean,
): readonly WeightedAdjacencyListRow[] {
  const labelById = new Map<string, string>();
  const orderById = new Map<string, number>();
  const buckets = new Map<string, WeightedAdjacencyListItem[]>();

  nodes.forEach((node, idx) => {
    labelById.set(node.id, node.label);
    orderById.set(node.id, idx);
    buckets.set(node.id, []);
  });

  for (const edge of edges) {
    const fromBucket = buckets.get(edge.from);
    const toBucket = buckets.get(edge.to);
    if (!fromBucket || !toBucket) continue;
    const w = weighted ? edge.weight : 1;
    fromBucket.push({
      edgeId: edge.id,
      toId: edge.to,
      toLabel: labelById.get(edge.to) ?? edge.to,
      weight: w,
    });
    if (!directed && edge.from !== edge.to) {
      toBucket.push({
        edgeId: edge.id,
        toId: edge.from,
        toLabel: labelById.get(edge.from) ?? edge.from,
        weight: w,
      });
    }
  }

  return nodes.map((node) => {
    const items = buckets.get(node.id) ?? [];
    items.sort((a, b) => (orderById.get(a.toId) ?? 0) - (orderById.get(b.toId) ?? 0));
    return {
      nodeId: node.id,
      nodeLabel: node.label,
      items,
    };
  });
}

/**
 * 建構 Horowitz 課本「壓縮一維陣列表示法」（無向 n + 2e + 1 / 有向 n + e + 1）。
 * 結構：[0..n-1 頂點起始索引] | [n 分割標記 sentinel = 總長度] | [n+1..end 相鄰頂點列表]
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function buildCompressedArrayRepresentation(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  edges: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[],
  directed: boolean,
  weighted: boolean,
): CompressedArrayRepresentation {
  const adjRows = buildWeightedAdjacencyList(nodes, edges, directed, weighted);
  const n = nodes.length;
  const edgeCells: CompressedArrayCell[] = [];
  const vertexCells: CompressedArrayCell[] = [];

  let cursor = n + 1;
  for (let i = 0; i < n; i += 1) {
    const row = adjRows[i];
    if (!row) continue;
    vertexCells.push({
      index: i,
      section: 'vertex',
      value: cursor,
      ownerLabel: row.nodeLabel,
    });
    for (const item of row.items) {
      edgeCells.push({
        index: cursor,
        section: 'edge',
        value: item.toLabel,
        ownerLabel: row.nodeLabel,
        weight: weighted ? item.weight : undefined,
      });
      cursor += 1;
    }
  }

  const totalLength = n + 1 + edgeCells.length;
  const delimiterCell: CompressedArrayCell = {
    index: n,
    section: 'delimiter',
    value: totalLength,
    ownerLabel: 'END',
  };

  const e = edges.length;
  const formulaLabel = directed
    ? `n + e + 1 = ${n} + ${edgeCells.length} + 1 = ${totalLength}`
    : edgeCells.length === 2 * e
      ? `n + 2e + 1 = ${n} + 2(${e}) + 1 = ${totalLength}`
      : `n + deg_sum + 1 = ${n} + ${edgeCells.length} + 1 = ${totalLength}`;

  return {
    directed,
    vertexCount: n,
    edgeSlotCount: edgeCells.length,
    totalLength,
    formulaLabel,
    cells: [...vertexCells, delimiterCell, ...edgeCells],
  };
}
