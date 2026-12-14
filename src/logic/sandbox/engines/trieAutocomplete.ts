import { SANDBOX_BRIDGES } from '../registry';
import type {
  AsymptoticNotation,
  BenchmarkOptions,
  BenchmarkResult,
  SandboxEngine,
} from '../types';

export interface AutocompleteInput {
  readonly dictionary: readonly string[];
  readonly prefix: string;
  readonly maxResults?: number;
}

export interface TrieBranchSummary {
  readonly visibleKeys: readonly string[];
  readonly overflowCount: number;
}

export interface AutocompleteSnapshot {
  readonly prefix: string;
  readonly prefixLength: number;
  readonly matchedPath: readonly string[];
  readonly branchSummary: TrieBranchSummary;
  readonly candidates: readonly string[];
  readonly triePrefixComparisons: number;
  readonly arrayCharComparisons: number;
  readonly dictionarySize: number;
  readonly trieNodeCount: number;
  readonly estimatedTrieBytes: number;
  readonly estimatedArrayBytes: number;
  readonly complexity: {
    readonly trie: AsymptoticNotation;
    readonly array: AsymptoticNotation;
  };
}

export interface AutocompleteBenchMetrics {
  readonly prefix: string;
  readonly trieMs: number;
  readonly arrayMs: number;
  readonly trieComparisons: number;
  readonly arrayComparisons: number;
  readonly trieNodeCount: number;
  readonly estimatedTrieBytes: number;
  readonly estimatedArrayBytes: number;
  readonly candidateCount: number;
}

interface TrieNode {
  readonly children: Map<string, TrieNode>;
  readonly words: string[];
}

export const DEFAULT_MAX_AUTOCOMPLETE_RESULTS = 20;
export const MAX_VISIBLE_TRIE_BRANCHES = 8;
export const MAX_SAFE_TRIE_BENCH_N = 20000;
const DEFAULT_TIME_BUDGET_MS = 500;
const ESTIMATED_BYTES_PER_TRIE_NODE = 96;
const ESTIMATED_BYTES_PER_ARRAY_ENTRY = 40;

export const DEFAULT_AUTOCOMPLETE_WORDS: readonly string[] = [
  'algorithm',
  'avl-tree',
  'array',
  'binary-search',
  'binary-tree',
  'bfs',
  'bst',
  'dfs',
  'dijkstra',
  'graph',
  'heap',
  'huffman',
  'linked-list',
  'prim',
  'kruskal',
  'trie',
  'tree-traversal',
  '資料結構',
  '演算法',
  '二元樹',
  '二元搜尋樹',
  '平衡樹',
  '🐋supernova',
  '🐋whale',
];

const AUTOCOMPLETE_COMPLEXITY = {
  trie: {
    bigO: 'O(L + k)',
    bigOmega: 'Ω(1)',
    bigTheta: 'Θ(L)（前綴定位階段；空間 O(Σ|word|)）',
    note: 'L 為前綴碼點數、k 為輸出上限（最多 20 筆）；以節點 Map 空間換取與詞數 N 無關的定位時間。',
  },
  array: {
    bigO: 'O(L log N + k)',
    bigOmega: 'Ω(L)',
    bigTheta: 'Θ(L log N)（排序陣列二分搜尋前綴；空間 Θ(N)）',
    note: '排序陣列空間精簡（無額外指標節點），但每次查詢需二分比較 log N 次字串前綴。',
  },
} as const;

function createTrieNode(): TrieNode {
  return { children: new Map(), words: [] };
}

function buildTrie(words: readonly string[]): { readonly root: TrieNode; readonly nodeCount: number } {
  const root = createTrieNode();
  let nodeCount = 1;
  const seen = new Set<string>();

  for (const word of words) {
    if (seen.has(word)) continue;
    seen.add(word);
    const chars = Array.from(word.toLowerCase());
    let cur = root;
    for (const ch of chars) {
      let next = cur.children.get(ch);
      if (!next) {
        next = createTrieNode();
        cur.children.set(ch, next);
        nodeCount += 1;
      }
      cur = next;
    }
    cur.words.push(word);
  }
  return { root, nodeCount };
}

