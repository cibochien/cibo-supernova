import { buildAdjacencyList } from '../presets';
import type {
  AoeActivityMetric,
  AoeStepMetrics,
  DagStepMeta,
  GraphModel,
  GraphStep,
  GraphStructureItem,
} from '../types';
import { createBaseMaps, createStepRecorder } from './shared';

interface DagRelations {
  readonly inDegrees: Record<string, number>;
  readonly predecessorsMap: Record<string, string[]>;
  readonly successorsMap: Record<string, string[]>;
}

function buildDagRelations(graph: GraphModel): DagRelations {
  const inDegrees: Record<string, number> = {};
  const predecessorsMap: Record<string, string[]> = {};
  const successorsMap: Record<string, string[]> = {};

  for (const node of graph.nodes) {
    inDegrees[node.id] = 0;
    predecessorsMap[node.id] = [];
    successorsMap[node.id] = [];
  }

  for (const edge of graph.edges) {
    if (inDegrees[edge.from] === undefined || inDegrees[edge.to] === undefined) continue;
    inDegrees[edge.to] = (inDegrees[edge.to] ?? 0) + 1;
    predecessorsMap[edge.to]?.push(edge.from);
    successorsMap[edge.from]?.push(edge.to);
  }

  return { inDegrees, predecessorsMap, successorsMap };
}

function buildInDegreeBadges(inDegrees: Readonly<Record<string, number>>): Record<string, string> {
  const badges: Record<string, string> = {};
  for (const [id, deg] of Object.entries(inDegrees)) {
    badges[id] = `in:${deg}`;
  }
  return badges;
}

function cloneDagMeta(
  inDegrees: Readonly<Record<string, number>>,
  topoOrder: readonly string[],
  hasMultipleOrders: boolean,
  cycleDetected: boolean,
  cycleNodeIds: readonly string[],
  relations: DagRelations,
): DagStepMeta {
  return {
    inDegrees: { ...inDegrees },
    topoOrder: [...topoOrder],
    hasMultipleOrders,
    cycleDetected,
    cycleNodeIds: [...cycleNodeIds],
    predecessorsMap: relations.predecessorsMap,
    successorsMap: relations.successorsMap,
  };
}

