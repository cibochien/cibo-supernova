import { describe, expect, it } from 'vitest';
import { GRAPH_GLOSSARY } from './glossary';
import { GRAPH_DICTIONARIES } from './i18n';

describe('Graph Visualizer 雙語詞典與白話卡一致性', () => {
  it('GRAPH_DICTIONARIES 在 zh-TW 與 en 具備完全相同且非空的鍵值', () => {
    const zhKeys = Object.keys(GRAPH_DICTIONARIES['zh-TW']).sort();
    const enKeys = Object.keys(GRAPH_DICTIONARIES.en).sort();
    expect(enKeys).toEqual(zhKeys);

    for (const key of zhKeys) {
      const k = key as keyof (typeof GRAPH_DICTIONARIES)['zh-TW'];
      expect(GRAPH_DICTIONARIES['zh-TW'][k].trim().length).toBeGreaterThan(0);
      expect(GRAPH_DICTIONARIES.en[k].trim().length).toBeGreaterThan(0);
    }
  });

  it('GRAPH_GLOSSARY 涵蓋所有演算法且中英文欄位完整非空', () => {
    const zhAlgos = Object.keys(GRAPH_GLOSSARY['zh-TW']).sort();
    const enAlgos = Object.keys(GRAPH_GLOSSARY.en).sort();
    expect(enAlgos).toEqual(zhAlgos);
    expect(zhAlgos).toEqual([
      'aoe-cpm',
      'aov-topo',
      'bfs',
      'connectivity',
      'dfs',
      'dijkstra',
      'kruskal',
      'prim',
      'sollin',
    ]);

    for (const algo of zhAlgos) {
      const id = algo as keyof (typeof GRAPH_GLOSSARY)['zh-TW'];
      for (const locale of ['zh-TW', 'en'] as const) {
        const entry = GRAPH_GLOSSARY[locale][id];
        expect(entry.title.trim().length).toBeGreaterThan(0);
        expect(entry.structure.trim().length).toBeGreaterThan(0);
        expect(entry.complexity.trim().length).toBeGreaterThan(0);
        expect(entry.summary.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
