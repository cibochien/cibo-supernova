import { describe, expect, it } from 'vitest';
import { generateGraphSteps } from '../algorithms';
import { GRAPH_PRESETS } from '../presets';
import type { GraphModel } from '../types';

const EMPTY_GRAPH: GraphModel = {
  directed: true,
  weighted: true,
  nodes: [],
  edges: [],
};

const SINGLE_DIRECTED_NODE: GraphModel = {
  directed: true,
  weighted: true,
  nodes: [{ id: 'A', label: 'A', x: 0, y: 0 }],
  edges: [],
};

const SINGLE_UNDIRECTED_NODE: GraphModel = {
  directed: false,
  weighted: true,
  nodes: [{ id: 'A', label: 'A', x: 0, y: 0 }],
  edges: [],
};

describe('Wave 1: Sollin (Borůvka) MST', () => {
  it('無向連通圖應與 Prim/Kruskal 得出相同總權重 11 與 V-1 條邊，且合併保留較小樹編號', () => {
    const preset = GRAPH_PRESETS['undirected-connected'];
    const result = generateGraphSteps(preset.graph, 'sollin', '');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const last = result.value[result.value.length - 1];
    expect(last?.structureKind).toBe('component-groups');
    expect(last?.treeEdgeIds).toHaveLength(5);
    expect(last?.mstTotalWeight).toBe(11);
    expect(last?.round).toBeGreaterThanOrEqual(1);
    // 最終所有節點合併至 T_0（最小樹編號）
    expect(Object.values(last?.componentGroups ?? {}).every((g) => g === 0)).toBe(true);
  });

  it('不連通無向圖應產出最小生成森林（MSF）而非卡死', () => {
    const preset = GRAPH_PRESETS.disconnected;
    const result = generateGraphSteps(preset.graph, 'sollin', '');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const last = result.value[result.value.length - 1];
    // {A,B,C} 2 條邊 (2+3=5) + {X,Y} 1 條邊 (5) = 3 條邊，總權重 10
    expect(last?.treeEdgeIds).toHaveLength(3);
    expect(last?.mstTotalWeight).toBe(10);
  });

  it('空圖、單節點與有向圖邊界應正確處理', () => {
    const emptyRes = generateGraphSteps(EMPTY_GRAPH, 'sollin', '');
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.error.code).toBe('EMPTY_GRAPH');

    const singleRes = generateGraphSteps(SINGLE_UNDIRECTED_NODE, 'sollin', '');
    expect(singleRes.ok).toBe(true);
    if (singleRes.ok) {
      const last = singleRes.value[singleRes.value.length - 1];
      expect(last?.treeEdgeIds).toHaveLength(0);
      expect(last?.mstTotalWeight).toBe(0);
    }

    const directedRes = generateGraphSteps(GRAPH_PRESETS['directed-weighted'].graph, 'sollin', '');
    expect(directedRes.ok).toBe(false);
    if (!directedRes.ok) expect(directedRes.error.code).toBe('DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST');
  });
});

describe('Wave 1: AOV 拓撲排序', () => {
  it('DAG 應產出合法拓撲序並正確判定多解與先後繼關係', () => {
    const dag: GraphModel = {
      directed: true,
      weighted: false,
      nodes: [
        { id: 'A', label: 'A', x: 0, y: 0 },
        { id: 'B', label: 'B', x: 0, y: 0 },
        { id: 'C', label: 'C', x: 0, y: 0 },
        { id: 'D', label: 'D', x: 0, y: 0 },
      ],
      edges: [
        { id: 'e1', from: 'A', to: 'B', weight: 1 },
        { id: 'e2', from: 'A', to: 'C', weight: 1 },
        { id: 'e3', from: 'B', to: 'D', weight: 1 },
        { id: 'e4', from: 'C', to: 'D', weight: 1 },
      ],
    };
    const res = generateGraphSteps(dag, 'aov-topo', '');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const last = res.value[res.value.length - 1];
    const meta = last?.dagMeta;
    expect(meta?.cycleDetected).toBe(false);
    expect(meta?.hasMultipleOrders).toBe(true);
    expect(meta?.topoOrder).toHaveLength(4);
    expect(meta?.predecessorsMap.D).toEqual(['B', 'C']);
    expect(meta?.successorsMap.A).toEqual(['B', 'C']);
    // 驗證每條邊皆滿足 pos(from) < pos(to)
    for (const edge of dag.edges) {
      expect(meta?.topoOrder.indexOf(edge.from)).toBeLessThan(meta?.topoOrder.indexOf(edge.to) ?? -1);
    }
  });

  it('有環圖應偵測 cycleDetected 並列出殘留迴路頂點；無向圖應報錯', () => {
    const cyclic: GraphModel = {
      directed: true,
      weighted: false,
      nodes: [
        { id: 'A', label: 'A', x: 0, y: 0 },
        { id: 'B', label: 'B', x: 0, y: 0 },
        { id: 'C', label: 'C', x: 0, y: 0 },
      ],
      edges: [
        { id: 'e1', from: 'A', to: 'B', weight: 1 },
        { id: 'e2', from: 'B', to: 'C', weight: 1 },
        { id: 'e3', from: 'C', to: 'B', weight: 1 },
      ],
    };
    const res = generateGraphSteps(cyclic, 'aov-topo', '');
    expect(res.ok).toBe(true);
    if (res.ok) {
      const last = res.value[res.value.length - 1];
      expect(last?.dagMeta?.cycleDetected).toBe(true);
      expect(last?.dagMeta?.cycleNodeIds).toEqual(['B', 'C']);
    }

    const undirectedRes = generateGraphSteps(GRAPH_PRESETS['undirected-connected'].graph, 'aov-topo', '');
    expect(undirectedRes.ok).toBe(false);
    if (!undirectedRes.ok) {
      expect(undirectedRes.error.code).toBe('UNDIRECTED_GRAPH_NOT_SUPPORTED_FOR_DAG');
    }
  });
});

