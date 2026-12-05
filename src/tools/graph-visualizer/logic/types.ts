export interface GraphNode {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
}

export interface GraphEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly weight: number;
}

export interface GraphModel {
  readonly directed: boolean;
  readonly weighted: boolean;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
}

export type GraphAlgorithmId = 'bfs' | 'dfs' | 'dijkstra' | 'prim' | 'kruskal';

export type GraphPresetId =
  | 'undirected-connected'
  | 'directed-weighted'
  | 'disconnected'
  | 'negative-weight';

export type GraphStructureKind = 'queue' | 'stack' | 'min-heap' | 'union-find';

export interface GraphStructureItem {
  readonly nodeId: string;
  readonly label: string;
  readonly priority?: number;
}

export interface GraphStep {
  readonly stepIndex: number;
  readonly algorithm: GraphAlgorithmId;
  readonly currentNodeId: string | null;
  readonly visitedNodeIds: readonly string[];
  readonly activeEdgeId: string | null;
  readonly treeEdgeIds: readonly string[];
  readonly distances: Readonly<Record<string, number>>;
  readonly predecessors: Readonly<Record<string, string | null>>;
  readonly structureKind: GraphStructureKind;
  readonly structureItems: readonly GraphStructureItem[];
  readonly mstTotalWeight?: number;
  readonly messageKey:
    | 'stepInit'
    | 'stepPop'
    | 'stepSkipVisited'
    | 'stepDiscover'
    | 'stepRelax'
    | 'stepNoRelax'
    | 'stepMstPickEdge'
    | 'stepMstSkipCycle'
    | 'stepDone';
  readonly messageParams?: Readonly<Record<string, string | number>>;
}

export type GraphAlgoErrorCode =
  | 'EMPTY_GRAPH'
  | 'START_NODE_NOT_FOUND'
  | 'NEGATIVE_WEIGHT_NOT_SUPPORTED'
  | 'DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST';

export interface GraphAlgoError {
  readonly code: GraphAlgoErrorCode;
  readonly detail?: string;
}

export interface AdjacencyEntry {
  readonly edgeId: string;
  readonly to: string;
  readonly weight: number;
}
