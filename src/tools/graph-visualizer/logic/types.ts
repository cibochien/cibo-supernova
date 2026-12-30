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

export type GraphAlgorithmId =
  | 'bfs'
  | 'dfs'
  | 'dijkstra'
  | 'prim'
  | 'kruskal'
  | 'sollin'
  | 'aov-topo'
  | 'aoe-cpm'
  | 'connectivity';

export type GraphPresetId =
  | 'undirected-connected'
  | 'directed-weighted'
  | 'disconnected'
  | 'negative-weight'
  | 'horowitz-mst'
  | 'horowitz-dijkstra'
  | 'horowitz-aov'
  | 'horowitz-aoe';

export type GraphStructureKind =
  | 'queue'
  | 'stack'
  | 'min-heap'
  | 'union-find'
  | 'in-degree'
  | 'aoe-events'
  | 'component-groups';

export interface GraphStructureItem {
  readonly nodeId: string;
  readonly label: string;
  readonly priority?: number;
}

export type GraphStepMessageKey =
  | 'stepInit'
  | 'stepPop'
  | 'stepSkipVisited'
  | 'stepDiscover'
  | 'stepRelax'
  | 'stepNoRelax'
  | 'stepMstPickEdge'
  | 'stepMstSkipCycle'
  | 'stepSollinRound'
  | 'stepAovPop'
  | 'stepAovCycle'
  | 'stepAoeForward'
  | 'stepAoeBackward'
  | 'stepAoeCritical'
  | 'stepComponentFound'
  | 'stepDone';

export interface DagStepMeta {
  readonly inDegrees: Readonly<Record<string, number>>;
  readonly topoOrder: readonly string[];
  readonly hasMultipleOrders: boolean;
  readonly cycleDetected: boolean;
  readonly cycleNodeIds: readonly string[];
  readonly predecessorsMap: Readonly<Record<string, readonly string[]>>;
  readonly successorsMap: Readonly<Record<string, readonly string[]>>;
}

export interface AoeActivityMetric {
  readonly edgeId: string;
  readonly from: string;
  readonly to: string;
  readonly duration: number;
  readonly est: number;
  readonly eft: number;
  readonly lst: number;
  readonly lft: number;
  readonly slack: number;
  readonly isCritical: boolean;
}

export interface AoeStepMetrics {
  readonly eventEe: Readonly<Record<string, number>>;
  readonly eventLe: Readonly<Record<string, number>>;
  readonly activities: readonly AoeActivityMetric[];
  readonly projectDuration: number | null;
  readonly criticalEdgeIds: readonly string[];
  readonly criticalNodeIds: readonly string[];
  readonly cycleDetected: boolean;
}

export type ConnectivityType =
  | 'connected'
  | 'disconnected'
  | 'strongly-connected'
  | 'weakly-connected';

export interface NodeDegree {
  readonly in: number;
  readonly out: number;
}

export interface ConnectivityMeta {
  readonly mode: 'undirected-cc' | 'directed-scc';
  readonly connectivityType: ConnectivityType;
  readonly components: readonly (readonly string[])[];
  readonly degrees: Readonly<Record<string, NodeDegree>>;
}

export interface GraphStep {
  readonly stepIndex: number;
  readonly algorithm: GraphAlgorithmId;
  readonly currentNodeId: string | null;
  readonly visitedNodeIds: readonly string[];
  readonly activeEdgeId: string | null;
  readonly treeEdgeIds: readonly string[];
  readonly rejectedEdgeIds?: readonly string[];
  readonly distances: Readonly<Record<string, number>>;
  readonly predecessors: Readonly<Record<string, string | null>>;
  readonly structureKind: GraphStructureKind;
  readonly structureItems: readonly GraphStructureItem[];
  readonly mstTotalWeight?: number;
  readonly round?: number;
  readonly componentGroups?: Readonly<Record<string, number>>;
  readonly nodeBadges?: Readonly<Record<string, string>>;
  readonly dagMeta?: DagStepMeta;
  readonly aoeMetrics?: AoeStepMetrics;
  readonly connectivityMeta?: ConnectivityMeta;
  readonly messageKey: GraphStepMessageKey;
  readonly messageParams?: Readonly<Record<string, string | number>>;
}

export type GraphAlgoErrorCode =
  | 'EMPTY_GRAPH'
  | 'START_NODE_NOT_FOUND'
  | 'NEGATIVE_WEIGHT_NOT_SUPPORTED'
  | 'DIRECTED_GRAPH_NOT_SUPPORTED_FOR_MST'
  | 'UNDIRECTED_GRAPH_NOT_SUPPORTED_FOR_DAG';

export interface GraphAlgoError {
  readonly code: GraphAlgoErrorCode;
  readonly detail?: string;
}

export interface AdjacencyEntry {
  readonly edgeId: string;
  readonly to: string;
  readonly weight: number;
}
