import { SANDBOX_BRIDGES } from '../registry';
import { buildHuffmanTreeVisual, type HuffmanTreeVisual } from './huffmanTreeLayout';
import type {
  AsymptoticNotation,
  BenchmarkOptions,
  BenchmarkResult,
  SandboxEngine,
} from '../types';

export interface HuffmanMergeStep {
  readonly step: number;
  readonly leftLabel: string;
  readonly rightLabel: string;
  readonly mergedFreq: number;
}

export interface HuffmanCodeRow {
  readonly char: string;
  readonly freq: number;
  readonly code: string;
  readonly bits: number;
}

export interface HuffmanSnapshot {
  readonly inputLength: number;
  readonly uniqueChars: number;
  readonly codeTable: readonly HuffmanCodeRow[];
  readonly mergeSteps: readonly HuffmanMergeStep[];
  readonly encodedBits: string;
  readonly decodedText: string;
  readonly losslessVerified: boolean;
  readonly fixedAsciiBits: number;
  readonly utf8Bits: number;
  readonly huffmanDataBits: number;
  readonly estimatedHeaderBits: number;
  readonly totalWithHeaderBits: number;
  readonly dataSavingsRatio: number;
  readonly utf8SavingsRatio: number;
  readonly totalSavingsRatio: number;
  readonly treeVisual: HuffmanTreeVisual;
  readonly complexity: {
    readonly build: AsymptoticNotation;
    readonly encodeDecode: AsymptoticNotation;
  };
}

export interface HuffmanBenchMetrics {
  readonly fixedBits: number;
  readonly huffmanDataBits: number;
  readonly totalWithHeaderBits: number;
  readonly encodeMs: number;
  readonly decodeMs: number;
  readonly losslessVerified: boolean;
}

interface HuffNode {
  readonly id: number;
  readonly char: string | null;
  readonly label: string;
  readonly freq: number;
  readonly left: HuffNode | null;
  readonly right: HuffNode | null;
}

export const MAX_SAFE_HUFFMAN_BENCH_N = 50000;
const DEFAULT_TIME_BUDGET_MS = 500;

const HUFFMAN_COMPLEXITY = {
  build: {
    bigO: 'O(N + K log K)',
    bigOmega: 'Ω(N + K)',
    bigTheta: 'Θ(N + K log K)（統計 N 字元＋Min-Heap 合併 K 種字元）',
    note: 'N 為總字元數、K 為相異字元數；每輪從 Min-Heap 取出兩最小頻率節點合併，共合併 K - 1 次。',
  },
  encodeDecode: {
    bigO: 'O(n)',
    bigOmega: 'Ω(n)',
    bigTheta: 'Θ(n)（n 為字元數或位元長度）',
    note: '編碼查表與解碼走樹皆為線性時間；短文本須計入碼表標頭（Header）才反映真實壓縮率。',
  },
} as const;

class HuffMinHeap {
  private readonly items: HuffNode[] = [];

  get size(): number {
    return this.items.length;
  }

  push(node: HuffNode): void {
    this.items.push(node);
    let idx = this.items.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      const cur = this.items[idx];
      const par = this.items[parent];
      if (!cur || !par || this.compare(cur, par) >= 0) break;
      this.items[idx] = par;
      this.items[parent] = cur;
      idx = parent;
    }
  }

  pop(): HuffNode | undefined {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length === 0 || !last) return top;
    this.items[0] = last;
    let idx = 0;
    while (true) {
      const left = idx * 2 + 1;
      const right = left + 1;
      let smallest = idx;
      const sNode = this.items[smallest];
      const lNode = this.items[left];
      const rNode = this.items[right];
      if (lNode && sNode && this.compare(lNode, sNode) < 0) smallest = left;
      const sNode2 = this.items[smallest];
      if (rNode && sNode2 && this.compare(rNode, sNode2) < 0) smallest = right;
      if (smallest === idx) break;
      const cur = this.items[idx];
      const target = this.items[smallest];
      if (!cur || !target) break;
      this.items[idx] = target;
      this.items[smallest] = cur;
      idx = smallest;
    }
    return top;
  }

  private compare(a: HuffNode, b: HuffNode): number {
    return a.freq !== b.freq ? a.freq - b.freq : a.id - b.id;
  }
}

