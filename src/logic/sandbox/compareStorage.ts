import { SANDBOX_BRIDGES } from './registry';
import type {
  AsymptoticNotation,
  BenchmarkOptions,
  BenchmarkResult,
  LogicalMetrics,
  SandboxEngine,
} from './types';

export type StorageShape = 'balanced' | 'right-skewed' | 'sparse';

export interface CompareStorageInput {
  readonly values: readonly number[];
  readonly shape: StorageShape;
}

export interface StorageArraySlot {
  readonly index: number;
  readonly value: number | null;
}

export interface CompareStorageSnapshot {
  readonly shape: StorageShape;
  readonly nodeCount: number;
  readonly height: number;
  readonly visualProtected: boolean;
  readonly visualSlots: readonly StorageArraySlot[];
  readonly arrayMetrics: LogicalMetrics;
  readonly pointerMetrics: LogicalMetrics;
  readonly arrayWasteRatio: number;
  readonly pointerUtilizationRatio: number;
  readonly complexity: {
    readonly arraySpace: AsymptoticNotation;
    readonly pointerSpace: AsymptoticNotation;
  };
}

export interface CompareStorageBenchMetrics {
  readonly height: number;
  readonly allocatedArraySlots: number;
  readonly pointerNodes: number;
  readonly arrayWasteRatio: number;
  readonly visualProtected: boolean;
}

export const MAX_VISUAL_ARRAY_HEIGHT = 6;
const MAX_SAFE_STORAGE_N = 5000;

const STORAGE_COMPLEXITY = {
  arraySpace: {
    bigO: 'O(2^h)',
    bigOmega: 'Ω(n)',
    bigTheta: 'Θ(2^h - 1)',
    note: '以 2i+1 / 2i+2 索引儲存需配置滿二元樹陣列 2^h - 1 格；完全二元樹達下界 Ω(n)，歪斜樹則指數膨脹至 O(2^n)。',
  },
  pointerSpace: {
    bigO: 'O(n)',
    bigOmega: 'Ω(n)',
    bigTheta: 'Θ(n)',
    note: '僅為實際存在的 n 個節點配置記憶體（含左右指標欄位），完全不受樹歪斜程度影響。',
  },
} as const;

interface SimNode {
  readonly value: number;
  readonly arrayIndex: number;
  readonly depth: number;
}

function placeNodesByShape(values: readonly number[], shape: StorageShape): {
  readonly placed: readonly SimNode[];
  readonly height: number;
} {
  if (values.length === 0) return { placed: [], height: 0 };

  if (shape === 'right-skewed') {
    const placed: SimNode[] = [];
    for (let i = 0; i < values.length; i += 1) {
      const v = values[i];
      if (v === undefined) continue;
      // Right child chain: 0 -> 2 -> 6 -> 14 -> 2^(i+1) - 2 (capped only when visual)
      const arrayIndex = i < MAX_VISUAL_ARRAY_HEIGHT ? Math.pow(2, i + 1) - 2 : -1;
      placed.push({ value: v, arrayIndex, depth: i + 1 });
    }
    return { placed, height: values.length };
  }

  if (shape === 'sparse') {
    // Alternating zigzag spine + occasional sibling to illustrate sparse holes
    const placed: SimNode[] = [];
    let curIdx = 0;
    let maxDepth = 0;
    for (let i = 0; i < values.length; i += 1) {
      const v = values[i];
      if (v === undefined) continue;
      const depth = i + 1;
      maxDepth = depth;
      const safeIdx = depth <= MAX_VISUAL_ARRAY_HEIGHT ? curIdx : -1;
      placed.push({ value: v, arrayIndex: safeIdx, depth });
      if (safeIdx >= 0) {
        curIdx = i % 2 === 0 ? curIdx * 2 + 1 : curIdx * 2 + 2;
      }
    }
    return { placed, height: maxDepth };
  }

  // balanced complete binary tree: level-order index 0..n-1
  const placed: SimNode[] = [];
  let maxDepth = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (v === undefined) continue;
    const depth = Math.floor(Math.log2(i + 1)) + 1;
    if (depth > maxDepth) maxDepth = depth;
    placed.push({ value: v, arrayIndex: i, depth });
  }
  return { placed, height: maxDepth };
}

function computeAllocatedSlots(height: number): number {
  if (height <= 0) return 0;
  if (height >= 53) return Number.MAX_SAFE_INTEGER;
  return Math.pow(2, height) - 1;
}

export function simulateCompareStorage(input: CompareStorageInput): CompareStorageSnapshot {
  const { placed, height } = placeNodesByShape(input.values, input.shape);
  const nodeCount = placed.length;
  const allocatedSlots = computeAllocatedSlots(height);
  const visualProtected = height > MAX_VISUAL_ARRAY_HEIGHT;

  const visualSlots: StorageArraySlot[] = [];
  if (!visualProtected && allocatedSlots > 0) {
    const map = new Map<number, number>();
    for (const item of placed) {
      if (item.arrayIndex >= 0) map.set(item.arrayIndex, item.value);
    }
    for (let i = 0; i < allocatedSlots; i += 1) {
      visualSlots.push({ index: i, value: map.get(i) ?? null });
    }
  }

  const arrayWasteRatio =
    allocatedSlots > 0 ? Math.max(0, (allocatedSlots - nodeCount) / allocatedSlots) : 0;

  return {
    shape: input.shape,
    nodeCount,
    height,
    visualProtected,
    visualSlots,
    arrayMetrics: {
      comparisons: 0,
      visitedNodes: nodeCount,
      rotations: 0,
      allocatedSlots,
      usedSlots: nodeCount,
    },
    pointerMetrics: {
      comparisons: 0,
      visitedNodes: nodeCount,
      rotations: 0,
      allocatedSlots: nodeCount,
      usedSlots: nodeCount,
    },
    arrayWasteRatio,
    pointerUtilizationRatio: nodeCount > 0 ? 1 : 0,
    complexity: STORAGE_COMPLEXITY,
  };
}

export function benchmarkCompareStorage(
  sampleSize: number,
  options?: BenchmarkOptions & { readonly shape?: StorageShape },
): BenchmarkResult<CompareStorageBenchMetrics> {
  const now = options?.nowFn ?? (() => performance.now());
  const maxN = options?.maxSampleSize ?? MAX_SAFE_STORAGE_N;
  const shape = options?.shape ?? 'right-skewed';
  const startedAt = now();

  if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > maxN) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: Math.max(0, now() - startedAt),
      reason: `樣本數 ${sampleSize} 超出安全上限（1..${maxN}），已熔斷。`,
    };
  }

  const values: number[] = [];
  for (let i = 1; i <= sampleSize; i += 1) values.push(i);
  const snap = simulateCompareStorage({ values, shape });

  return {
    status: 'completed',
    sampleSize,
    elapsedMs: Math.max(0, now() - startedAt),
    metrics: {
      height: snap.height,
      allocatedArraySlots: snap.arrayMetrics.allocatedSlots,
      pointerNodes: snap.pointerMetrics.allocatedSlots,
      arrayWasteRatio: snap.arrayWasteRatio,
      visualProtected: snap.visualProtected,
    },
  };
}

export const compareStorageEngine: SandboxEngine<
  CompareStorageInput,
  CompareStorageSnapshot,
  CompareStorageBenchMetrics
> = {
  id: 'compare-storage',
  binaryTreeBridge: SANDBOX_BRIDGES['compare-storage'],
  simulate: simulateCompareStorage,
  benchmark: benchmarkCompareStorage,
};
