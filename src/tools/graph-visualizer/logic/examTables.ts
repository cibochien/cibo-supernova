import type { GraphEdge, GraphNode, GraphStep } from './types';

export interface DijkstraActionRow {
  readonly round: number;
  readonly stepIndex: number;
  readonly selectedNodeId: string | null;
  readonly selectedLabel: string;
  readonly settledLabels: readonly string[];
  readonly distances: Readonly<Record<string, number>>;
  readonly updatedNodeIds: readonly string[];
  readonly isActive: boolean;
}

export interface PrimSelectedEdgeRow {
  readonly order: number;
  readonly edgeId: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly weight: number;
  readonly cumulativeWeight: number;
}

export interface PrimCandidateEdgeRow {
  readonly nodeId: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly weight: number;
  readonly isBestNext: boolean;
}

export interface PrimExamTable {
  readonly selectedEdges: readonly PrimSelectedEdgeRow[];
  readonly candidateEdges: readonly PrimCandidateEdgeRow[];
  readonly totalWeight: number;
}

export type KruskalEdgeStatus = 'accepted' | 'rejected' | 'current' | 'pending';

export interface KruskalExamRow {
  readonly rank: number;
  readonly edgeId: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly weight: number;
  readonly status: KruskalEdgeStatus;
}

function buildLabelMap(nodes: readonly Pick<GraphNode, 'id' | 'label'>[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const node of nodes) {
    map.set(node.id, node.label);
  }
  return map;
}

/**
 * 建構 Horowitz 課本「Dijkstra Action of Shortest Path」逐回合距離表。
 * 每一回合對應一個剛確定加入集合 S 的頂點及其完成鬆弛後的 dist[] 快照。
 * 時間複雜度：O(S * V)；空間複雜度：O(R * V)。
 */
export function buildDijkstraActionTable(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  steps: readonly GraphStep[],
  currentStepIndex: number,
): readonly DijkstraActionRow[] {
  if (steps.length === 0 || steps[0]?.algorithm !== 'dijkstra') {
    return [];
  }

  const labelMap = buildLabelMap(nodes);
  const clampedIdx = Math.max(0, Math.min(currentStepIndex, steps.length - 1));
  const rawRows: {
    round: number;
    stepIndex: number;
    selectedNodeId: string | null;
    selectedLabel: string;
    settledLabels: string[];
    distances: Readonly<Record<string, number>>;
    updatedNodeIds: string[];
  }[] = [];

  // Round 0: 初始化狀態
  const initStep = steps[0];
  if (initStep) {
    rawRows.push({
      round: 0,
      stepIndex: initStep.stepIndex,
      selectedNodeId: initStep.currentNodeId,
      selectedLabel: initStep.currentNodeId
        ? (labelMap.get(initStep.currentNodeId) ?? initStep.currentNodeId)
        : '—',
      settledLabels: [],
      distances: initStep.distances,
      updatedNodeIds: initStep.currentNodeId ? [initStep.currentNodeId] : [],
    });
  }

  let roundCounter = 0;
  let i = 1;
  while (i < steps.length) {
    const step = steps[i];
    if (!step) break;
    if (step.messageKey === 'stepPop' && step.currentNodeId) {
      roundCounter += 1;
      const selectedId = step.currentNodeId;
      const prevDistances = rawRows[rawRows.length - 1]?.distances ?? {};
      let lastRelaxStep = step;
      let j = i + 1;
      while (j < steps.length) {
        const nextStep = steps[j];
        if (!nextStep || (nextStep.messageKey !== 'stepRelax' && nextStep.messageKey !== 'stepNoRelax')) {
          break;
        }
        lastRelaxStep = nextStep;
        j += 1;
      }

      const updatedNodeIds: string[] = [];
      for (const node of nodes) {
        const before = prevDistances[node.id] ?? Number.POSITIVE_INFINITY;
        const after = lastRelaxStep.distances[node.id] ?? Number.POSITIVE_INFINITY;
        if (after < before) {
          updatedNodeIds.push(node.id);
        }
      }

      rawRows.push({
        round: roundCounter,
        stepIndex: lastRelaxStep.stepIndex,
        selectedNodeId: selectedId,
        selectedLabel: labelMap.get(selectedId) ?? selectedId,
        settledLabels: lastRelaxStep.visitedNodeIds.map((id) => labelMap.get(id) ?? id),
        distances: lastRelaxStep.distances,
        updatedNodeIds,
      });
      i = j;
    } else {
      i += 1;
    }
  }

  // 只顯示截至目前步驟（含正在進行的回合），並標記最後一筆活躍回合
  let activeRowIndex = 0;
  for (let r = 0; r < rawRows.length; r += 1) {
    const row = rawRows[r];
    if (row && row.stepIndex <= clampedIdx) {
      activeRowIndex = r;
    }
  }
  // 若目前步驟落在下一個回合的 stepPop..stepRelax 之間，也將該回合標為 active
  const nextRow = rawRows[activeRowIndex + 1];
  if (nextRow && clampedIdx > (rawRows[activeRowIndex]?.stepIndex ?? 0) && clampedIdx < nextRow.stepIndex) {
    activeRowIndex += 1;
  }

  return rawRows.map((row, idx) => ({
    ...row,
    isActive: idx === activeRowIndex,
  }));
}