/**
 * AOV 拓撲排序（Kahn 演算法，顯式佇列迭代實作）。
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function runAovTopo(graph: GraphModel): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, '');
  const recorder = createStepRecorder('aov-topo', 'in-degree');
  const relations = buildDagRelations(graph);
  const inDegrees = { ...relations.inDegrees };

  const queue: string[] = [];
  for (const node of graph.nodes) {
    if ((inDegrees[node.id] ?? 0) === 0) {
      queue.push(node.id);
    }
  }

  let head = 0;
  let hasMultipleOrders = queue.length >= 2;
  const topoOrder: string[] = [];
  const treeEdgeIds: string[] = [];

  const toQueueItems = (): GraphStructureItem[] =>
    queue.slice(head).map((nodeId) => ({
      nodeId,
      label: labelMap.get(nodeId) ?? nodeId,
      priority: inDegrees[nodeId] ?? 0,
    }));

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: topoOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: toQueueItems(),
    nodeBadges: buildInDegreeBadges(inDegrees),
    dagMeta: cloneDagMeta(inDegrees, topoOrder, hasMultipleOrders, false, [], relations),
    messageKey: 'stepInit',
    messageParams: { zeroInDegree: queue.length },
  });

  while (head < queue.length) {
    if (queue.length - head >= 2) {
      hasMultipleOrders = true;
    }
    const current = queue[head++];
    if (current === undefined) break;
    topoOrder.push(current);
    distances[current] = topoOrder.length;

    recorder.push({
      currentNodeId: current,
      visitedNodeIds: topoOrder,
      activeEdgeId: null,
      treeEdgeIds,
      distances,
      predecessors,
      structureItems: toQueueItems(),
      nodeBadges: buildInDegreeBadges(inDegrees),
      dagMeta: cloneDagMeta(inDegrees, topoOrder, hasMultipleOrders, false, [], relations),
      messageKey: 'stepAovPop',
      messageParams: { node: labelMap.get(current) ?? current, order: topoOrder.length },
    });

    const neighbors = adj.get(current) ?? [];
    for (const neighbor of neighbors) {
      const nextDeg = Math.max(0, (inDegrees[neighbor.to] ?? 0) - 1);
      inDegrees[neighbor.to] = nextDeg;
      treeEdgeIds.push(neighbor.edgeId);
      predecessors[neighbor.to] = current;
      if (nextDeg === 0) {
        queue.push(neighbor.to);
      }
      if (queue.length - head >= 2) {
        hasMultipleOrders = true;
      }

      recorder.push({
        currentNodeId: current,
        visitedNodeIds: topoOrder,
        activeEdgeId: neighbor.edgeId,
        treeEdgeIds,
        distances,
        predecessors,
        structureItems: toQueueItems(),
        nodeBadges: buildInDegreeBadges(inDegrees),
        dagMeta: cloneDagMeta(inDegrees, topoOrder, hasMultipleOrders, false, [], relations),
        messageKey: 'stepDiscover',
        messageParams: {
          from: labelMap.get(current) ?? current,
          to: labelMap.get(neighbor.to) ?? neighbor.to,
          inDegree: nextDeg,
        },
      });
    }
  }

  const cycleNodeIds = graph.nodes
    .filter((node) => !topoOrder.includes(node.id))
    .map((node) => node.id);
  const cycleDetected = cycleNodeIds.length > 0;

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: topoOrder,
    activeEdgeId: null,
    treeEdgeIds,
    distances,
    predecessors,
    structureItems: [],
    nodeBadges: buildInDegreeBadges(inDegrees),
    dagMeta: cloneDagMeta(inDegrees, topoOrder, hasMultipleOrders, cycleDetected, cycleNodeIds, relations),
    messageKey: cycleDetected ? 'stepAovCycle' : 'stepDone',
    messageParams: cycleDetected
      ? { remaining: cycleNodeIds.length }
      : { count: topoOrder.length, multi: hasMultipleOrders ? 'yes' : 'no' },
  });

  return recorder.steps;
}

function buildAoeActivities(
  graph: GraphModel,
  eventEe: Readonly<Record<string, number>>,
  eventLe: Readonly<Record<string, number>>,
): AoeActivityMetric[] {
  return graph.edges.map((edge) => {
    const duration = graph.weighted ? edge.weight : 1;
    const est = eventEe[edge.from] ?? 0;
    const eft = est + duration;
    const lft = eventLe[edge.to] ?? 0;
    const lst = lft - duration;
    const slack = lst - est;
    return { edgeId: edge.id, from: edge.from, to: edge.to, duration, est, eft, lst, lft, slack, isCritical: slack === 0 };
  });
}

function buildAoeEventItems(
  graph: GraphModel,
  eventEe: Readonly<Record<string, number>>,
  eventLe: Readonly<Record<string, number>>,
): GraphStructureItem[] {
  return graph.nodes.map((node) => {
    const ee = eventEe[node.id] ?? 0;
    const le = eventLe[node.id];
    const leText = le !== undefined && Number.isFinite(le) ? String(le) : '∞';
    return {
      nodeId: node.id,
      label: `${node.label} (${ee}/${leText})`,
      priority: ee,
    };
  });
}

function makeAoeMetrics(
  eventEe: Readonly<Record<string, number>>,
  eventLe: Readonly<Record<string, number>>,
  activities: readonly AoeActivityMetric[],
  projectDuration: number | null,
  criticalEdgeIds: readonly string[],
  criticalNodeIds: readonly string[],
  cycleDetected: boolean,
): AoeStepMetrics {
  return {
    eventEe: { ...eventEe },
    eventLe: { ...eventLe },
    activities: [...activities],
    projectDuration,
    criticalEdgeIds: [...criticalEdgeIds],
    criticalNodeIds: [...criticalNodeIds],
    cycleDetected,
  };
}

/**
 * AOE 關鍵路徑分析（CPM：前向計算 ee、後向計算 le、求 EST/EFT/LST/LFT/Slack）。
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function runAoeCpm(graph: GraphModel): GraphStep[] {
  const adj = buildAdjacencyList(graph);
  const { labelMap, distances, predecessors } = createBaseMaps(graph, '');
  const recorder = createStepRecorder('aoe-cpm', 'aoe-events');
  const relations = buildDagRelations(graph);
  const inDegrees = { ...relations.inDegrees };

  const eventEe: Record<string, number> = {};
  const eventLe: Record<string, number> = {};
  for (const node of graph.nodes) {
    eventEe[node.id] = 0;
    eventLe[node.id] = Number.POSITIVE_INFINITY;
    distances[node.id] = 0;
  }

  const queue: string[] = [];
  for (const node of graph.nodes) {
    if ((inDegrees[node.id] ?? 0) === 0) queue.push(node.id);
  }
  let head = 0;
  const topoOrder: string[] = [];

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: topoOrder,
    activeEdgeId: null,
    treeEdgeIds: [],
    distances,
    predecessors,
    structureItems: buildAoeEventItems(graph, eventEe, eventLe),
    aoeMetrics: makeAoeMetrics(eventEe, eventLe, [], null, [], [], false),
    messageKey: 'stepInit',
    messageParams: { events: graph.nodes.length },
  });

  while (head < queue.length) {
    const u = queue[head++];
    if (u === undefined) break;
    topoOrder.push(u);

    const neighbors = adj.get(u) ?? [];
    for (const neighbor of neighbors) {
      const candidate = (eventEe[u] ?? 0) + neighbor.weight;
      if (candidate > (eventEe[neighbor.to] ?? 0)) {
        eventEe[neighbor.to] = candidate;
        distances[neighbor.to] = candidate;
        predecessors[neighbor.to] = u;
      }
      const nextDeg = Math.max(0, (inDegrees[neighbor.to] ?? 0) - 1);
      inDegrees[neighbor.to] = nextDeg;
      if (nextDeg === 0) queue.push(neighbor.to);

      recorder.push({
        currentNodeId: neighbor.to,
        visitedNodeIds: topoOrder,
        activeEdgeId: neighbor.edgeId,
        treeEdgeIds: [],
        distances,
        predecessors,
        structureItems: buildAoeEventItems(graph, eventEe, eventLe),
        aoeMetrics: makeAoeMetrics(eventEe, eventLe, [], null, [], [], false),
        messageKey: 'stepAoeForward',
        messageParams: {
          node: labelMap.get(neighbor.to) ?? neighbor.to,
          ee: eventEe[neighbor.to] ?? 0,
        },
      });
    }
  }

  if (topoOrder.length < graph.nodes.length) {
    recorder.push({
      currentNodeId: null,
      visitedNodeIds: topoOrder,
      activeEdgeId: null,
      treeEdgeIds: [],
      distances,
      predecessors,
      structureItems: buildAoeEventItems(graph, eventEe, eventLe),
      aoeMetrics: makeAoeMetrics(eventEe, eventLe, [], null, [], [], true),
      messageKey: 'stepAovCycle',
      messageParams: { remaining: graph.nodes.length - topoOrder.length },
    });
    return recorder.steps;
  }

  let projectDuration = 0;
  for (const node of graph.nodes) {
    projectDuration = Math.max(projectDuration, eventEe[node.id] ?? 0);
  }
  for (const node of graph.nodes) {
    eventLe[node.id] = projectDuration;
  }

  for (let i = topoOrder.length - 1; i >= 0; i -= 1) {
    const u = topoOrder[i];
    if (u === undefined) continue;
    const neighbors = adj.get(u) ?? [];
    for (const neighbor of neighbors) {
      const candidate = (eventLe[neighbor.to] ?? projectDuration) - neighbor.weight;
      if (candidate < (eventLe[u] ?? projectDuration)) {
        eventLe[u] = candidate;
      }
      recorder.push({
        currentNodeId: u,
        visitedNodeIds: topoOrder,
        activeEdgeId: neighbor.edgeId,
        treeEdgeIds: [],
        distances,
        predecessors,
        structureItems: buildAoeEventItems(graph, eventEe, eventLe),
        aoeMetrics: makeAoeMetrics(eventEe, eventLe, [], projectDuration, [], [], false),
        messageKey: 'stepAoeBackward',
        messageParams: {
          node: labelMap.get(u) ?? u,
          le: eventLe[u] ?? projectDuration,
        },
      });
    }
  }

  const activities = buildAoeActivities(graph, eventEe, eventLe);
  const criticalEdgeIds = activities.filter((a) => a.isCritical).map((a) => a.edgeId);
  const criticalNodeIds = graph.nodes
    .filter((node) => (eventEe[node.id] ?? 0) === (eventLe[node.id] ?? 0))
    .map((node) => node.id);

  recorder.push({
    currentNodeId: null,
    visitedNodeIds: criticalNodeIds,
    activeEdgeId: null,
    treeEdgeIds: criticalEdgeIds,
    distances,
    predecessors,
    structureItems: buildAoeEventItems(graph, eventEe, eventLe),
    aoeMetrics: makeAoeMetrics(eventEe, eventLe, activities, projectDuration, criticalEdgeIds, criticalNodeIds, false),
    messageKey: 'stepAoeCritical',
    messageParams: { duration: projectDuration, criticalEdges: criticalEdgeIds.length },
  });

  return recorder.steps;
}
