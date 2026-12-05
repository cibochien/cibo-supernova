import { describe, expect, it } from 'vitest';
import { generateGraphSteps } from './algorithms';
import { GRAPH_DICTIONARIES } from './i18n';
import { GRAPH_PRESETS } from './presets';
import type { GraphModel } from './types';

describe('graph-visualizer algorithms', () => {
  it('BFS 在無向連通圖應依層級距離正確造訪所有節點並使用 Queue', () => {
    const preset = GRAPH_PRESETS['undirected-connected'];
    const result = generateGraphSteps(preset.graph, 'bfs', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const last = result.value[result.value.length - 1];
    expect(last).toBeDefined();
    if (!last) return;
    expect(last.structureKind).toBe('queue');
    expect(last.visitedNodeIds).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(last.distances).toEqual({
      A: 0,
      B: 1,
      C: 1,
      D: 2,
      E: 2,
      F: 3,
    });
  });

  it('DFS 在無向連通圖應使用顯式 Stack 並完整走訪所有連通節點', () => {
    const preset = GRAPH_PRESETS['undirected-connected'];
    const result = generateGraphSteps(preset.graph, 'dfs', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const last = result.value[result.value.length - 1];
    expect(last).toBeDefined();
    if (!last) return;
    expect(last.structureKind).toBe('stack');
    expect(last.visitedNodeIds).toHaveLength(6);
    expect(new Set(last.visitedNodeIds)).toEqual(new Set(['A', 'B', 'C', 'D', 'E', 'F']));
  });

  it('Dijkstra 在有向加權圖應算出正確最短路徑距離並使用 Min-Heap', () => {
    const preset = GRAPH_PRESETS['directed-weighted'];
    const result = generateGraphSteps(preset.graph, 'dijkstra', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const last = result.value[result.value.length - 1];
    expect(last).toBeDefined();
    if (!last) return;
    expect(last.structureKind).toBe('min-heap');
    expect(last.distances).toEqual({
      S: 0,
      B: 2,
      A: 3, // S->B(2)->A(1) 比 S->A(4) 短
      C: 6, // S->B->A->C(3)
      D: 7, // S->B->D(5) 或 S->B->A->C->D(1)
      T: 9, // D(7)->T(2)
    });
  });

  it('不連通圖中不可達節點距離應維持 Infinity', () => {
    const preset = GRAPH_PRESETS.disconnected;
    const result = generateGraphSteps(preset.graph, 'dijkstra', 'A');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const last = result.value[result.value.length - 1];
    expect(last).toBeDefined();
    if (!last) return;
    expect(last.visitedNodeIds).toEqual(['A', 'C', 'B']);
    expect(last.distances.X).toBe(Number.POSITIVE_INFINITY);
    expect(last.distances.Y).toBe(Number.POSITIVE_INFINITY);
  });

  it('Dijkstra 遇到負權重邊應回傳 NEGATIVE_WEIGHT_NOT_SUPPORTED 錯誤', () => {
    const preset = GRAPH_PRESETS['negative-weight'];
    const result = generateGraphSteps(preset.graph, 'dijkstra', preset.defaultStartNodeId);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('NEGATIVE_WEIGHT_NOT_SUPPORTED');
  });

  it('空圖與不存在起點應安全回傳錯誤', () => {
    const emptyGraph: GraphModel = {
      directed: false,
      weighted: false,
      nodes: [],
      edges: [],
    };
    const emptyResult = generateGraphSteps(emptyGraph, 'bfs', 'A');
    expect(emptyResult.ok).toBe(false);
    if (!emptyResult.ok) {
      expect(emptyResult.error.code).toBe('EMPTY_GRAPH');
    }

    const preset = GRAPH_PRESETS['undirected-connected'];
    const missingStart = generateGraphSteps(preset.graph, 'dfs', 'NO_SUCH_NODE');
    expect(missingStart.ok).toBe(false);
    if (!missingStart.ok) {
      expect(missingStart.error.code).toBe('START_NODE_NOT_FOUND');
    }
  });

  it('單節點含自環與平行邊時應正常結束不進入無窮迴圈', () => {
    const trickyGraph: GraphModel = {
      directed: false,
      weighted: true,
      nodes: [
        { id: 'A', label: 'A', x: 100, y: 100 },
        { id: 'B', label: 'B', x: 250, y: 100 },
      ],
      edges: [
        { id: 'self', from: 'A', to: 'A', weight: 1 },
        { id: 'e1', from: 'A', to: 'B', weight: 10 },
        { id: 'e2', from: 'A', to: 'B', weight: 3 },
      ],
    };

    const dijkstra = generateGraphSteps(trickyGraph, 'dijkstra', 'A');
    expect(dijkstra.ok).toBe(true);
    if (dijkstra.ok) {
      const last = dijkstra.value[dijkstra.value.length - 1];
      expect(last).toBeDefined();
      if (!last) return;
      expect(last.distances.B).toBe(3);
    }
  });

  it('Prim 與 Kruskal 在無向連通圖應得出相同最小生成樹總權重與 V-1 條邊', () => {
    const preset = GRAPH_PRESETS['undirected-connected'];
    const prim = generateGraphSteps(preset.graph, 'prim', preset.defaultStartNodeId);
    const kruskal = generateGraphSteps(preset.graph, 'kruskal', preset.defaultStartNodeId);

    expect(prim.ok).toBe(true);
    expect(kruskal.ok).toBe(true);
    if (!prim.ok || !kruskal.ok) return;

    const primLast = prim.value[prim.value.length - 1];
    const kruskalLast = kruskal.value[kruskal.value.length - 1];
    expect(primLast).toBeDefined();
    expect(kruskalLast).toBeDefined();
    if (!primLast || !kruskalLast) return;

    expect(primLast.structureKind).toBe('min-heap');
    expect(kruskalLast.structureKind).toBe('union-find');
    expect(primLast.treeEdgeIds).toHaveLength(5);
    expect(kruskalLast.treeEdgeIds).toHaveLength(5);
    // 最小生成樹邊：B-C(1), A-C(2), D-E(2), C-D(3), E-F(3) => 總權重 11
    expect(primLast.mstTotalWeight).toBe(11);
    expect(kruskalLast.mstTotalWeight).toBe(11);
    // Kruskal 收齊 V-1 (5) 條邊後即應提前結束，不再多跑最重的剩餘邊
    expect(kruskal.value.length).toBeLessThan(preset.graph.edges.length + 2);
  });

  it('IndexedMinHeap 原地更新優先權時，堆積內不應出現重複節點（空間嚴格 O(V)）', () => {
    const preset = GRAPH_PRESETS['directed-weighted'];
    const result = generateGraphSteps(preset.graph, 'dijkstra', preset.defaultStartNodeId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    for (const step of result.value) {
      const ids = step.structureItems.map((item) => item.nodeId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeLessThanOrEqual(preset.graph.nodes.length);
    }
  });

  it('有向圖執行 Prim / Kruskal 應回傳 DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST 錯誤', () => {
    const preset = GRAPH_PRESETS['directed-weighted'];
    const prim = generateGraphSteps(preset.graph, 'prim', preset.defaultStartNodeId);
    const kruskal = generateGraphSteps(preset.graph, 'kruskal', preset.defaultStartNodeId);
    expect(prim.ok).toBe(false);
    expect(kruskal.ok).toBe(false);
    if (!prim.ok) expect(prim.error.code).toBe('DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST');
    if (!kruskal.ok) expect(kruskal.error.code).toBe('DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST');
  });

  it('中英文雙語詞典鍵值應完全一致且無空字串', () => {
    const zhKeys = Object.keys(GRAPH_DICTIONARIES['zh-TW']).sort();
    const enKeys = Object.keys(GRAPH_DICTIONARIES.en).sort();
    expect(zhKeys).toEqual(enKeys);
    for (const key of zhKeys) {
      expect(GRAPH_DICTIONARIES['zh-TW'][key as keyof typeof GRAPH_DICTIONARIES['zh-TW']].trim()).not.toBe('');
      expect(GRAPH_DICTIONARIES.en[key as keyof typeof GRAPH_DICTIONARIES.en].trim()).not.toBe('');
    }
  });
});
