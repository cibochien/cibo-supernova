export interface DsDictionaryEntry {
  readonly id: string;
  readonly enName: string;
  readonly zhName: string;
  readonly role: string;
  readonly pros: string;
  readonly cons: string;
  readonly optimalityVerdict: 'optimal' | 'practical-tradeoff';
  readonly isOptimalNote: string;
}

/**
 * 專案使用之資料結構中英對照字典（SSOT）。
 * 收錄各結構作用、優缺點，並實事求是評估「目前是否已是最優解」。
 */
export const DS_DICTIONARY: readonly DsDictionaryEntry[] = [
  {
    id: 'linked-binary-tree',
    enName: 'Linked Binary Tree',
    zhName: '指標式二元樹',
    role: '表示任意形狀的二元樹（BST、AVL、霍夫曼樹），每個節點指向左右子節點。',
    pros: '不浪費空位（歪斜樹也只佔 O(N) 空間），動態插入刪除容易。',
    cons: '需額外存指標參照，記憶體非連續，CPU 快取命中率低於陣列。',
    optimalityVerdict: 'optimal',
    isOptimalNote: '已是目前教學視覺化最優解；若未來要模擬百萬節點效能壓測，改用 Arena 陣列索引（Rust Vec）會更快。',
  },
  {
    id: 'binary-min-heap',
    enName: 'Binary Min-Heap (Array 2i+1)',
    zhName: '二元最小堆積（陣列實作）',
    role: '用連續陣列實作完全二元樹，快速抓最小值（霍夫曼建樹、Top-K 排行榜）。',
    pros: '零指標開銷、O(log N) 調整、連續記憶體極快。',
    cons: '只能快速存取根節點（最小／最大值），無法直接做區間查詢。',
    optimalityVerdict: 'optimal',
    isOptimalNote: 'Top-K 與優先佇列的標準最優解；無需為了教學場景換成實作複雜的 Fibonacci Heap。',
  },
  {
    id: 'indexed-min-heap',
    enName: 'Indexed Binary Min-Heap',
    zhName: '索引式最小堆積',
    role: '在 Dijkstra / Prim 圖論演算法中支援 O(log V) 原地更新節點距離（decreaseKey）。',
    pros: '空間嚴格鎖死 O(V)，不會因重複塞入舊距離而膨脹。',
    cons: '需額外維護一張 pos Map 追蹤每個節點在堆中的索引。',
    optimalityVerdict: 'optimal',
    isOptimalNote: '在一般稀疏圖視覺化中已是實戰最優解，兼顧簡潔與 O((V+E) log V) 理論上界。',
  },
  {
    id: 'avl-tree',
    enName: 'AVL Tree (Self-Balancing BST)',
    zhName: 'AVL 平衡二元搜尋樹',
    role: '透過 LL/RR/LR/RL 旋轉維持左右高度差 ≤ 1，用於防退化對比與排行榜區間查詢。',
    pros: '樹高嚴格受限於 1.44 log₂ N，查詢速度極快且支援中序區間剪枝。',
    cons: '寫入密集時旋轉次數略高於紅黑樹（Red-Black Tree）。',
    optimalityVerdict: 'practical-tradeoff',
    isOptimalNote: '讀多寫少與教學展示最優；若為高頻寫入資料庫引擎，紅黑樹或 B+ Tree 會是更佳解。',
  },
  {
    id: 'lcrs',
    enName: 'LCRS (Left-Child Right-Sibling)',
    zhName: '左子右兄表示法',
    role: '將不限分枝數的一般多叉樹無損轉換成標準二元樹。',
    pros: '每個節點固定 2 個指標，可直接複用所有二元樹演算法與視覺化。',
    cons: '查找某個父節點的第 k 個子節點需沿右兄鏈線性走訪。',
    optimalityVerdict: 'optimal',
    isOptimalNote: '一般樹轉二元樹的教科書唯一標準最優解。',
  },
  {
    id: 'k-way-trie',
    enName: 'K-way Trie (Prefix Tree)',
    zhName: 'K 叉前綴樹',
    role: '將二元樹 2 叉推廣為字元 K 叉，用於搜尋框即時自動補全。',
    pros: '前綴定位僅需 O(L)，與詞庫總量 N 無關，天然支援 Unicode/Emoji。',
    cons: '每個節點含 Map 開銷，若詞庫極稀疏且長詞多，記憶體耗用高於排序陣列。',
    optimalityVerdict: 'practical-tradeoff',
    isOptimalNote: '教學與中小型詞庫最優；若為百萬級超大型詞庫，壓縮前綴樹（Radix Tree / DAWG）可省下 60%+ 空間。',
  },
  {
    id: 'adjacency-list',
    enName: 'Adjacency List + Union-Find',
    zhName: '鄰接表 ＋ 並查集',
    role: '儲存圖論節點與邊（鄰接表），並在 Kruskal 演算法中 O(α(V)) 判斷成環（並查集）。',
    pros: '稀疏圖空間僅 O(V + E)，並查集搭配路徑壓縮幾乎等於 O(1)。',
    cons: '查詢兩點間是否有邊需 O(deg(v))，不如鄰接矩陣 O(1)。',
    optimalityVerdict: 'optimal',
    isOptimalNote: '視覺化圖論（多為稀疏圖）的絕對最優解；僅在邊數接近 V² 的超稠密圖才需改用鄰接矩陣。',
  },
  {
    id: 'discriminated-union',
    enName: 'Discriminated Union State Machine',
    zhName: '標籤聯集狀態機',
    role: '管理播放列、壓測熔斷（completed / aborted）與視覺降級保護（empty / tree / summary）。',
    pros: '由 TypeScript 編譯器鎖死非法狀態組合，杜絕多布林旗標互相矛盾。',
    cons: '新增狀態時需在所有 switch / if 分支窮舉處理。',
    optimalityVerdict: 'optimal',
    isOptimalNote: '現代 TypeScript / Rust 前端架構公認最優解。',
  },
];
