import { err, ok } from '../../../shell/result';
import type { Result } from '../../../shell/result';
import { runKruskal, runPrim } from './algos/mst';
import { runDijkstra } from './algos/shortestPath';
import { runBfs, runDfs } from './algos/traversal';
import type { GraphAlgoError, GraphAlgorithmId, GraphModel, GraphStep } from './types';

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