function collectCandidatesIterative(start: TrieNode, limit: number): readonly string[] {
  const results: string[] = [];
  if (limit <= 0) return results;
  const stack: TrieNode[] = [start];

  while (stack.length > 0 && results.length < limit) {
    const node = stack.pop();
    if (!node) continue;
    for (const w of node.words) {
      results.push(w);
      if (results.length >= limit) return results;
    }
    const keys = Array.from(node.children.keys()).sort();
    for (let i = keys.length - 1; i >= 0; i -= 1) {
      const key = keys[i];
      if (key === undefined) continue;
      const child = node.children.get(key);
      if (child) stack.push(child);
    }
  }
  return results;
}

function summarizeBranches(node: TrieNode | undefined): TrieBranchSummary {
  if (!node) return { visibleKeys: [], overflowCount: 0 };
  const keys = Array.from(node.children.keys()).sort();
  if (keys.length <= MAX_VISIBLE_TRIE_BRANCHES) {
    return { visibleKeys: keys, overflowCount: 0 };
  }
  return {
    visibleKeys: keys.slice(0, MAX_VISIBLE_TRIE_BRANCHES),
    overflowCount: keys.length - MAX_VISIBLE_TRIE_BRANCHES,
  };
}

function queryTrie(
  root: TrieNode,
  prefix: string,
  limit: number,
): {
  readonly path: readonly string[];
  readonly branchSummary: TrieBranchSummary;
  readonly comparisons: number;
  readonly candidates: readonly string[];
} {
  const chars = Array.from(prefix.toLowerCase());
  const path: string[] = [];
  let cur: TrieNode | undefined = root;
  let comparisons = 0;

  for (const ch of chars) {
    comparisons += 1;
    cur = cur?.children.get(ch);
    if (!cur) {
      return { path, branchSummary: { visibleKeys: [], overflowCount: 0 }, comparisons, candidates: [] };
    }
    path.push(ch);
  }

  return {
    path,
    branchSummary: summarizeBranches(cur),
    comparisons,
    candidates: cur ? collectCandidatesIterative(cur, limit) : [],
  };
}

function prepareSortedDictionary(dictionary: readonly string[]): readonly { readonly raw: string; readonly lower: string }[] {
  const seen = new Set<string>();
  const unique: Array<{ readonly raw: string; readonly lower: string }> = [];
  for (const word of dictionary) {
    if (seen.has(word)) continue;
    seen.add(word);
    unique.push({ raw: word, lower: word.toLowerCase() });
  }
  unique.sort((a, b) => (a.lower < b.lower ? -1 : a.lower > b.lower ? 1 : 0));
  return unique;
}

function querySortedArrayBinarySearch(
  sorted: readonly { readonly raw: string; readonly lower: string }[],
  prefix: string,
  limit: number,
): { readonly comparisons: number; readonly candidates: readonly string[] } {
  const norm = prefix.toLowerCase();
  if (limit <= 0 || sorted.length === 0) return { comparisons: 0, candidates: [] };

  let lo = 0;
  let hi = sorted.length;
  let comparisons = 0;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    comparisons += 1;
    const item = sorted[mid];
    if (item && item.lower < norm) lo = mid + 1;
    else hi = mid;
  }

  const candidates: string[] = [];
  for (let i = lo; i < sorted.length && candidates.length < limit; i += 1) {
    const item = sorted[i];
    if (!item) break;
    comparisons += 1;
    if (norm.length === 0 || item.lower.startsWith(norm)) {
      candidates.push(item.raw);
    } else {
      break;
    }
  }
  return { comparisons, candidates };
}

