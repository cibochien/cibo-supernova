export type GlossaryToolId =
  | 'tree-visualizer'
  | 'free-tree'
  | 'graph-visualizer'
  | 'app-simulator';

export type ManualTabTarget = 'quickstart' | 'tree' | 'graph' | 'free-tree' | 'workspace';

export interface GlossaryEntry {
  readonly id: string;
  readonly toolId: GlossaryToolId;
  readonly manualTab: ManualTabTarget;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly aliases: readonly string[];
  readonly summaryZh: string;
  readonly summaryEn: string;
  readonly detailZh: string;
  readonly detailEn: string;
  readonly complexity: string;
}

export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'root-leaf',
    toolId: 'tree-visualizer',
    manualTab: 'tree',
    titleZh: '根節點與葉節點',
    titleEn: 'Root & Leaf Nodes',
    aliases: ['root', 'leaf', 'height', 'depth', '根', '葉', '高度', '深度'],
    summaryZh: '樹最頂端的起點稱為根（Root），沒有任何子節點的末端稱為葉（Leaf）。',
    summaryEn: 'The topmost node is the Root; nodes with zero children are Leaves.',
    detailZh:
      '深度（Depth）是從根往下走的邊數；高度（Height）是從節點往下走到最遠葉節點的邊數。樹高直接決定搜尋與插入的最壞成本。',
    detailEn:
      'Depth counts edges from the root downward; height counts edges to the farthest leaf. Tree height directly governs search/insert cost.',
    complexity: '高度查詢 O(N)',
  },
  {
    id: 'bst',
    toolId: 'tree-visualizer',
    manualTab: 'tree',
    titleZh: '二元搜尋樹（BST）',
    titleEn: 'Binary Search Tree (BST)',
    aliases: ['bst', 'binary search tree', '搜尋樹', '中序'],
    summaryZh: '左子樹皆小於父節點、右子樹皆大於父節點，中序走訪必得遞增序列。',
    summaryEn: 'Left subtree < node < right subtree; in-order traversal yields sorted values.',
    detailZh:
      '平衡時查詢與插入僅需 O(log N)；但若依序插入已排序資料會退化成單邊斜樹（鏈結串列），複雜度退化為 O(N)。',
    detailEn:
      'Balanced BST runs in O(log N), but inserting sorted keys degrades into a skewed chain with O(N) operations.',
    complexity: '平均 O(log N) · 最壞 O(N)',
  },
  {
    id: 'heap',
    toolId: 'tree-visualizer',
    manualTab: 'tree',
    titleZh: '最大／最小堆積（Heap）',
    titleEn: 'Max / Min Binary Heap',
    aliases: ['heap', 'priority queue', '堆積', '優先佇列'],
    summaryZh: '以完全二元樹陣列（2i+1 / 2i+2）儲存，父節點恆大於（或小於）子節點。',
    summaryEn: 'Complete binary tree stored in an array (2i+1, 2i+2) with parent-child order.',
    detailZh:
      '無需指標即可 O(1) 取得最大值或最小值，常用於優先佇列、Top-K 排行榜與 Dijkstra 最短路徑。',
    detailEn:
      'Pointer-free array storage gives O(1) peek of max/min; powers priority queues, Top-K leaderboards, and Dijkstra.',
    complexity: 'Peek O(1) · Push/Pop O(log N)',
  },
  {
    id: 'lcrs',
    toolId: 'tree-visualizer',
    manualTab: 'tree',
    titleZh: '一般樹轉二元樹（LCRS）',
    titleEn: 'Left-Child Right-Sibling (LCRS)',
    aliases: ['lcrs', 'general tree', '左子右兄弟', '多叉樹'],
    summaryZh: '左指標指向第一個孩子、右指標指向下一個兄弟，將任意多叉樹轉成二元樹。',
    summaryEn: 'Left pointer = first child, right pointer = next sibling; encodes any K-way tree.',
    detailZh:
      '只需固定 2 個指標欄位即可無損表示任意分枝數的一般樹或森林，大幅節省不定長陣列記憶體。',
    detailEn:
      'Represents arbitrary branching factors using only two fixed pointers per node without dynamic child arrays.',
    complexity: '轉換 O(N) · 空間 O(N)',
  },
  {
    id: 'free-forest',
    toolId: 'free-tree',
    manualTab: 'free-tree',
    titleZh: '自由一般樹與森林',
    titleEn: 'General Tree & Forest',
    aliases: ['forest', 'free tree', '森林', '一般樹', '無環'],
    summaryZh: '不限子節點數量的樹狀結構；多棵互不相連的樹集合即為森林（Forest）。',
    summaryEn: 'Trees with unrestricted branching; a collection of disjoint trees forms a Forest.',
    detailZh:
      '適合繪製心智圖、檔案目錄與組織架構，透過鄰接表與森林根集合管理，拖曳節點維持 O(1) 更新。',
    detailEn:
      'Ideal for mind maps, file directories, and org charts using adjacency maps with O(1) drag updates.',
    complexity: '拖曳 O(1) · 遍歷 O(V)',
  },
  {
    id: 'cycle-guard',
    toolId: 'free-tree',
    manualTab: 'free-tree',
    titleZh: '拉線防成環檢查',
    titleEn: 'Iterative Cycle Prevention',
    aliases: ['cycle', 'dag', '防成環', '迴圈', 'dfs'],
    summaryZh: '建立父子連線前先向上／向下迭代檢查，杜絕節點連回自身祖先形成環。',
    summaryEn: 'Checks ancestor chains iteratively before linking so trees remain strictly acyclic.',
    detailZh:
      '樹的嚴格定義是「連通且無環」。本工具以顯式堆疊迭代走訪（零遞迴爆棧）即時攔截非法成環連線。',
    detailEn:
      'Trees must be strictly acyclic. Iterative stack traversal blocks illegal back-edges without recursion overflow.',
    complexity: '防環檢查 O(V + E)',
  },
  {
    id: 'bfs-dfs',
    toolId: 'graph-visualizer',
    manualTab: 'graph',
    titleZh: '圖論走訪（BFS / DFS）',
    titleEn: 'Graph Traversal (BFS / DFS)',
    aliases: ['bfs', 'dfs', 'queue', 'stack', '廣度優先', '深度優先'],
    summaryZh: 'BFS 用佇列逐層擴散（無權最短步數）；DFS 用堆疊一路深入探索分支。',
    summaryEn: 'BFS expands layer-by-layer via Queue; DFS explores deep branches via Stack.',
    detailZh:
      '在無權圖中 BFS 保證首次抵達目標即為最少邊數路徑；DFS 則常用於連通分量、拓撲排序與環路偵測。',
    detailEn:
      'BFS guarantees fewest-edge shortest paths in unweighted graphs; DFS powers cycle detection and topological sort.',
    complexity: '時間 O(V + E) · 空間 O(V)',
  },
  {
    id: 'dijkstra',
    toolId: 'graph-visualizer',
    manualTab: 'graph',
    titleZh: 'Dijkstra 最短路徑',
    titleEn: 'Dijkstra Shortest Path',
    aliases: ['dijkstra', 'shortest path', '最短路徑', '權重'],
    summaryZh: '搭配最小堆積每次挑選距離起點最近的未定節點，對鄰邊進行鬆弛更新。',
    summaryEn: 'Greedily picks the nearest unsettled vertex via Min-Heap and relaxes outgoing edges.',
    detailZh:
      '適用於所有邊權重皆為非負數的圖（如地圖導航、網路路由）；若存在負權邊則需改用 Bellman-Ford。',
    detailEn:
      'Works for non-negative edge weights (navigation, routing). Negative weights require Bellman-Ford instead.',
    complexity: 'O((V + E) log V)',
  },
  {
    id: 'mst-kruskal',
    toolId: 'graph-visualizer',
    manualTab: 'graph',
    titleZh: '最小生成樹（Kruskal / Prim）',
    titleEn: 'Minimum Spanning Tree (MST)',
    aliases: ['mst', 'kruskal', 'prim', 'union-find', '最小生成樹', '並查集'],
    summaryZh: '用最低總權重將所有頂點連成一棵無環樹，Kruskal 搭配並查集（Union-Find）防成環。',
    summaryEn: 'Connects all vertices with minimum total edge weight and no cycles using Union-Find.',
    detailZh:
      '常見於電網鋪設、光纖佈線與叢集分群；Kruskal 將邊依權重排序後由小到大挑選不形成環的邊。',
    detailEn:
      'Used in network cabling and clustering. Kruskal sorts edges by weight and greedily adds non-cycle edges.',
    complexity: 'Kruskal O(E log E)',
  },
  {
    id: 'huffman',
    toolId: 'app-simulator',
    manualTab: 'quickstart',
    titleZh: 'Huffman 無損壓縮樹',
    titleEn: 'Huffman Coding Tree',
    aliases: ['huffman', 'compression', '壓縮', '霍夫曼', '前綴碼'],
    summaryZh: '高頻字元配短編碼、低頻字元配長編碼，且保證無前綴歧義可 100% 無損還原。',
    summaryEn: 'Assigns shorter bit codes to frequent symbols with prefix-free 100% lossless decoding.',
    detailZh:
      '每次以最小堆積合併頻率最小的兩棵子樹，建出最優前綴碼二元樹，是 ZIP / PNG / DEFLATE 的核心基礎。',
    detailEn:
      'Repeatedly merges the two lowest-frequency subtrees via Min-Heap; forms the core of ZIP, PNG, and DEFLATE.',
    complexity: 'Θ(N + K log K)',
  },
  {
    id: 'trie',
    toolId: 'app-simulator',
    manualTab: 'quickstart',
    titleZh: 'K-way Trie 前綴樹',
    titleEn: 'K-way Prefix Trie',
    aliases: ['trie', 'autocomplete', '前綴樹', '字典樹', '自動補全'],
    summaryZh: '共享字首路徑的多叉樹，查詢耗時只跟輸入詞長度 L 有關，與總詞庫量無關。',
    summaryEn: 'Shared-prefix K-way tree whose lookup time depends only on query length L.',
    detailZh:
      '即使詞庫擴增到百萬筆，搜尋前綴依然只要走 L 步即可列出所有候選詞，廣泛用於搜尋引擎與輸入法。',
    detailEn:
      'Even with millions of words, prefix lookup walks only L characters—widely used in search bars and IMEs.',
    complexity: '查詢 Θ(L)',
  },
];
