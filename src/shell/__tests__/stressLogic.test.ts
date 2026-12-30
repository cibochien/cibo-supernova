import { describe, expect, it } from 'vitest';
import { generateGraphSteps } from '../../tools/graph-visualizer/logic/algorithms';
import type { GraphAlgorithmId, GraphModel } from '../../tools/graph-visualizer/logic/types';
import { buildBinaryTreeFromLevelOrder } from '../../tools/tree-visualizer/logic/builder';
import { generateRandomTreeTokens } from '../../tools/tree-visualizer/logic/generator';
import { layoutBinaryTree } from '../../tools/tree-visualizer/logic/layout';
import { computeTraversalSteps } from '../../tools/tree-visualizer/logic/traversal';
import type {
  RandomTreeShape,
  TraversalOrder,
} from '../../tools/tree-visualizer/logic/types';

const SHAPES: readonly RandomTreeShape[] = ['random', 'balanced', 'left-skewed', 'right-skewed'];
const ORDERS: readonly TraversalOrder[] = ['preorder', 'inorder', 'postorder', 'levelorder'];
const TIME_BUDGET_MS = 3000;

function buildRandomGraph(n: number, directed: boolean): GraphModel {
  const nodes = Array.from({ length: n }, (_, i) => ({
    id: `n${i}`,
    label: String(i),
    x: (i % 20) * 40,
    y: Math.floor(i / 20) * 40,
  }));
  const edges: GraphModel['edges'][number][] = [];
  for (let i = 1; i < n; i += 1) {
    edges.push({ id: `t${i}`, from: `n${Math.floor((i - 1) / 2)}`, to: `n${i}`, weight: (i % 9) + 1 });
  }
  for (let i = 0; i < n; i += 1) {
    const j = (i * 7 + 3) % n;
    if (j > i) edges.push({ id: `x${i}`, from: `n${i}`, to: `n${j}`, weight: (i % 5) + 1 });
  }
  return { directed, weighted: true, nodes, edges };
}

describe('stress: large inputs stay fast and never overflow the stack', () => {
  it.each(SHAPES)('tree pipeline handles 5000 nodes (%s) within budget', (shape) => {
    const start = performance.now();
    const tokens = generateRandomTreeTokens({ nodeCount: 5000, shape, seed: 7 });
    const built = buildBinaryTreeFromLevelOrder(tokens);
    expect(built.nodeCount).toBeGreaterThan(0);
    const layout = layoutBinaryTree(built.root);
    expect(layout.nodes.length).toBe(built.nodeCount);
    for (const order of ORDERS) {
      expect(computeTraversalSteps(built.root, order).length).toBe(built.nodeCount);
    }
    expect(performance.now() - start).toBeLessThan(TIME_BUDGET_MS);
  });

  it('every graph algorithm completes on a 400-node graph within budget', () => {
    const undirected = buildRandomGraph(400, false);
    const directedDag = buildRandomGraph(400, true);
    const jobs: ReadonlyArray<readonly [GraphModel, GraphAlgorithmId]> = [
      [undirected, 'bfs'],
      [undirected, 'dfs'],
      [undirected, 'dijkstra'],
      [undirected, 'prim'],
      [undirected, 'kruskal'],
      [undirected, 'sollin'],
      [directedDag, 'aov-topo'],
      [directedDag, 'aoe-cpm'],
    ];
    const start = performance.now();
    for (const [graph, algo] of jobs) {
      const result = generateGraphSteps(graph, algo, 'n0');
      expect(result.ok, `${algo} should not throw or error`).toBe(true);
    }
    expect(performance.now() - start).toBeLessThan(TIME_BUDGET_MS);
  });
});
