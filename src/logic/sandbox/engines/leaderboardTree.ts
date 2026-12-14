import { SANDBOX_BRIDGES } from '../registry';
import { computeTopKWithBinaryHeap } from './leaderboardHeap';
import type {
  AsymptoticNotation,
  BenchmarkOptions,
  BenchmarkResult,
  SandboxEngine,
} from '../types';

export interface PlayerScore {
  readonly id: string;
  readonly name: string;
  readonly score: number;
}

export interface LeaderboardInput {
  readonly players: readonly PlayerScore[];
  readonly topK: number;
  readonly rangeMin: number;
  readonly rangeMax: number;
}

export interface LeaderboardSnapshot {
  readonly totalPlayers: number;
  readonly topKResult: readonly PlayerScore[];
  readonly rangeResult: readonly PlayerScore[];
  readonly avlTopKSteps: number;
  readonly heapTopKComparisons: number;
  readonly arrayTopKSteps: number;
  readonly avlRangeSteps: number;
  readonly arrayRangeSteps: number;
  readonly avlHeight: number;
  readonly zeroDriftMatched: boolean;
  readonly complexity: {
    readonly heap: AsymptoticNotation;
    readonly avl: AsymptoticNotation;
    readonly array: AsymptoticNotation;
  };
}

export interface LeaderboardBenchMetrics {
  readonly topK: number;
  readonly heapTopKMs: number;
  readonly heapTopKComparisons: number;
  readonly avlBuildAndQueryMs: number;
  readonly arraySortAndQueryMs: number;
  readonly avlQuerySteps: number;
  readonly arrayQuerySteps: number;
  readonly zeroDriftMatched: boolean;
}

interface LbAvlNode {
  readonly player: PlayerScore;
  height: number;
  left: LbAvlNode | null;
  right: LbAvlNode | null;
}

export const MAX_SAFE_LEADERBOARD_BENCH_N = 15000;
const DEFAULT_TIME_BUDGET_MS = 500;

export const DEFAULT_LEADERBOARD_PLAYERS: readonly PlayerScore[] = [
  { id: 'p1', name: 'NovaWhale', score: 980 },
  { id: 'p2', name: 'Cibo', score: 980 },
  { id: 'p3', name: 'Euler', score: 910 },
  { id: 'p4', name: 'Dijkstra', score: 870 },
  { id: 'p5', name: 'Knuth', score: 870 },
  { id: 'p6', name: 'Turing', score: 790 },
  { id: 'p7', name: 'Ada', score: 740 },
  { id: 'p8', name: 'Hopper', score: 660 },
];

export const TIE_STRESS_PLAYERS: readonly PlayerScore[] = [
  { id: 't01', name: 'Alpha', score: 900 },
  { id: 't02', name: 'Bravo', score: 900 },
  { id: 't03', name: 'Charlie', score: 900 },
  { id: 't04', name: 'Delta', score: 900 },
  { id: 't05', name: 'Echo', score: 850 },
  { id: 't06', name: 'Foxtrot', score: 850 },
  { id: 't07', name: 'Golf', score: 850 },
  { id: 't08', name: 'Hotel', score: 700 },
  { id: 't09', name: 'India', score: 700 },
  { id: 't10', name: 'Juliet', score: 900 },
];

const LEADERBOARD_COMPLEXITY = {
  heap: {
    bigO: 'O(N log K)',
    bigOmega: 'Ω(N)',
    bigTheta: 'Θ(N log K)（維護容量 K 之 Min-Heap 抓 Top-K）',
    note: 'K << N 時極省比較次數，專攻 Top-K；但無法直接做 [min, max] 區間剪枝查詢。',
  },
  avl: {
    bigO: 'O(log N + K)',
    bigOmega: 'Ω(1)',
    bigTheta: 'Θ(log N + K)（已建平衡樹查詢 Top-K／區間）',
    note: '以 (score desc, id asc) 複合鍵維持平衡樹，支援同分並列且區間查詢可剪枝跳過無關子樹。',
  },
  array: {
    bigO: 'O(N log N)',
    bigOmega: 'Ω(N)',
    bigTheta: 'Θ(N log N)（每次全陣列排序取 Top-K）',
    note: '無序陣列每次查詢 Top-K 需重排全部 N 筆；區間查詢需線性掃描 Θ(N) 再排序。',
  },
} as const;