function buildHuffmanTree(chars: readonly string[]): {
  readonly root: HuffNode | null;
  readonly freqMap: ReadonlyMap<string, number>;
  readonly mergeSteps: readonly HuffmanMergeStep[];
} {
  const freqMap = new Map<string, number>();
  for (const ch of chars) {
    freqMap.set(ch, (freqMap.get(ch) ?? 0) + 1);
  }
  if (freqMap.size === 0) return { root: null, freqMap, mergeSteps: [] };

  const heap = new HuffMinHeap();
  let nextId = 1;
  for (const [ch, freq] of freqMap.entries()) {
    heap.push({ id: nextId, char: ch, label: ch === '\n' ? '\\n' : ch, freq, left: null, right: null });
    nextId += 1;
  }

  const mergeSteps: HuffmanMergeStep[] = [];
  let step = 1;
  while (heap.size > 1) {
    const left = heap.pop();
    const right = heap.pop();
    if (!left || !right) break;
    const mergedFreq = left.freq + right.freq;
    const label = `(${left.label}+${right.label})`;
    heap.push({ id: nextId, char: null, label, freq: mergedFreq, left, right });
    nextId += 1;
    mergeSteps.push({ step, leftLabel: left.label, rightLabel: right.label, mergedFreq });
    step += 1;
  }

  return { root: heap.pop() ?? null, freqMap, mergeSteps };
}

function buildCodeMapIterative(root: HuffNode | null): ReadonlyMap<string, string> {
  const codes = new Map<string, string>();
  if (!root) return codes;
  // 單一字元特例（如 "aaaaa"）：強制指派 1-bit 編碼 "0"
  if (root.char !== null) {
    codes.set(root.char, '0');
    return codes;
  }

  const stack: Array<{ readonly node: HuffNode; readonly prefix: string }> = [
    { node: root, prefix: '' },
  ];
  while (stack.length > 0) {
    const entry = stack.pop();
    if (!entry) continue;
    if (entry.node.char !== null) {
      codes.set(entry.node.char, entry.prefix);
      continue;
    }
    if (entry.node.right) stack.push({ node: entry.node.right, prefix: `${entry.prefix}1` });
    if (entry.node.left) stack.push({ node: entry.node.left, prefix: `${entry.prefix}0` });
  }
  return codes;
}

export function encodeWithHuffman(
  chars: readonly string[],
  codeMap: ReadonlyMap<string, string>,
): string {
  const parts: string[] = [];
  for (const ch of chars) {
    const code = codeMap.get(ch);
    if (code) parts.push(code);
  }
  return parts.join('');
}

export function decodeWithHuffman(encodedBits: string, root: HuffNode | null): string {
  if (!root || encodedBits.length === 0) return '';
  if (root.char !== null) {
    return root.char.repeat(encodedBits.length);
  }

  const out: string[] = [];
  let cur: HuffNode = root;
  for (let i = 0; i < encodedBits.length; i += 1) {
    const bit = encodedBits[i];
    const next = bit === '0' ? cur.left : cur.right;
    if (!next) break;
    cur = next;
    if (cur.char !== null) {
      out.push(cur.char);
      cur = root;
    }
  }
  return out.join('');
}