export function simulateAutocomplete(input: AutocompleteInput): AutocompleteSnapshot {
  const limit = Math.max(0, input.maxResults ?? DEFAULT_MAX_AUTOCOMPLETE_RESULTS);
  const { root, nodeCount } = buildTrie(input.dictionary);
  const sorted = prepareSortedDictionary(input.dictionary);
  const trieRes = queryTrie(root, input.prefix, limit);
  const arrRes = querySortedArrayBinarySearch(sorted, input.prefix, limit);

  return {
    prefix: input.prefix,
    prefixLength: Array.from(input.prefix).length,
    matchedPath: trieRes.path,
    branchSummary: trieRes.branchSummary,
    candidates: trieRes.candidates,
    triePrefixComparisons: trieRes.comparisons,
    arrayCharComparisons: arrRes.comparisons,
    dictionarySize: sorted.length,
    trieNodeCount: nodeCount,
    estimatedTrieBytes: nodeCount * ESTIMATED_BYTES_PER_TRIE_NODE,
    estimatedArrayBytes: sorted.length * ESTIMATED_BYTES_PER_ARRAY_ENTRY,
    complexity: AUTOCOMPLETE_COMPLEXITY,
  };
}

export function benchmarkAutocomplete(
  sampleSize: number,
  options?: BenchmarkOptions & { readonly prefix?: string },
): BenchmarkResult<AutocompleteBenchMetrics> {
  const now = options?.nowFn ?? (() => performance.now());
  const maxN = options?.maxSampleSize ?? MAX_SAFE_TRIE_BENCH_N;
  const budgetMs = options?.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS;
  const prefix = options?.prefix ?? 'algo_12';
  const startedAt = now();

  if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > maxN) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: Math.max(0, now() - startedAt),
      reason: `詞庫規模 ${sampleSize} 超出安全上限（1..${maxN}），已熔斷。`,
    };
  }

  const dict: string[] = [];
  for (let i = 0; i < sampleSize; i += 1) {
    if ((i & 1023) === 0 && now() - startedAt > budgetMs) {
      return {
        status: 'aborted',
        sampleSize,
        elapsedMs: now() - startedAt,
        reason: `壓測超過安全預算 ${budgetMs}ms，已於建置詞庫階段熔斷。`,
      };
    }
    dict.push(i % 5 === 0 ? `algo_${i}` : `node_${i}`);
  }

  const { root, nodeCount } = buildTrie(dict);
  const sorted = prepareSortedDictionary(dict);
  if (now() - startedAt > budgetMs) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: now() - startedAt,
      reason: `壓測超過安全預算 ${budgetMs}ms，已於查詢前熔斷。`,
    };
  }

  const t0 = now();
  const trieRes = queryTrie(root, prefix, DEFAULT_MAX_AUTOCOMPLETE_RESULTS);
  const t1 = now();
  const arrRes = querySortedArrayBinarySearch(sorted, prefix, DEFAULT_MAX_AUTOCOMPLETE_RESULTS);
  const t2 = now();

  return {
    status: 'completed',
    sampleSize,
    elapsedMs: Math.max(0, t2 - startedAt),
    metrics: {
      prefix,
      trieMs: Math.max(0, t1 - t0),
      arrayMs: Math.max(0, t2 - t1),
      trieComparisons: trieRes.comparisons,
      arrayComparisons: arrRes.comparisons,
      trieNodeCount: nodeCount,
      estimatedTrieBytes: nodeCount * ESTIMATED_BYTES_PER_TRIE_NODE,
      estimatedArrayBytes: sorted.length * ESTIMATED_BYTES_PER_ARRAY_ENTRY,
      candidateCount: trieRes.candidates.length,
    },
  };
}

export const autocompleteEngine: SandboxEngine<
  AutocompleteInput,
  AutocompleteSnapshot,
  AutocompleteBenchMetrics
> = {
  id: 'sim-autocomplete',
  binaryTreeBridge: SANDBOX_BRIDGES['sim-autocomplete'],
  simulate: simulateAutocomplete,
  benchmark: benchmarkAutocomplete,
};
