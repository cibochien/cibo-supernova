import type { LevelOrderToken, RandomTreeOptions } from './types';

function createRng(seed?: number): () => number {
  if (seed === undefined) {
    return Math.random;
  }
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/**
 * 產生指定節點數與形狀的精簡層序 token 陣列。
 * 支援：random（隨機）、balanced（完整平衡）、left-skewed（極端左斜）、right-skewed（極端右斜）。
 *
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function generateRandomTreeTokens(
  options: RandomTreeOptions
): readonly LevelOrderToken[] {
  const count = Math.max(0, Math.floor(options.nodeCount));
  if (count === 0) {
    return [];
  }

  const rng = createRng(options.seed);
  let valuePool: readonly string[] | null = null;
  if (options.randomizeValues) {
    const maxVal = Math.max(99, count * 2);
    const nums = Array.from({ length: maxVal }, (_, idx) => idx + 1);
    for (let i = 0; i < count; i += 1) {
      const swapIdx = i + Math.floor(rng() * (maxVal - i));
      const current = nums[i];
      const swapped = nums[swapIdx];
      if (current !== undefined && swapped !== undefined) {
        nums[i] = swapped;
        nums[swapIdx] = current;
      }
    }
    valuePool = nums.slice(0, count).map((n) => String(n));
  }
  const makeValue = (index: number): string =>
    valuePool?.[index] ?? String(index + 1);

  if (options.shape === 'balanced') {
    const tokens: LevelOrderToken[] = [];
    for (let i = 0; i < count; i += 1) {
      tokens.push(makeValue(i));
    }
    return tokens;
  }

  if (options.shape === 'left-skewed') {
    const tokens: LevelOrderToken[] = [makeValue(0)];
    for (let i = 1; i < count; i += 1) {
      tokens.push(makeValue(i), null);
    }
    return tokens;
  }

  if (options.shape === 'right-skewed') {
    const tokens: LevelOrderToken[] = [makeValue(0)];
    for (let i = 1; i < count; i += 1) {
      tokens.push(null, makeValue(i));
    }
    return tokens;
  }

  // shape === 'random'：以 BFS 佇列逐層擴展，保證精簡層序且剛好產出 count 個非空節點
  const tokens: LevelOrderToken[] = [makeValue(0)];
  let created = 1;
  let activeParents = 1;

  while (created < count && activeParents > 0) {
    let nextParents = 0;
    for (let p = 0; p < activeParents && created < count; p += 1) {
      const remainingParents = activeParents - p - 1;

      // 左子節點
      const forceLeft = nextParents === 0 && remainingParents === 0 && rng() < 0.5;
      const addLeft = created < count && (forceLeft || rng() < 0.65);
      if (addLeft) {
        tokens.push(makeValue(created));
        created += 1;
        nextParents += 1;
      } else {
        tokens.push(null);
      }

      if (created >= count) {
        break;
      }

      // 右子節點：若這是本層最後一個父節點且還沒有任何下一層節點，強制補上避免提前斷鏈
      const forceRight = nextParents === 0 && remainingParents === 0;
      const addRight = created < count && (forceRight || rng() < 0.65);
      if (addRight) {
        tokens.push(makeValue(created));
        created += 1;
        nextParents += 1;
      } else {
        tokens.push(null);
      }
    }
    activeParents = nextParents;
  }

  // 移除尾端多餘的 null
  while (tokens.length > 0 && tokens[tokens.length - 1] === null) {
    tokens.pop();
  }

  return tokens;
}
