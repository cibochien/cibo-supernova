import { describe, expect, it } from 'vitest';
import { generateGraphSteps } from './algorithms';
import {
  buildDijkstraActionTable,
  buildKruskalExamTable,
  buildPrimExamTable,
} from './examTables';
import { GRAPH_PRESETS } from './presets';
import {
  buildCompressedArrayRepresentation,
  buildWeightedAdjacencyList,
  buildWeightedAdjacencyMatrix,
} from './representations';

describe('Wave 2: Textbook Graph Representations', () => {
  it('builds weighted adjacency matrix with diagonal 0, missing ∞ (null), and accurate row/col sums', () => {
    const graph = GRAPH_PRESETS['horowitz-dijkstra'].graph;
    const mat = buildWeightedAdjacencyMatrix(
      graph.nodes,
      graph.edges,
      graph.directed,
      graph.weighted,
    );

    expect(mat.matrix.length).toBe(6);
    for (let i = 0; i < 6; i += 1) {
      expect(mat.matrix[i]?.[i]).toBe(0);
    }
    // 0 -> 1 = 50, 0 -> 2 = 10, 0 -> 4 = 45, 0 -> 3 = null (∞)
    expect(mat.matrix[0]?.[1]).toBe(50);
    expect(mat.matrix[0]?.[2]).toBe(10);
    expect(mat.matrix[0]?.[3]).toBeNull();
    expect(mat.matrix[0]?.[4]).toBe(45);
    expect(mat.rowSums[0]).toBe(105);
    // 入邊到 3：2->3(15), 4->3(30), 5->3(3) => colSum[3] = 48
    expect(mat.colSums[3]).toBe(48);
  });

  it('builds undirected compressed 1D array with exact length n + 2e + 1 and valid pointer slices', () => {
    const graph = GRAPH_PRESETS['horowitz-mst'].graph;
    const rep = buildCompressedArrayRepresentation(
      graph.nodes,
      graph.edges,
      graph.directed,
      graph.weighted,
    );
    const n = graph.nodes.length;
    const e = graph.edges.length;

    expect(rep.totalLength).toBe(n + 2 * e + 1);
    expect(rep.cells[n]?.section).toBe('delimiter');
    expect(rep.cells[n]?.value).toBe(n + 2 * e + 1);

    // 驗證每個頂點 i 的區間 [cells[i].value, cells[i+1].value) 與相鄰串列完全一致
    const adjList = buildWeightedAdjacencyList(
      graph.nodes,
      graph.edges,
      graph.directed,
      graph.weighted,
    );
    for (let i = 0; i < n; i += 1) {
      const start = Number(rep.cells[i]?.value);
      const end = Number(rep.cells[i + 1]?.value);
      const sliceLabels = rep.cells.slice(start, end).map((c) => String(c.value));
      const expectedLabels = adjList[i]?.items.map((item) => item.toLabel) ?? [];
      expect(sliceLabels).toEqual(expectedLabels);
    }
  });

  it('builds directed compressed 1D array with exact length n + e + 1 and handles empty graph safely', () => {
    const graph = GRAPH_PRESETS['horowitz-aov'].graph;
    const rep = buildCompressedArrayRepresentation(
      graph.nodes,
      graph.edges,
      graph.directed,
      graph.weighted,
    );
    expect(rep.totalLength).toBe(graph.nodes.length + graph.edges.length + 1);
    expect(rep.cells[graph.nodes.length]?.section).toBe('delimiter');

    const emptyMat = buildWeightedAdjacencyMatrix([], [], false, true);
    expect(emptyMat.matrix).toEqual([]);
    const emptyRep = buildCompressedArrayRepresentation([], [], false, true);
    expect(emptyRep.totalLength).toBe(1);
    expect(emptyRep.cells[0]?.section).toBe('delimiter');
  });
});

