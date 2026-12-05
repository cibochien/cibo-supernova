import type { Locale } from '../../../shell/i18n';
import type { GraphAlgorithmId } from './types';

export interface GraphGlossaryEntry {
  readonly title: string;
  readonly structure: string;
  readonly complexity: string;
  readonly summary: string;
}

export const GRAPH_GLOSSARY: Readonly<Record<Locale, Record<GraphAlgorithmId, GraphGlossaryEntry>>> = {
  'zh-TW': {
    bfs: {
      title: '廣度優先搜尋（BFS）',
      structure: '佇列 Queue（先進先出 FIFO）',
      complexity: '時間 O(V + E) · 空間 O(V)',
      summary: '像水波一樣由起點逐層向外擴散，適合尋找無權重圖的最少邊數最短路徑。',
    },
    dfs: {
      title: '深度優先搜尋（DFS）',
      structure: '堆疊 Stack（後進先出 LIFO）',
      complexity: '時間 O(V + E) · 空間 O(V)',
      summary: '沿著一條分支一路走到底再回溯，常用於連通分量、拓撲排序與環路偵測。',
    },
    dijkstra: {
      title: 'Dijkstra 最短路徑',
      structure: '最小堆積 Min-Heap（優先佇列）',
      complexity: '時間 O((V + E) log V) · 空間 O(V + E)',
      summary: '每次貪心取出目前距離起點最近的節點，對鄰邊執行鬆弛（Relax）更新 dist[]；不支援負權重邊。',
    },
    prim: {
      title: 'Prim 最小生成樹（MST）',
      structure: '最小堆積 Min-Heap（安全割邊）',
      complexity: '時間 O((V + E) log V) · 空間 O(V + E)',
      summary: '從起點出發，每次挑選連接「已納入樹」與「未納入樹」的最小權重安全邊，逐步長出無向圖最小生成樹。',
    },
    kruskal: {
      title: 'Kruskal 最小生成樹（MST）',
      structure: '並查集 Union-Find（路徑壓縮＋按秩合併）',
      complexity: '時間 O(E log E) · 空間 O(V + E)',
      summary: '將所有邊依權重由小到大排序，逐一檢查兩端是否已在同一集合，若不成環就選入最小生成樹。',
    },
  },
  en: {
    bfs: {
      title: 'Breadth-First Search (BFS)',
      structure: 'Queue (FIFO)',
      complexity: 'Time O(V + E) · Space O(V)',
      summary: 'Explores nodes layer by layer like ripples; guarantees the fewest-edge shortest path in unweighted graphs.',
    },
    dfs: {
      title: 'Depth-First Search (DFS)',
      structure: 'Explicit Stack (LIFO)',
      complexity: 'Time O(V + E) · Space O(V)',
      summary: 'Plunges as deep as possible along each branch before backtracking; ideal for connectivity and cycle detection.',
    },
    dijkstra: {
      title: 'Dijkstra Shortest Path',
      structure: 'Min-Heap Priority Queue',
      complexity: 'Time O((V + E) log V) · Space O(V + E)',
      summary: 'Greedily extracts the closest unsettled node and relaxes outgoing edges to update dist[]; requires non-negative weights.',
    },
    prim: {
      title: 'Prim Minimum Spanning Tree (MST)',
      structure: 'Min-Heap (Cut Safe Edges)',
      complexity: 'Time O((V + E) log V) · Space O(V + E)',
      summary: 'Grows an MST from a start node by repeatedly picking the lightest edge crossing from visited to unvisited nodes.',
    },
    kruskal: {
      title: 'Kruskal Minimum Spanning Tree (MST)',
      structure: 'Union-Find (Path Compression + Union by Rank)',
      complexity: 'Time O(E log E) · Space O(V + E)',
      summary: 'Sorts all edges by weight and greedily adds each edge that connects two disjoint components without forming a cycle.',
    },
  },
};
