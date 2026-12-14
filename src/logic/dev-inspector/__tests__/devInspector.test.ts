import { describe, expect, it } from 'vitest';
import { ARCHITECTURE_REGISTRY } from '../architectureRegistry';
import {
  aggregateLanguageStats,
  classifyLanguageByPath,
  countEffectiveLoc,
  isExcludedPath,
} from '../langStatsCore';

describe('dev-inspector language stats & architecture registry', () => {
  it('excludes forbidden directories/files and handles empty input safely', () => {
    expect(isExcludedPath('node_modules/pkg/index.ts')).toBe(true);
    expect(isExcludedPath('src-tauri/target/debug/main.rs')).toBe(true);
    expect(isExcludedPath('dist/assets/index.js')).toBe(true);
    expect(isExcludedPath('Cargo.lock')).toBe(true);
    expect(isExcludedPath('src/logic/dev-inspector/langStats.generated.json')).toBe(true);
    expect(isExcludedPath('src/App.tsx')).toBe(false);

    const empty = aggregateLanguageStats([], '2026-12-14');
    expect(empty.totalFiles).toBe(0);
    expect(empty.totalLoc).toBe(0);
    expect(empty.items).toEqual([]);
  });

  it('counts Unicode/Emoji files accurately and aggregates percentages reasonably', () => {
    const stats = aggregateLanguageStats(
      [
        { filePath: 'src/a.ts', content: 'const msg = "二元樹 🌳🐋";\n\nexport default msg;\n' },
        { filePath: 'src-tauri/src/lib.rs', content: 'pub fn run() {}\n// 註解\n' },
        { filePath: 'src/index.css', content: '.glass { color: #fff; }\n' },
        { filePath: 'node_modules/ignored.ts', content: 'should be skipped\n' },
      ],
      '2026-12-14',
    );

    expect(classifyLanguageByPath('src/a.ts')).toBe('typescript');
    expect(classifyLanguageByPath('src-tauri/src/lib.rs')).toBe('rust');
    expect(countEffectiveLoc('a\n  \nb\n')).toBe(2);
    expect(stats.totalFiles).toBe(3);
    expect(stats.totalLoc).toBe(5);
    const pctSum = stats.items.reduce((acc, item) => acc + item.percentage, 0);
    expect(pctSum).toBeGreaterThanOrEqual(99.5);
    expect(pctSum).toBeLessThanOrEqual(100.5);
  });

  it('ensures ARCHITECTURE_REGISTRY has unique IDs, non-empty required fields, and micro components', () => {
    expect(ARCHITECTURE_REGISTRY.length).toBeGreaterThan(0);
    const macroIds = new Set<string>();
    const microIds = new Set<string>();

    for (const macro of ARCHITECTURE_REGISTRY) {
      expect(macroIds.has(macro.id)).toBe(false);
      macroIds.add(macro.id);
      expect(macro.name.length).toBeGreaterThan(0);
      expect(macro.dataStructure.length).toBeGreaterThan(0);
      expect(macro.timeComplexity.length).toBeGreaterThan(0);
      expect(macro.spaceComplexity.length).toBeGreaterThan(0);
      expect(macro.explanation.summary.length).toBeGreaterThan(0);
      expect(macro.explanation.tradeoff.length).toBeGreaterThan(0);
      expect(macro.microComponents.length).toBeGreaterThan(0);

      for (const micro of macro.microComponents) {
        expect(microIds.has(micro.id)).toBe(false);
        microIds.add(micro.id);
        expect(micro.name.length).toBeGreaterThan(0);
        expect(micro.filePath.length).toBeGreaterThan(0);
        expect(micro.dataStructure.length).toBeGreaterThan(0);
        expect(micro.explanation.summary.length).toBeGreaterThan(0);
      }
    }
  });
});