export function simulateHuffman(text: string): HuffmanSnapshot {
  const chars = Array.from(text);
  const { root, freqMap, mergeSteps } = buildHuffmanTree(chars);
  const codeMap = buildCodeMapIterative(root);
  const encodedBits = encodeWithHuffman(chars, codeMap);
  const decodedText = decodeWithHuffman(encodedBits, root);

  const codeTable: HuffmanCodeRow[] = Array.from(codeMap.entries())
    .map(([char, code]) => ({
      char,
      freq: freqMap.get(char) ?? 0,
      code,
      bits: code.length,
    }))
    .sort((a, b) => b.freq - a.freq || a.bits - b.bits);

  const fixedAsciiBits = chars.length * 8;
  const utf8Bits = new TextEncoder().encode(text).length * 8;
  const huffmanDataBits = encodedBits.length;
  // 誠實估算碼表標頭：每種字元約 16-bit 碼點 + 5-bit 長度 + 編碼位元
  const estimatedHeaderBits = codeTable.reduce((acc, row) => acc + 21 + row.bits, 0);
  const totalWithHeaderBits = huffmanDataBits + estimatedHeaderBits;
  const treeVisual = buildHuffmanTreeVisual(root, codeTable.length);

  return {
    inputLength: chars.length,
    uniqueChars: codeTable.length,
    codeTable,
    mergeSteps,
    encodedBits,
    decodedText,
    losslessVerified: decodedText === text,
    fixedAsciiBits,
    utf8Bits,
    huffmanDataBits,
    estimatedHeaderBits,
    totalWithHeaderBits,
    dataSavingsRatio: fixedAsciiBits > 0 ? (fixedAsciiBits - huffmanDataBits) / fixedAsciiBits : 0,
    utf8SavingsRatio: utf8Bits > 0 ? (utf8Bits - huffmanDataBits) / utf8Bits : 0,
    totalSavingsRatio:
      fixedAsciiBits > 0 ? (fixedAsciiBits - totalWithHeaderBits) / fixedAsciiBits : 0,
    treeVisual,
    complexity: HUFFMAN_COMPLEXITY,
  };
}

export function benchmarkHuffman(
  sampleSize: number,
  options?: BenchmarkOptions,
): BenchmarkResult<HuffmanBenchMetrics> {
  const now = options?.nowFn ?? (() => performance.now());
  const maxN = options?.maxSampleSize ?? MAX_SAFE_HUFFMAN_BENCH_N;
  const budgetMs = options?.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS;
  const startedAt = now();

  if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > maxN) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: Math.max(0, now() - startedAt),
      reason: `字元數 ${sampleSize} 超出安全上限（1..${maxN}），已熔斷。`,
    };
  }

  const base = 'aaaaaabbbbccde ';
  const text = base.repeat(Math.ceil(sampleSize / base.length)).slice(0, sampleSize);
  const chars = Array.from(text);

  if (now() - startedAt > budgetMs) {
    return {
      status: 'aborted',
      sampleSize,
      elapsedMs: now() - startedAt,
      reason: `壓測超過安全預算 ${budgetMs}ms，已熔斷。`,
    };
  }

  const t0 = now();
  const { root } = buildHuffmanTree(chars);
  const codeMap = buildCodeMapIterative(root);
  const encoded = encodeWithHuffman(chars, codeMap);
  const t1 = now();
  const decoded = decodeWithHuffman(encoded, root);
  const t2 = now();

  const headerBits = Array.from(codeMap.values()).reduce((acc, c) => acc + 21 + c.length, 0);

  return {
    status: 'completed',
    sampleSize,
    elapsedMs: Math.max(0, t2 - startedAt),
    metrics: {
      fixedBits: chars.length * 8,
      huffmanDataBits: encoded.length,
      totalWithHeaderBits: encoded.length + headerBits,
      encodeMs: Math.max(0, t1 - t0),
      decodeMs: Math.max(0, t2 - t1),
      losslessVerified: decoded === text,
    },
  };
}

export const huffmanEngine: SandboxEngine<string, HuffmanSnapshot, HuffmanBenchMetrics> = {
  id: 'sim-huffman',
  binaryTreeBridge: SANDBOX_BRIDGES['sim-huffman'],
  simulate: simulateHuffman,
  benchmark: benchmarkHuffman,
};
