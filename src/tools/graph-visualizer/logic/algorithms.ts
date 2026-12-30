import { err, ok } from '../../../shell/result';
import type { Result } from '../../../shell/result';
import { runConnectivity } from './algos/connectivity';
import { runAoeCpm, runAovTopo } from './algos/dag';
import { runKruskal, runPrim, runSollin } from './algos/mst';
import { runDijkstra } from './algos/shortestPath';
import { runBfs, runDfs } from './algos/traversal';
import type { GraphAlgoError, GraphAlgorithmId, GraphModel, GraphStep } from './types';

export function algorithmRequiresStartNode(algorithm: GraphAlgorithmId): boolean {
  return (
    algorithm === 'bfs' ||
    algorithm === 'dfs' ||
    algorithm === 'dijkstra' ||
    algorithm === 'prim'
  );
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

  if (algorithmRequiresStartNode(algorithm)) {
    const hasStart = graph.nodes.some((node) => node.id === startNodeId);
    if (!hasStart) {
      return err({ code: 'START_NODE_NOT_FOUND', detail: startNodeId });
    }
  }

  if ((algorithm === 'prim' || algorithm === 'kruskal' || algorithm === 'sollin') && graph.directed) {
    return err({ code: 'DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST' });
  }

  if ((algorithm === 'aov-topo' || algorithm === 'aoe-cpm') && !graph.directed) {
    return err({ code: 'UNDIRECTED_GRAPH_NOT_SUPPORTED_FOR_DAG' });
  }

  if ((algorithm === 'dijkstra' || algorithm === 'aoe-cpm') && graph.weighted) {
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
    case 'sollin':
      return ok(runSollin(graph));
    case 'aov-topo':
      return ok(runAovTopo(graph));
    case 'aoe-cpm':
      return ok(runAoeCpm(graph));
    case 'connectivity':
      return ok(runConnectivity(graph));
  }
}
