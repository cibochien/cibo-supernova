import {
  avlNodeHeight,
  insertAvlIterative,
  insertBstIterative,
  searchArrayLinear,
  searchTreeIterative,
  type AvlNode,
  type BstNode,
} from './iterativeTrees';
import { SANDBOX_BRIDGES } from './registry';
import type {
  AsymptoticNotation,
  BenchmarkOptions,
  BenchmarkResult,
  LogicalMetrics,
  SandboxEngine,
} from './types';

export type SequencePattern = 'ascending' | 'random' | 'balanced';

export interface CompareStructuresInput {
  readonly values: readonly number[];
  readonly searchTarget: number;
}

export interface StructureSnapshot {
  readonly kind: 'array' | 'bst' | 'avl';
  readonly labelZh: string;
  readonly labelEn: string;
  readonly height: number;
  readonly found: boolean;
  readonly insertMetrics: LogicalMetrics;
  readonly searchMetrics: LogicalMetrics;
  readonly searchSteps: readonly number[];
  readonly complexity: {
    readonly insert: AsymptoticNotation;
    readonly search: AsymptoticNotation;
    readonly space: AsymptoticNotation;
  };
}

export interface CompareStructuresSnapshot {
  readonly sampleSize: number;
  readonly searchTarget: number;
  readonly structures: readonly [StructureSnapshot, StructureSnapshot, StructureSnapshot];
}

export interface StructureBenchItem {
  readonly kind: 'array' | 'bst' | 'avl';
  readonly height: number;
  readonly insertMs: number;
  readonly searchMs: number;
  readonly insertComparisons: number;
  readonly searchComparisons: number;
  readonly rotations: number;
}

export interface CompareStructuresBenchMetrics {
  readonly pattern: SequencePattern;
  readonly target: number;
  readonly items: readonly [StructureBenchItem, StructureBenchItem, StructureBenchItem];
}

export const MAX_SAFE_BENCHMARK_N = 5000;
export const DEFAULT_TIME_BUDGET_MS = 500;

const ARRAY_COMPLEXITY = {
  insert: {
    bigO: 'O(1)',
    bigOmega: 'Ω(1)',
    bigTheta: 'Θ(1)',
    note: '尾端追加攤還緊確 Θ(1)（不含擴容搬移尖峰 O(n)）。',
  },
  search: {
    bigO: 'O(n)',
    bigOmega: 'Ω(1)',
    bigTheta: '無單一 Θ（依目標位置）',
    note: '未排序線性掃描：上界 O(n)（未命中或位於尾端），下界 Ω(1)（首筆即命中）。',
  },
  space: {
    bigO: 'O(n)',
    bigOmega: 'Ω(n)',
    bigTheta: 'Θ(n)',
    note: '連續陣列緊密儲存 n 筆資料。',
  },
} as const;

const BST_COMPLEXITY = {
  insert: {
    bigO: 'O(n)',
    bigOmega: 'Ω(1)',
    bigTheta: 'Θ(h)',
    note: '緊確界為樹高 Θ(h)；遞增輸入退化成鏈結串列時達上界 O(n)，空樹插入為下界 Ω(1)。',
  },
  search: {
    bigO: 'O(n)',
    bigOmega: 'Ω(1)',
    bigTheta: '無單一 Θ（取決於樹高 h 與位置）',
    note: '命中根節點為 Ω(1)；退化歪斜樹查尾端或未命中達 O(n)。',
  },
  space: {
    bigO: 'O(n)',
    bigOmega: 'Ω(n)',
    bigTheta: 'Θ(n)',
    note: '迭代實作額外堆疊 O(1)，節點本體 Θ(n)。',
  },
} as const;

const AVL_COMPLEXITY = {
  insert: {
    bigO: 'O(log n)',
    bigOmega: 'Ω(1)',
    bigTheta: 'Θ(log n)（一般葉端插入）',
    note: '嚴格維持 |BF| ≤ 1，樹高恆滿足 h ≤ 1.44 log2(n + 2)，插入與旋轉重平衡上界 O(log n)。',
  },
  search: {
    bigO: 'O(log n)',
    bigOmega: 'Ω(1)',
    bigTheta: '無單一 Θ（根 Ω(1)、葉 O(log n)）',
    note: '任何輸入順序皆免於退化，搜尋上界嚴格鎖死於 O(log n)。',
  },
  space: {
    bigO: 'O(n)',
    bigOmega: 'Ω(n)',
    bigTheta: 'Θ(n)',
    note: '每個節點額外儲存整數高度，總空間 Θ(n)。',
  },
} as const;

