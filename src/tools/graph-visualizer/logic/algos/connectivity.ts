import { buildAdjacencyList } from '../presets';
import type {
  ConnectivityMeta,
  ConnectivityType,
  GraphModel,
  GraphStep,
  GraphStructureItem,
  NodeDegree,
} from '../types';
import { createBaseMaps, createStepRecorder } from './shared';

function computeDegrees(graph: GraphModel): Record<string, NodeDegree> {
  const degrees: Record<string, { in: number; out: number }> = {};
  for (const node of graph.nodes) {
    degrees[node.id] = { in: 0, out: 0 };
  }
  for (const edge of graph.edges) {
    const fromDeg = degrees[edge.from];
    const toDeg = degrees[edge.to];
    if (!fromDeg || !toDeg) continue;
    if (graph.directed) {
      fromDeg.out += 1;
      toDeg.in += 1;
    } else if (edge.from === edge.to) {
      fromDeg.in += 1;
      fromDeg.out += 1;
    } else {
      fromDeg.in += 1;
      fromDeg.out += 1;
      toDeg.in += 1;
      toDeg.out += 1;
    }
  }
  return degrees;
}

function buildDegreeBadges(
  degrees: Readonly<Record<string, NodeDegree>>,
  directed: boolean,
): Record<string, string> {
  const badges: Record<string, string> = {};
  for (const [id, deg] of Object.entries(degrees)) {
    badges[id] = directed ? `${deg.in}/${deg.out}` : `d:${deg.out}`;
  }
  return badges;
}

function buildComponentItems(
  components: readonly (readonly string[])[],
  labelMap: ReadonlyMap<string, string>,
  prefix: string,
): GraphStructureItem[] {
  return components.map((comp, idx) => ({
    nodeId: comp[0] ?? `${idx}`,
    label: `${prefix}${idx + 1}: {${comp.map((id) => labelMap.get(id) ?? id).join(', ')}}`,
    priority: comp.length,
  }));
}

function countUndirectedComponents(graph: GraphModel): string[][] {
  const undirectedAdj = new Map<string, string[]>();
  for (const node of graph.nodes) undirectedAdj.set(node.id, []);
  for (const edge of graph.edges) {
    if (!undirectedAdj.has(edge.from) || !undirectedAdj.has(edge.to)) continue;
    undirectedAdj.get(edge.from)?.push(edge.to);
    if (edge.from !== edge.to) {
      undirectedAdj.get(edge.to)?.push(edge.from);
    }
  }

  const visited = new Set<string>();
  const components: string[][] = [];
  for (const node of graph.nodes) {
    if (visited.has(node.id)) continue;
    const comp: string[] = [];
    const queue: string[] = [node.id];
    let head = 0;
    visited.add(node.id);
    while (head < queue.length) {
      const curr = queue[head++];
      if (curr === undefined) break;
      comp.push(curr);
      for (const next of undirectedAdj.get(curr) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    components.push(comp);
  }
  return components;
}

function runUndirectedConnectivity(graph: GraphModel): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, '');
  const recorder = createStepRecorder('connectivity', 'component-groups');
  const degrees = computeDegrees(graph);
  const nodeBadges = buildDegreeBadges(degrees, false);

  const visited = new Set<string>();
  const visitedOrder: string[] = [];
  const treeEdgeIds: string[] = [];
  const componentGroups: Record<string, number> = {};
  const components: string[][] = [];

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: [],
    componentGroups,
    nodeBadges,
    connectivityMeta: {
      mode: 'undirected-cc',
      connectivityType: graph.nodes.length <= 1 ? 'connected' : 'disconnected',
      components: [],
      degrees,
    },
    messageKey: 'stepInit',
    messageParams: { nodes: graph.nodes.length },
  });

  for (const node of graph.nodes) {
    if (visited.has(node.id)) continue;
    const compIdx = components.length;
    const comp: string[] = [];
    const queue: string[] = [node.id];
    let head = 0;
    visited.add(node.id);

    while (head < queue.length) {
      const curr = queue[head++];
      if (curr === undefined) break;
      comp.push(curr);
      visitedOrder.push(curr);
      componentGroups[curr] = compIdx;
      distances[curr] = compIdx + 1;

      for (const neighbor of adj.get(curr) ?? []) {
        if (!visited.has(neighbor.to)) {
          visited.add(neighbor.to);
          treeEdgeIds.push(neighbor.edgeId);
          predecessors[neighbor.to] = curr;
          queue.push(neighbor.to);
        }
      }
    }

    components.push(comp);
    const connectivityType: ConnectivityType = components.length === 1 ? 'connected' : 'disconnected';
    recorder.push({
      currentNodeId: comp[0] ?? null,
      visitedNodeIds: visitedOrder,
      activeEdgeId: null,
      treeEdgeIds,
      distances,
      predecessors,
      structureItems: buildComponentItems(components, labelMap, 'C'),
      componentGroups,
      nodeBadges,
      connectivityMeta: {
        mode: 'undirected-cc',
        connectivityType,
        components: components.map((c) => [...c]),
        degrees,
      },
      messageKey: 'stepComponentFound',
      messageParams: { index: compIdx + 1, size: comp.length },
    });
  }

  const sortedComponents = [...components].sort((a, b) => b.length - a.length);
  const finalGroups: Record<string, number> = {};
  sortedComponents.forEach((comp, idx) => {
    for (const id of comp) finalGroups[id] = idx;
  });
  const finalMeta: ConnectivityMeta = {
    mode: 'undirected-cc',
    connectivityType: sortedComponents.length <= 1 ? 'connected' : 'disconnected',
    components: sortedComponents,
    degrees,
  };

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: buildComponentItems(sortedComponents, labelMap, 'C'),
    componentGroups: finalGroups,
    nodeBadges,
    connectivityMeta: finalMeta,
    messageKey: 'stepDone',
    messageParams: { components: sortedComponents.length, largest: sortedComponents[0]?.length ?? 0 },
  });

  return recorder.steps;
}