describe('Wave 2: Exam Step Tables & Horowitz Presets', () => {
  it('builds Dijkstra Action of Shortest Path table matching Horowitz 6-node classic distances', () => {
    const preset = GRAPH_PRESETS['horowitz-dijkstra'];
    const result = generateGraphSteps(preset.graph, 'dijkstra', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const table = buildDijkstraActionTable(
      preset.graph.nodes,
      result.value,
      result.value.length - 1,
    );
    // Round 0 (Init) + 5 reachable vertices settled (0, 2, 3, 1, 4); node 5 is unreachable (∞)
    expect(table.length).toBeGreaterThanOrEqual(6);
    const finalRow = table[table.length - 1];
    expect(finalRow?.distances['0']).toBe(0);
    expect(finalRow?.distances['2']).toBe(10);
    expect(finalRow?.distances['3']).toBe(25);
    expect(finalRow?.distances['1']).toBe(45);
    expect(finalRow?.distances['4']).toBe(45);
    expect(finalRow?.distances['5']).toBe(Number.POSITIVE_INFINITY);
  });

  it('builds Prim selected and candidate tables on Horowitz MST (total weight 99)', () => {
    const preset = GRAPH_PRESETS['horowitz-mst'];
    const result = generateGraphSteps(preset.graph, 'prim', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const finalStep = result.value[result.value.length - 1] ?? null;
    const finalTable = buildPrimExamTable(
      preset.graph.nodes,
      preset.graph.edges,
      preset.graph.weighted,
      finalStep,
    );
    expect(finalTable.selectedEdges).toHaveLength(6);
    expect(finalTable.totalWeight).toBe(99);
    expect(finalTable.selectedEdges[finalTable.selectedEdges.length - 1]?.cumulativeWeight).toBe(99);

    // 檢查中間步驟存在候選邊且有唯一 isBestNext
    const midStep = result.value.find(
      (s) => s.structureItems.length > 0 && s.visitedNodeIds.length >= 2,
    );
    expect(midStep).toBeDefined();
    const midTable = buildPrimExamTable(
      preset.graph.nodes,
      preset.graph.edges,
      preset.graph.weighted,
      midStep ?? null,
    );
    expect(midTable.candidateEdges.length).toBeGreaterThan(0);
    expect(midTable.candidateEdges.filter((c) => c.isBestNext)).toHaveLength(1);
  });

  it('builds Kruskal accept (blue) / reject (red) table with rejected cycle edges on Horowitz MST', () => {
    const preset = GRAPH_PRESETS['horowitz-mst'];
    const result = generateGraphSteps(preset.graph, 'kruskal', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const finalStep = result.value[result.value.length - 1] ?? null;
    const rows = buildKruskalExamTable(
      preset.graph.nodes,
      preset.graph.edges,
      preset.graph.weighted,
      finalStep,
    );
    const accepted = rows.filter((r) => r.status === 'accepted');
    const rejected = rows.filter((r) => r.status === 'rejected');

    expect(accepted).toHaveLength(6);
    expect(accepted.reduce((acc, r) => acc + r.weight, 0)).toBe(99);
    // 在總重 99 的 MST 產生過程中，權重 18 的 (3,6) 與 24 的 (4,6) 必然形成迴路被紅拒
    expect(rejected.length).toBeGreaterThanOrEqual(2);
    expect(finalStep?.rejectedEdgeIds?.length).toBeGreaterThanOrEqual(2);
  });

  it('verifies Horowitz AOV and AOE textbook presets produce expected CPM min duration 18', () => {
    const aovPreset = GRAPH_PRESETS['horowitz-aov'];
    const aovRes = generateGraphSteps(aovPreset.graph, 'aov-topo', aovPreset.defaultStartNodeId);
    expect(aovRes.ok).toBe(true);
    if (aovRes.ok) {
      const last = aovRes.value[aovRes.value.length - 1];
      expect(last?.dagMeta?.cycleDetected).toBe(false);
      expect(last?.dagMeta?.hasMultipleOrders).toBe(true);
      expect(last?.dagMeta?.topoOrder).toHaveLength(6);
    }

    const aoePreset = GRAPH_PRESETS['horowitz-aoe'];
    const aoeRes = generateGraphSteps(aoePreset.graph, 'aoe-cpm', aoePreset.defaultStartNodeId);
    expect(aoeRes.ok).toBe(true);
    if (aoeRes.ok) {
      const last = aoeRes.value[aoeRes.value.length - 1];
      expect(last?.aoeMetrics?.cycleDetected).toBe(false);
      expect(last?.aoeMetrics?.projectDuration).toBe(18);
      expect(last?.aoeMetrics?.criticalEdgeIds).toEqual(
        expect.arrayContaining(['a1', 'a4', 'a7', 'a8', 'a10', 'a11']),
      );
    }
  });
});
