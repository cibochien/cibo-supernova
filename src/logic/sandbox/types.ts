export type SandboxModuleId =
  | 'compare-structures'
  | 'compare-storage'
  | 'sim-huffman'
  | 'sim-leaderboard'
  | 'sim-autocomplete';

export type BenchmarkStatus = 'idle' | 'running' | 'completed' | 'aborted';

export type BinaryTreeRelationType =
  | 'core-binary-tree'
  | 'storage-representation'
  | 'multiway-extension';

export interface BinaryTreeBridge {
  readonly relationType: BinaryTreeRelationType;
  readonly badgeLabel: string;
  readonly badgeLabelEn: string;
  readonly oneLineHook: string;
  readonly oneLineHookEn: string;
  readonly mappingRule: string;
  readonly mappingRuleEn: string;
}

export interface AsymptoticNotation {
  readonly bigO: string;
  readonly bigOmega: string;
  readonly bigTheta: string;
  readonly note: string;
}

export interface LogicalMetrics {
  readonly comparisons: number;
  readonly visitedNodes: number;
  readonly rotations: number;
  readonly allocatedSlots: number;
  readonly usedSlots: number;
}

export interface BenchmarkOptions {
  readonly timeBudgetMs?: number;
  readonly maxSampleSize?: number;
  readonly nowFn?: () => number;
}

export type BenchmarkResult<TMetrics> =
  | {
      readonly status: 'completed';
      readonly sampleSize: number;
      readonly elapsedMs: number;
      readonly metrics: TMetrics;
    }
  | {
      readonly status: 'aborted';
      readonly sampleSize: number;
      readonly elapsedMs: number;
      readonly reason: string;
    };

export interface SandboxEngine<TInput, TSnapshot, TBenchMetrics = LogicalMetrics> {
  readonly id: SandboxModuleId;
  readonly binaryTreeBridge: BinaryTreeBridge;
  readonly simulate: (input: TInput) => TSnapshot;
  readonly benchmark: (
    sampleSize: number,
    options?: BenchmarkOptions,
  ) => BenchmarkResult<TBenchMetrics>;
}

export interface SandboxRegistryEntry {
  readonly id: SandboxModuleId;
  readonly phase: 1 | 2;
  readonly ready: boolean;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly subtitleZh: string;
  readonly subtitleEn: string;
  readonly binaryTreeBridge: BinaryTreeBridge;
}