/**
 * 建構 Prim 候選邊與已選取邊考試表。
 * 時間複雜度：O(V + E)；空間複雜度：O(V + E)。
 */
export function buildPrimExamTable(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  edges: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[],
  weighted: boolean,
  step: GraphStep | null,
): PrimExamTable {
  if (!step || step.algorithm !== 'prim') {
    return { selectedEdges: [], candidateEdges: [], totalWeight: 0 };
  }

  const labelMap = buildLabelMap(nodes);
  const edgeById = new Map<string, Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>>();
  for (const edge of edges) {
    edgeById.set(edge.id, edge);
  }

  let cumulative = 0;
  const selectedEdges: PrimSelectedEdgeRow[] = [];
  step.treeEdgeIds.forEach((edgeId, idx) => {
    const edge = edgeById.get(edgeId);
    if (!edge) return;
    const w = weighted ? edge.weight : 1;
    cumulative += w;
    selectedEdges.push({
      order: idx + 1,
      edgeId: edge.id,
      fromLabel: labelMap.get(edge.from) ?? edge.from,
      toLabel: labelMap.get(edge.to) ?? edge.to,
      weight: w,
      cumulativeWeight: cumulative,
    });
  });

  const visitedSet = new Set(step.visitedNodeIds);
  const rawCandidates = step.structureItems
    .filter((item) => !visitedSet.has(item.nodeId) && item.priority !== undefined)
    .map((item) => {
      const predId = step.predecessors[item.nodeId];
      return {
        nodeId: item.nodeId,
        fromLabel: predId ? (labelMap.get(predId) ?? predId) : '—',
        toLabel: labelMap.get(item.nodeId) ?? item.nodeId,
        weight: item.priority ?? 0,
      };
    })
    .sort((a, b) => a.weight - b.weight || a.toLabel.localeCompare(b.toLabel));

  const minWeight = rawCandidates[0]?.weight;
  const candidateEdges: PrimCandidateEdgeRow[] = rawCandidates.map((item, idx) => ({
    ...item,
    isBestNext: idx === 0 && minWeight !== undefined,
  }));

  return {
    selectedEdges,
    candidateEdges,
    totalWeight: step.mstTotalWeight ?? cumulative,
  };
}

/**
 * 建構 Kruskal 排序邊的「藍加（Accepted）／紅拒（Rejected）」考試表。
 * 時間複雜度：O(E log E)；空間複雜度：O(E)。
 */
export function buildKruskalExamTable(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  edges: readonly Pick<GraphEdge, 'id' | 'from' | 'to' | 'weight'>[],
  weighted: boolean,
  step: GraphStep | null,
): readonly KruskalExamRow[] {
  if (!step || step.algorithm !== 'kruskal') {
    return [];
  }

  const labelMap = buildLabelMap(nodes);
  const acceptedSet = new Set(step.treeEdgeIds);
  const rejectedSet = new Set(step.rejectedEdgeIds ?? []);

  const sortedEdges = [...edges]
    .filter((edge) => edge.from !== edge.to)
    .map((edge) => ({
      ...edge,
      effectiveWeight: weighted ? edge.weight : 1,
    }))
    .sort((a, b) => a.effectiveWeight - b.effectiveWeight || a.id.localeCompare(b.id));

  return sortedEdges.map((edge, idx) => {
    let status: KruskalEdgeStatus = 'pending';
    if (acceptedSet.has(edge.id)) {
      status = 'accepted';
    } else if (rejectedSet.has(edge.id)) {
      status = 'rejected';
    } else if (step.activeEdgeId === edge.id) {
      status = 'current';
    }
    return {
      rank: idx + 1,
      edgeId: edge.id,
      fromLabel: labelMap.get(edge.from) ?? edge.from,
      toLabel: labelMap.get(edge.to) ?? edge.to,
      weight: edge.effectiveWeight,
      status,
    };
  });
}