export function generateSequence(size: number, pattern: SequencePattern): readonly number[] {
  const n = Math.max(0, Math.floor(size));
  const out: number[] = [];
  if (pattern === 'ascending') {
    for (let i = 1; i <= n; i += 1) out.push(i);
    return out;
  }
  if (pattern === 'balanced') {
    const queue: Array<readonly [number, number]> = n > 0 ? [[1, n]] : [];
    let head = 0;
    while (head < queue.length) {
      const range = queue[head];
      head += 1;
      if (!range) continue;
      const [lo, hi] = range;
      if (lo > hi) continue;
      const mid = (lo + hi) >> 1;
      out.push(mid);
      if (lo <= mid - 1) queue.push([lo, mid - 1]);
      if (mid + 1 <= hi) queue.push([mid + 1, hi]);
    }
    return out;
  }
  // Deterministic LCG shuffle so benchmarks are reproducible
  for (let i = 1; i <= n; i += 1) out.push(i);
  let seed = 0x5f3759df;
  for (let i = n - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = out[i];
    const swap = out[j];
    if (tmp !== undefined && swap !== undefined) {
      out[i] = swap;
      out[j] = tmp;
    }
  }
  return out;
}

function simulateCompareStructures(input: CompareStructuresInput): CompareStructuresSnapshot {
  const arr: number[] = [];
  let bstRoot: BstNode | null = null;
  let bstHeight = 0;
  let bstInsertCmp = 0;
  let bstInsertVisited = 0;

  let avlRoot: AvlNode | null = null;
  let avlInsertCmp = 0;
  let avlInsertVisited = 0;
  let avlRotations = 0;

  for (const val of input.values) {
    arr.push(val);
    const bstRes = insertBstIterative(bstRoot, val);
    bstRoot = bstRes.root;
    if (bstRes.depth > bstHeight) bstHeight = bstRes.depth;
    bstInsertCmp += bstRes.comparisons;
    bstInsertVisited += bstRes.visited;

    const avlRes = insertAvlIterative(avlRoot, val);
    avlRoot = avlRes.root;
    avlInsertCmp += avlRes.comparisons;
    avlInsertVisited += avlRes.visited;
    avlRotations += avlRes.rotations;
  }

  const arrSearch = searchArrayLinear(arr, input.searchTarget, true);
  const bstSearch = searchTreeIterative(bstRoot, input.searchTarget, true);
  const avlSearch = searchTreeIterative(avlRoot, input.searchTarget, true);
  const n = arr.length;

  return {
    sampleSize: n,
    searchTarget: input.searchTarget,
    structures: [
      {
        kind: 'array',
        labelZh: 'Array（線性陣列）',
        labelEn: 'Array (Linear)',
        height: n > 0 ? 1 : 0,
        found: arrSearch.found,
        insertMetrics: { comparisons: 0, visitedNodes: n, rotations: 0, allocatedSlots: n, usedSlots: n },
        searchMetrics: { comparisons: arrSearch.comparisons, visitedNodes: arrSearch.comparisons, rotations: 0, allocatedSlots: n, usedSlots: n },
        searchSteps: arrSearch.steps,
        complexity: ARRAY_COMPLEXITY,
      },
      {
        kind: 'bst',
        labelZh: '未平衡 BST',
        labelEn: 'Unbalanced BST',
        height: bstHeight,
        found: bstSearch.found,
        insertMetrics: { comparisons: bstInsertCmp, visitedNodes: bstInsertVisited, rotations: 0, allocatedSlots: n, usedSlots: n },
        searchMetrics: { comparisons: bstSearch.comparisons, visitedNodes: bstSearch.visited, rotations: 0, allocatedSlots: n, usedSlots: n },
        searchSteps: bstSearch.steps,
        complexity: BST_COMPLEXITY,
      },
      {
        kind: 'avl',
        labelZh: 'AVL Tree（自平衡）',
        labelEn: 'AVL Tree (Balanced)',
        height: avlNodeHeight(avlRoot),
        found: avlSearch.found,
        insertMetrics: { comparisons: avlInsertCmp, visitedNodes: avlInsertVisited, rotations: avlRotations, allocatedSlots: n, usedSlots: n },
        searchMetrics: { comparisons: avlSearch.comparisons, visitedNodes: avlSearch.visited, rotations: 0, allocatedSlots: n, usedSlots: n },
        searchSteps: avlSearch.steps,
        complexity: AVL_COMPLEXITY,
      },
    ],
  };
}