/**
 * 顯式堆疊迭代式 Tarjan 演算法（杜絕深圖遞迴爆棧）。
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
function runDirectedScc(graph: GraphModel): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, '');
  const recorder = createStepRecorder('connectivity', 'component-groups');
  const degrees = computeDegrees(graph);
  const nodeBadges = buildDegreeBadges(degrees, true);

  let timer = 0;
  const disc = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const tarjanStack: string[] = [];
  const callStack: Array<{ nodeId: string; edgeIdx: number }> = [];

  const visitedOrder: string[] = [];
  const componentGroups: Record<string, number> = {};
  const sccs: string[][] = [];

  const undirectedCount = countUndirectedComponents(graph).length;
  const resolveDirectedType = (sccCount: number): ConnectivityType => {
    if (sccCount <= 1) return 'strongly-connected';
    return undirectedCount <= 1 ? 'weakly-connected' : 'disconnected';
  };

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds: [],
    distances,
    predecessors,
    structureItems: [],
    componentGroups,
    nodeBadges,
    connectivityMeta: {
      mode: 'directed-scc',
      connectivityType: resolveDirectedType(graph.nodes.length),
      components: [],
      degrees,
    },
    messageKey: 'stepInit',
    messageParams: { nodes: graph.nodes.length },
  });

  for (const startNode of graph.nodes) {
    if (disc.has(startNode.id)) continue;
    disc.set(startNode.id, timer);
    low.set(startNode.id, timer);
    timer += 1;
    tarjanStack.push(startNode.id);
    onStack.add(startNode.id);
    callStack.push({ nodeId: startNode.id, edgeIdx: 0 });

    while (callStack.length > 0) {
      const frame = callStack[callStack.length - 1];
      if (!frame) break;
      const neighbors = adj.get(frame.nodeId) ?? [];

      if (frame.edgeIdx < neighbors.length) {
        const neighbor = neighbors[frame.edgeIdx];
        frame.edgeIdx += 1;
        if (!neighbor) continue;

        if (!disc.has(neighbor.to)) {
          disc.set(neighbor.to, timer);
          low.set(neighbor.to, timer);
          timer += 1;
          tarjanStack.push(neighbor.to);
          onStack.add(neighbor.to);
          predecessors[neighbor.to] = frame.nodeId;
          callStack.push({ nodeId: neighbor.to, edgeIdx: 0 });
        } else if (onStack.has(neighbor.to)) {
          const curLow = low.get(frame.nodeId) ?? 0;
          const targetDisc = disc.get(neighbor.to) ?? 0;
          low.set(frame.nodeId, Math.min(curLow, targetDisc));
        }
      } else {
        callStack.pop();
        const u = frame.nodeId;
        const uLow = low.get(u) ?? 0;
        const parentFrame = callStack[callStack.length - 1];
        if (parentFrame) {
          const pLow = low.get(parentFrame.nodeId) ?? 0;
          low.set(parentFrame.nodeId, Math.min(pLow, uLow));
        }

        if (uLow === (disc.get(u) ?? -1)) {
          const scc: string[] = [];
          const sccIdx = sccs.length;
          while (tarjanStack.length > 0) {
            const member = tarjanStack.pop();
            if (!member) break;
            onStack.delete(member);
            scc.push(member);
            visitedOrder.push(member);
            componentGroups[member] = sccIdx;
            distances[member] = sccIdx + 1;
            if (member === u) break;
          }
          sccs.push(scc);
          recorder.push({
            currentNodeId: u,
            visitedNodeIds: visitedOrder,
            activeEdgeId: null,
            treeEdgeIds: [],
            distances,
            predecessors,
            structureItems: buildComponentItems(sccs, labelMap, 'SCC'),
            componentGroups,
            nodeBadges,
            connectivityMeta: {
              mode: 'directed-scc',
              connectivityType: resolveDirectedType(sccs.length),
              components: sccs.map((c) => [...c]),
              degrees,
            },
            messageKey: 'stepComponentFound',
            messageParams: { index: sccIdx + 1, size: scc.length },
          });
        }
      }
    }
  }

  const finalType = resolveDirectedType(sccs.length);
  recorder.push({
    currentNodeId: null,
    visitedNodeIds: visitedOrder,
    activeEdgeId: null,
    treeEdgeIds: [],
    distances,
    predecessors,
    structureItems: buildComponentItems(sccs, labelMap, 'SCC'),
    componentGroups,
    nodeBadges,
    connectivityMeta: {
      mode: 'directed-scc',
      connectivityType: finalType,
      components: sccs.map((c) => [...c]),
      degrees,
    },
    messageKey: 'stepDone',
    messageParams: { components: sccs.length },
  });

  return recorder.steps;
}

/**
 * 連通性與分支度分析統一入口：
 * - 無向圖：求最大連接元件與連通性判定
 * - 有向圖：迭代式 Tarjan SCC 與強／弱／不連通判定＋in/out degree
 */
export function runConnectivity(graph: GraphModel): GraphStep[] {
  return graph.directed ? runDirectedScc(graph) : runUndirectedConnectivity(graph);
}