/** 複合鍵比較：分數高者優先；同分則依 id 字典序穩定並列（回傳 < 0 代表 a 排在 b 前面） */
export function comparePlayerRank(a: PlayerScore, b: PlayerScore): number {
  if (a.score !== b.score) return b.score - a.score;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function lbHeight(node: LbAvlNode | null): number {
  return node ? node.height : 0;
}

function updateLbHeight(node: LbAvlNode): void {
  const lh = lbHeight(node.left);
  const rh = lbHeight(node.right);
  node.height = (lh > rh ? lh : rh) + 1;
}

function rotR(y: LbAvlNode): LbAvlNode {
  const x = y.left;
  if (!x) return y;
  y.left = x.right;
  x.right = y;
  updateLbHeight(y);
  updateLbHeight(x);
  return x;
}

function rotL(x: LbAvlNode): LbAvlNode {
  const y = x.right;
  if (!y) return x;
  x.right = y.left;
  y.left = x;
  updateLbHeight(x);
  updateLbHeight(y);
  return y;
}

function rebalanceLb(node: LbAvlNode): LbAvlNode {
  updateLbHeight(node);
  const bf = lbHeight(node.left) - lbHeight(node.right);
  if (bf > 1 && node.left) {
    if (lbHeight(node.left.left) < lbHeight(node.left.right)) node.left = rotL(node.left);
    return rotR(node);
  }
  if (bf < -1 && node.right) {
    if (lbHeight(node.right.right) < lbHeight(node.right.left)) node.right = rotR(node.right);
    return rotL(node);
  }
  return node;
}

function insertPlayerAvl(root: LbAvlNode | null, player: PlayerScore): LbAvlNode {
  const created: LbAvlNode = { player, height: 1, left: null, right: null };
  if (!root) return created;

  const path: Array<{ readonly node: LbAvlNode; readonly dir: 'L' | 'R' }> = [];
  let cur: LbAvlNode | null = root;
  while (cur) {
    const cmp = comparePlayerRank(player, cur.player);
    if (cmp < 0) {
      path.push({ node: cur, dir: 'L' });
      cur = cur.left;
    } else if (cmp > 0) {
      path.push({ node: cur, dir: 'R' });
      cur = cur.right;
    } else {
      return root;
    }
  }

  let child: LbAvlNode = created;
  for (let i = path.length - 1; i >= 0; i -= 1) {
    const step = path[i];
    if (!step) continue;
    if (step.dir === 'L') step.node.left = child;
    else step.node.right = child;
    child = rebalanceLb(step.node);
  }
  return child;
}

function queryTopKAvl(
  root: LbAvlNode | null,
  k: number,
): { readonly items: readonly PlayerScore[]; readonly steps: number } {
  if (!root || k <= 0) return { items: [], steps: 0 };
  const items: PlayerScore[] = [];
  const stack: LbAvlNode[] = [];
  let cur: LbAvlNode | null = root;
  let steps = 0;

  while ((cur !== null || stack.length > 0) && items.length < k) {
    while (cur !== null) {
      stack.push(cur);
      cur = cur.left;
      steps += 1;
    }
    const popped = stack.pop();
    if (!popped) break;
    items.push(popped.player);
    steps += 1;
    cur = popped.right;
  }
  return { items, steps };
}

function queryRangeAvl(
  root: LbAvlNode | null,
  minScore: number,
  maxScore: number,
): { readonly items: readonly PlayerScore[]; readonly steps: number } {
  if (!root || minScore > maxScore) return { items: [], steps: 0 };
  const items: PlayerScore[] = [];
  const stack: Array<{ readonly node: LbAvlNode; readonly expanded: boolean }> = [
    { node: root, expanded: false },
  ];
  let steps = 0;

  while (stack.length > 0) {
    const entry = stack.pop();
    if (!entry) continue;
    steps += 1;
    const { node, expanded } = entry;
    if (expanded) {
      if (node.player.score >= minScore && node.player.score <= maxScore) {
        items.push(node.player);
      }
      continue;
    }
    // 因樹依分數降序排列：左子樹分數較高，右子樹分數較低
    if (node.right && node.player.score >= minScore) {
      stack.push({ node: node.right, expanded: false });
    }
    stack.push({ node, expanded: true });
    if (node.left && node.player.score <= maxScore) {
      stack.push({ node: node.left, expanded: false });
    }
  }
  return { items, steps };
}

export function simulateLeaderboard(input: LeaderboardInput): LeaderboardSnapshot {
  let root: LbAvlNode | null = null;
  for (const p of input.players) {
    root = insertPlayerAvl(root, p);
  }

  const k = Math.max(0, Math.floor(input.topK));
  const avlTop = queryTopKAvl(root, k);
  const avlRange = queryRangeAvl(root, input.rangeMin, input.rangeMax);
  const heapTop = computeTopKWithBinaryHeap(input.players, k, comparePlayerRank);

  // 陣列基準排序與掃描（Zero-drift 三方交叉驗證）
  let arraySortCmp = 0;
  const sortedArray = [...input.players].sort((a, b) => {
    arraySortCmp += 1;
    return comparePlayerRank(a, b);
  });
  const arrayTop = k > 0 ? sortedArray.slice(0, k) : [];
  const arrayRange =
    input.rangeMin <= input.rangeMax
      ? sortedArray.filter((p) => p.score >= input.rangeMin && p.score <= input.rangeMax)
      : [];

  const zeroDriftMatched =
    avlTop.items.length === arrayTop.length &&
    avlTop.items.every((p, i) => p.id === arrayTop[i]?.id) &&
    heapTop.topKResult.length === arrayTop.length &&
    heapTop.topKResult.every((p, i) => p.id === arrayTop[i]?.id) &&
    avlRange.items.length === arrayRange.length &&
    avlRange.items.every((p, i) => p.id === arrayRange[i]?.id);

  return {
    totalPlayers: input.players.length,
    topKResult: avlTop.items,
    rangeResult: avlRange.items,
    avlTopKSteps: avlTop.steps,
    heapTopKComparisons: heapTop.comparisons,
    arrayTopKSteps: arraySortCmp + input.players.length,
    avlRangeSteps: avlRange.steps,
    arrayRangeSteps: input.players.length + arraySortCmp,
    avlHeight: lbHeight(root),
    zeroDriftMatched,
    complexity: LEADERBOARD_COMPLEXITY,
  };
}

export function benchmarkLeaderboard(
  sampleSize: number,
  options?: BenchmarkOptions & { readonly topK?: number },
): BenchmarkResult<LeaderboardBenchMetrics> {
  const now = options?.nowFn ?? (() => performance.now());
  const maxN = options?.maxSampleSize ?? MAX_SAFE_LEADERBOARD_BENCH_N;
  const budgetMs = options?.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS;
  const topK = options?.topK ?? 10;
  const startedAt = now();

  if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > maxN) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: Math.max(0, now() - startedAt),
      reason: `玩家數 ${sampleSize} 超出安全上限（1..${maxN}），已熔斷。`,
    };
  }

  const players: PlayerScore[] = [];
  let seed = 0x12345678;
  for (let i = 0; i < sampleSize; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    players.push({ id: `p${i}`, name: `Player_${i}`, score: seed % 10000 });
  }

  const t0 = now();
  let root: LbAvlNode | null = null;
  for (let i = 0; i < players.length; i += 1) {
    if ((i & 511) === 0 && now() - startedAt > budgetMs) {
      return {
        status: 'aborted',
        sampleSize,
        elapsedMs: now() - startedAt,
        reason: `壓測超過安全預算 ${budgetMs}ms，已於建樹第 ${i} 筆熔斷。`,
      };
    }
    const p = players[i];
    if (p) root = insertPlayerAvl(root, p);
  }
  const avlTop = queryTopKAvl(root, topK);
  const t1 = now();

  let arrSteps = 0;
  const sorted = [...players].sort((a, b) => {
    arrSteps += 1;
    return comparePlayerRank(a, b);
  });
  const arrTop = sorted.slice(0, topK);
  const t2 = now();
  const heapTop = computeTopKWithBinaryHeap(players, topK, comparePlayerRank);
  const t3 = now();

  const zeroDriftMatched =
    avlTop.items.length === arrTop.length &&
    avlTop.items.every((p, i) => p.id === arrTop[i]?.id) &&
    heapTop.topKResult.length === arrTop.length &&
    heapTop.topKResult.every((p, i) => p.id === arrTop[i]?.id);

  return {
    status: 'completed',
    sampleSize,
    elapsedMs: Math.max(0, t3 - startedAt),
    metrics: {
      topK,
      heapTopKMs: Math.max(0, t3 - t2),
      heapTopKComparisons: heapTop.comparisons,
      avlBuildAndQueryMs: Math.max(0, t1 - t0),
      arraySortAndQueryMs: Math.max(0, t2 - t1),
      avlQuerySteps: avlTop.steps,
      arrayQuerySteps: arrSteps,
      zeroDriftMatched,
    },
  };
}

export const leaderboardEngine: SandboxEngine<
  LeaderboardInput,
  LeaderboardSnapshot,
  LeaderboardBenchMetrics
> = {
  id: 'sim-leaderboard',
  binaryTreeBridge: SANDBOX_BRIDGES['sim-leaderboard'],
  simulate: simulateLeaderboard,
  benchmark: benchmarkLeaderboard,
};