describe('Wave 1: AOE 關鍵路徑（CPM）', () => {
  it('應精準計算事件 ee/le、活動 EST/EFT/LST/LFT/Slack 與關鍵路徑', () => {
    const aoeGraph: GraphModel = {
      directed: true,
      weighted: true,
      nodes: [
        { id: 'V0', label: 'V0', x: 0, y: 0 },
        { id: 'V1', label: 'V1', x: 0, y: 0 },
        { id: 'V2', label: 'V2', x: 0, y: 0 },
        { id: 'V3', label: 'V3', x: 0, y: 0 },
      ],
      edges: [
        { id: 'a1', from: 'V0', to: 'V1', weight: 6 },
        { id: 'a2', from: 'V0', to: 'V2', weight: 4 },
        { id: 'a3', from: 'V1', to: 'V3', weight: 5 },
        { id: 'a4', from: 'V2', to: 'V3', weight: 3 },
      ],
    };
    const res = generateGraphSteps(aoeGraph, 'aoe-cpm', '');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const last = res.value[res.value.length - 1];
    const metrics = last?.aoeMetrics;
    expect(metrics?.cycleDetected).toBe(false);
    expect(metrics?.projectDuration).toBe(11);
    expect(metrics?.eventEe).toEqual({ V0: 0, V1: 6, V2: 4, V3: 11 });
    expect(metrics?.eventLe).toEqual({ V0: 0, V1: 6, V2: 8, V3: 11 });
    expect(metrics?.criticalEdgeIds).toEqual(['a1', 'a3']);

    const a4 = metrics?.activities.find((a) => a.edgeId === 'a4');
    expect(a4).toMatchObject({ est: 4, eft: 7, lst: 8, lft: 11, slack: 4, isCritical: false });
  });

  it('負權重、無向圖與單節點邊界應安全處理', () => {
    const negRes = generateGraphSteps(GRAPH_PRESETS['negative-weight'].graph, 'aoe-cpm', '');
    expect(negRes.ok).toBe(false);
    if (!negRes.ok) expect(negRes.error.code).toBe('NEGATIVE_WEIGHT_NOT_SUPPORTED');

    const singleRes = generateGraphSteps(SINGLE_DIRECTED_NODE, 'aoe-cpm', '');
    expect(singleRes.ok).toBe(true);
    if (singleRes.ok) {
      const last = singleRes.value[singleRes.value.length - 1];
      expect(last?.aoeMetrics?.projectDuration).toBe(0);
      expect(last?.aoeMetrics?.activities).toHaveLength(0);
    }
  });
});

describe('Wave 1: 連通性與分支度分析', () => {
  it('無向不連通圖應找出最大連接元件並判定 disconnected', () => {
    const res = generateGraphSteps(GRAPH_PRESETS.disconnected.graph, 'connectivity', '');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const last = res.value[res.value.length - 1];
    const meta = last?.connectivityMeta;
    expect(meta?.mode).toBe('undirected-cc');
    expect(meta?.connectivityType).toBe('disconnected');
    expect(meta?.components).toHaveLength(2);
    expect(meta?.components[0]).toHaveLength(3); // 最大連接元件 {A, B, C}
    expect(meta?.degrees.A).toEqual({ in: 2, out: 2 });
  });

  it('有向圖應以迭代式 Tarjan 拆解 SCC、判定強／弱連通與 in/out degree', () => {
    const weakWithScc: GraphModel = {
      directed: true,
      weighted: false,
      nodes: [
        { id: 'A', label: 'A', x: 0, y: 0 },
        { id: 'B', label: 'B', x: 0, y: 0 },
        { id: 'C', label: 'C', x: 0, y: 0 },
      ],
      edges: [
        { id: 'e1', from: 'A', to: 'B', weight: 1 },
        { id: 'e2', from: 'B', to: 'A', weight: 1 },
        { id: 'e3', from: 'B', to: 'C', weight: 1 },
      ],
    };
    const res = generateGraphSteps(weakWithScc, 'connectivity', '');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const last = res.value[res.value.length - 1];
    const meta = last?.connectivityMeta;
    expect(meta?.mode).toBe('directed-scc');
    expect(meta?.connectivityType).toBe('weakly-connected');
    expect(meta?.components).toHaveLength(2); // {C} 與 {A, B}
    expect(meta?.degrees.B).toEqual({ in: 1, out: 2 });
    expect(meta?.degrees.C).toEqual({ in: 1, out: 0 });

    const strongCycle: GraphModel = {
      ...weakWithScc,
      edges: [...weakWithScc.edges, { id: 'e4', from: 'C', to: 'A', weight: 1 }],
    };
    const strongRes = generateGraphSteps(strongCycle, 'connectivity', '');
    expect(strongRes.ok).toBe(true);
    if (strongRes.ok) {
      const strongLast = strongRes.value[strongRes.value.length - 1];
      expect(strongLast?.connectivityMeta?.connectivityType).toBe('strongly-connected');
      expect(strongLast?.connectivityMeta?.components).toHaveLength(1);
    }
  });
});