export function benchmarkCompareStructures(
  sampleSize: number,
  options?: BenchmarkOptions & { readonly pattern?: SequencePattern },
): BenchmarkResult<CompareStructuresBenchMetrics> {
  const now = options?.nowFn ?? (() => performance.now());
  const maxN = options?.maxSampleSize ?? MAX_SAFE_BENCHMARK_N;
  const budgetMs = options?.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS;
  const pattern = options?.pattern ?? 'ascending';
  const startedAt = now();

  if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > maxN) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: Math.max(0, now() - startedAt),
      reason: `樣本數 ${sampleSize} 超出安全上限（允許範圍 1..${maxN}），已熔斷保護主執行緒。`,
    };
  }

  const values = generateSequence(sampleSize, pattern);
  const target = sampleSize;

  const tArr0 = now();
  const arr: number[] = [];
  for (const v of values) arr.push(v);
  const tArr1 = now();
  const arrSearch = searchArrayLinear(arr, target, false);
  const tArr2 = now();

  const tBst0 = now();
  let bstRoot: BstNode | null = null;
  let bstHeight = 0;
  let bstInsertCmp = 0;
  for (let i = 0; i < values.length; i += 1) {
    if ((i & 255) === 0 && now() - startedAt > budgetMs) {
      return {
        status: 'aborted',
        sampleSize,
        elapsedMs: now() - startedAt,
        reason: `壓測耗時超過安全預算 ${budgetMs}ms，已於 BST 插入第 ${i} 筆熔斷。`,
      };
    }
    const v = values[i];
    if (v === undefined) continue;
    const res = insertBstIterative(bstRoot, v);
    bstRoot = res.root;
    if (res.depth > bstHeight) bstHeight = res.depth;
    bstInsertCmp += res.comparisons;
  }
  const tBst1 = now();
  const bstSearch = searchTreeIterative(bstRoot, target, false);
  const tBst2 = now();

  if (now() - startedAt > budgetMs) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: now() - startedAt,
      reason: `壓測耗時超過安全預算 ${budgetMs}ms，已於 AVL 階段前熔斷。`,
    };
  }

  const tAvl0 = now();
  let avlRoot: AvlNode | null = null;
  let avlInsertCmp = 0;
  let avlRotations = 0;
  for (let i = 0; i < values.length; i += 1) {
    if ((i & 255) === 0 && now() - startedAt > budgetMs) {
      return {
        status: 'aborted',
        sampleSize,
        elapsedMs: now() - startedAt,
        reason: `壓測耗時超過安全預算 ${budgetMs}ms，已於 AVL 插入第 ${i} 筆熔斷。`,
      };
    }
    const v = values[i];
    if (v === undefined) continue;
    const res = insertAvlIterative(avlRoot, v);
    avlRoot = res.root;
    avlInsertCmp += res.comparisons;
    avlRotations += res.rotations;
  }
  const tAvl1 = now();
  const avlSearch = searchTreeIterative(avlRoot, target, false);
  const tAvl2 = now();

  return {
    status: 'completed',
    sampleSize,
    elapsedMs: Math.max(0, tAvl2 - startedAt),
    metrics: {
      pattern,
      target,
      items: [
        {
          kind: 'array',
          height: 1,
          insertMs: Math.max(0, tArr1 - tArr0),
          searchMs: Math.max(0, tArr2 - tArr1),
          insertComparisons: 0,
          searchComparisons: arrSearch.comparisons,
          rotations: 0,
        },
        {
          kind: 'bst',
          height: bstHeight,
          insertMs: Math.max(0, tBst1 - tBst0),
          searchMs: Math.max(0, tBst2 - tBst1),
          insertComparisons: bstInsertCmp,
          searchComparisons: bstSearch.comparisons,
          rotations: 0,
        },
        {
          kind: 'avl',
          height: avlNodeHeight(avlRoot),
          insertMs: Math.max(0, tAvl1 - tAvl0),
          searchMs: Math.max(0, tAvl2 - tAvl1),
          insertComparisons: avlInsertCmp,
          searchComparisons: avlSearch.comparisons,
          rotations: avlRotations,
        },
      ],
    },
  };
}

export const compareStructuresEngine: SandboxEngine<
  CompareStructuresInput,
  CompareStructuresSnapshot,
  CompareStructuresBenchMetrics
> = {
  id: 'compare-structures',
  binaryTreeBridge: SANDBOX_BRIDGES['compare-structures'],
  simulate: simulateCompareStructures,
  benchmark: benchmarkCompareStructures,
};
