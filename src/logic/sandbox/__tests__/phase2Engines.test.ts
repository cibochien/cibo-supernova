import { describe, expect, it } from 'vitest';
import {
  autocompleteEngine,
  benchmarkAutocomplete,
  DEFAULT_AUTOCOMPLETE_WORDS,
} from '../engines/trieAutocomplete';
import { benchmarkHuffman, huffmanEngine } from '../engines/huffmanCodec';
import {
  benchmarkLeaderboard,
  leaderboardEngine,
  TIE_STRESS_PLAYERS,
  type PlayerScore,
} from '../engines/leaderboardTree';

describe('Phase 2 sandbox engines boundary & zero-drift suite', () => {
  describe('trieAutocomplete', () => {
    it('handles empty prefix, missing prefix, mixed case, Chinese, and Emoji safely', () => {
      const empty = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: '',
      });
      expect(empty.prefixLength).toBe(0);
      expect(empty.triePrefixComparisons).toBe(0);
      expect(empty.candidates.length).toBeLessThanOrEqual(20);

      const missing = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: 'zzz_nope',
      });
      expect(missing.candidates).toEqual([]);

      const mixed = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: 'BI',
      });
      expect(mixed.candidates).toContain('binary-tree');
      expect(mixed.triePrefixComparisons).toBe(2);
      expect(mixed.triePrefixComparisons).toBeLessThan(mixed.arrayCharComparisons);

      const zh = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: '二元',
      });
      expect(zh.prefixLength).toBe(2);
      expect(zh.triePrefixComparisons).toBe(2);
      expect(zh.candidates).toEqual(expect.arrayContaining(['二元樹', '二元搜尋樹']));

      const emoji = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: '🐋',
      });
      expect(emoji.prefixLength).toBe(1);
      expect(emoji.triePrefixComparisons).toBe(1);
      expect(emoji.candidates).toEqual(expect.arrayContaining(['🐋supernova', '🐋whale']));
    });

    it('aborts benchmark when exceeding time budget', () => {
      let fakeNow = 0;
      const res = benchmarkAutocomplete(5000, {
        timeBudgetMs: 10,
        nowFn: () => {
          fakeNow += 12;
          return fakeNow;
        },
      });
      expect(res.status).toBe('aborted');
    });

    it('handles empty prefix, no-match, case-insensitivity, limit truncation, duplicate idempotency, and branch overflow', () => {
      const empty = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: '',
        maxResults: 5,
      });
      expect(empty.candidates).toHaveLength(5);
      expect(empty.branchSummary.visibleKeys).toHaveLength(8);
      expect(empty.branchSummary.overflowCount).toBeGreaterThan(0);

      const noMatch = autocompleteEngine.simulate({
        dictionary: DEFAULT_AUTOCOMPLETE_WORDS,
        prefix: 'zzz-not-found',
      });
      expect(noMatch.candidates).toEqual([]);
      expect(noMatch.matchedPath).toEqual([]);

      const upper = autocompleteEngine.simulate({
        dictionary: ['binary-tree', 'binary-tree', 'binary-search'],
        prefix: 'BI',
      });
      expect(upper.dictionarySize).toBe(2);
      expect(upper.candidates).toEqual(['binary-search', 'binary-tree']);
      expect(upper.trieNodeCount).toBeGreaterThan(0);
    });
  });

  describe('huffmanCodec', () => {
    it('round-trips empty, single-char "aaaaa", short "ab", and multiline Chinese/Emoji losslessly', () => {
      const cases = [
        '',
        'aaaaa',
        'ab',
        '二元樹與霍夫曼編碼\nSupernova 🐋✨\n第二行測試文字重複重複重複',
      ];
      for (const sample of cases) {
        const snap = huffmanEngine.simulate(sample);
        expect(snap.losslessVerified).toBe(true);
        expect(snap.decodedText).toBe(sample);
      }

      const single = huffmanEngine.simulate('aaaaa');
      expect(single.codeTable).toHaveLength(1);
      expect(single.codeTable[0]?.code).toBe('0');
      expect(single.huffmanDataBits).toBe(5);
      expect(single.treeVisual.mode).toBe('tree');

      const empty = huffmanEngine.simulate('');
      expect(empty.utf8Bits).toBe(0);
      expect(empty.treeVisual.mode).toBe('empty');

      const emojiSample = '二元樹 🌳👨‍👩‍👧🐋';
      const emojiSnap = huffmanEngine.simulate(emojiSample);
      expect(emojiSnap.losslessVerified).toBe(true);
      expect(emojiSnap.utf8Bits).toBe(new TextEncoder().encode(emojiSample).length * 8);
    });

    it('falls back to summary mode when unique chars exceed K > 32 and passes 20K lossless bench', () => {
      const manyUnique = 'abcdefghijklmnopqrstuvwxyz0123456789!@#$';
      const snap = huffmanEngine.simulate(manyUnique);
      expect(snap.uniqueChars).toBeGreaterThan(32);
      expect(snap.treeVisual.mode).toBe('summary');
      expect(snap.losslessVerified).toBe(true);

      const bench = benchmarkHuffman(20000);
      expect(bench.status).toBe('completed');
      if (bench.status === 'completed') {
        expect(bench.metrics.losslessVerified).toBe(true);
      }
    });
  });

  describe('leaderboardTree', () => {
    const tiedPlayers: readonly PlayerScore[] = [
      { id: 'p3', name: 'C', score: 500 },
      { id: 'p1', name: 'A', score: 500 },
      { id: 'p2', name: 'B', score: 500 },
      { id: 'p4', name: 'D', score: 900 },
      { id: 'p5', name: 'E', score: 200 },
    ];

    it('preserves tied players and matches array baseline (Zero-drift) across edge cases', () => {
      const normal = leaderboardEngine.simulate({
        players: tiedPlayers,
        topK: 4,
        rangeMin: 400,
        rangeMax: 600,
      });
      expect(normal.zeroDriftMatched).toBe(true);
      expect(normal.topKResult.map((p) => p.id)).toEqual(['p4', 'p1', 'p2', 'p3']);
      expect(normal.rangeResult.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);

      const zeroK = leaderboardEngine.simulate({
        players: tiedPlayers,
        topK: 0,
        rangeMin: 1000,
        rangeMax: 1200,
      });
      expect(zeroK.topKResult).toEqual([]);
      expect(zeroK.rangeResult).toEqual([]);
      expect(zeroK.zeroDriftMatched).toBe(true);

      const overK = leaderboardEngine.simulate({
        players: tiedPlayers,
        topK: 99,
        rangeMin: 800,
        rangeMax: 200, // min > max
      });
      expect(overK.topKResult).toHaveLength(tiedPlayers.length);
      expect(overK.rangeResult).toEqual([]);
      expect(overK.zeroDriftMatched).toBe(true);

      const tieStress = leaderboardEngine.simulate({
        players: TIE_STRESS_PLAYERS,
        topK: 8,
        rangeMin: 850,
        rangeMax: 900,
      });
      expect(tieStress.zeroDriftMatched).toBe(true);
      expect(tieStress.heapTopKComparisons).toBeGreaterThan(0);
    });

    it('completes 5,000-player benchmark with 3-way zero drift (Heap / AVL / Array)', () => {
      const res = benchmarkLeaderboard(5000, { topK: 10, timeBudgetMs: 5000 });
      expect(res.status).toBe('completed');
      if (res.status === 'completed') {
        expect(res.metrics.zeroDriftMatched).toBe(true);
        expect(res.metrics.avlQuerySteps).toBeLessThan(res.metrics.arrayQuerySteps);
        expect(res.metrics.heapTopKComparisons).toBeLessThan(res.metrics.arrayQuerySteps);
      }
    });
  });
});
