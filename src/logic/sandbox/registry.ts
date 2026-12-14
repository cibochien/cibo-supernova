import type { BinaryTreeBridge, SandboxModuleId, SandboxRegistryEntry } from './types';

/**
 * 各沙盒模組與主畫面二元樹之概念橋接定義（SSOT）。
 * oneLineHook 嚴格限制 <= 35 字，確保緊湊單行橫幅不壓縮畫布高度。
 */
export const SANDBOX_BRIDGES: Readonly<Record<SandboxModuleId, BinaryTreeBridge>> = {
  'compare-structures': {
    relationType: 'core-binary-tree',
    badgeLabel: '核心二元樹',
    badgeLabelEn: 'Core Binary Tree',
    oneLineHook: 'BST 與 AVL 即核心二元樹，對比有序輸入下的退化與旋轉平衡。',
    oneLineHookEn: 'BST & AVL are core binary trees contrasting skew vs. balance.',
    mappingRule:
      '每個節點最多 2 個子節點（左 < 根 < 右）；BST 不平衡時退化為鏈結串列，AVL 透過 LL/RR/LR/RL 旋轉維持樹高 O(log N)。',
    mappingRuleEn:
      'At most 2 children per node (left < root < right); unbalanced BST degrades into a list while AVL rotations keep height O(log N).',
  },
  'compare-storage': {
    relationType: 'storage-representation',
    badgeLabel: '二元樹底層儲存',
    badgeLabelEn: 'Binary Tree Storage',
    oneLineHook: '二元樹底層記憶體儲存法：陣列 2i+1 與指標鏈結的空間浪費對比。',
    oneLineHookEn: 'Array (2i+1) vs. pointer storage waste on sparse binary trees.',
    mappingRule:
      '陣列法將節點 i 的左右子節點映射至 2i+1 與 2i+2，歪斜樹需預留 2^h - 1 格；指標法僅為實際節點配置 left/right 參照。',
    mappingRuleEn:
      'Array mapping places children at 2i+1 / 2i+2 (reserving 2^h - 1 slots on skew); pointers allocate only existing nodes.',
  },
  'sim-huffman': {
    relationType: 'core-binary-tree',
    badgeLabel: '嚴格二元樹・左0右1',
    badgeLabelEn: 'Strict Binary Tree · 0/1',
    oneLineHook: '高頻字元放淺層、低頻放深層，嚴格二元樹左 0 右 1 即是最短編碼。',
    oneLineHookEn: 'Frequent chars sit shallow; left=0 / right=1 yields optimal codes.',
    mappingRule:
      '每個字元依出現頻率成為葉節點，反覆合併最小頻率兩節點為父節點構成嚴格二元樹；從根到葉的左分支為 0、右分支為 1，即為無前綴歧義之最佳編碼。',
    mappingRuleEn:
      'Each symbol starts as a weighted leaf; merging two lowest-weight nodes forms a strict binary tree where root-to-leaf left=0 / right=1 paths give prefix-free codes.',
  },
  'sim-leaderboard': {
    relationType: 'core-binary-tree',
    badgeLabel: 'Heap Top-K・AVL 區間',
    badgeLabelEn: 'Heap Top-K · AVL Range',
    oneLineHook: 'Heap 抓 Top-K，AVL 中序查分數區間，複合鍵保同分不漏。',
    oneLineHookEn: 'Heap grabs Top-K; AVL in-order prunes score ranges tie-safely.',
    mappingRule:
      '完全二元樹（Heap）以 O(N log K) 專攻 Top-K；平衡二元搜尋樹（AVL）以複合鍵 (score 降序, id 升序) 維持全序，中序走訪搭配剪枝高效查詢 [min, max] 區間。',
    mappingRuleEn:
      'Complete binary Heap targets O(N log K) Top-K; AVL orders nodes by (score desc, id asc) so pruned in-order traversal serves [min, max] range queries.',
  },
  'sim-autocomplete': {
    relationType: 'multiway-extension',
    badgeLabel: '二元樹 → K 叉延伸',
    badgeLabelEn: 'Binary → K-way Trie',
    oneLineHook: '將二元樹 2 叉擴展為字元 K 叉，共享前綴路徑換取 O(L) 檢索。',
    oneLineHookEn: 'Extends 2-way binary tree to K-way chars for O(L) prefix lookup.',
    mappingRule:
      '二元樹每層做大小比較分左右（2 叉）；Trie 每層依字元鍵值分 K 叉並共享前綴路徑，以較高的節點指標空間開銷換取 O(L) 檢索時間。',
    mappingRuleEn:
      'Binary trees compare keys to branch left/right (2-way); Tries branch K-way by character to share prefixes, trading node-pointer memory for O(L) lookup.',
  },
};

/**
 * 效能對比與模擬沙盒模組註冊表（SSOT）。
 * 依「純二元樹 → 底層儲存 → 純二元樹應用 → 多叉延伸」順序排列。
 */
export const SANDBOX_REGISTRY: readonly SandboxRegistryEntry[] = [
  {
    id: 'compare-structures',
    phase: 1,
    ready: true,
    titleZh: '結構退化與平衡對比',
    titleEn: 'Structure Degradation & Balance',
    subtitleZh: 'Array vs. 未平衡 BST vs. AVL Tree（迭代壓測與旋轉統計）',
    subtitleEn: 'Array vs. Unbalanced BST vs. AVL Tree (iterative stress & rotations)',
    binaryTreeBridge: SANDBOX_BRIDGES['compare-structures'],
  },
  {
    id: 'compare-storage',
    phase: 1,
    ready: true,
    titleZh: '底層儲存空間對比',
    titleEn: 'Underlying Storage Comparison',
    subtitleZh: 'Array-based (2i+1) vs. Pointer-based（稀疏／歪斜樹 2^h - 1 浪費率）',
    subtitleEn: 'Array-based (2i+1) vs. Pointer-based (2^h - 1 skew waste analysis)',
    binaryTreeBridge: SANDBOX_BRIDGES['compare-storage'],
  },
  {
    id: 'sim-huffman',
    phase: 2,
    ready: true,
    titleZh: '無損文字壓縮',
    titleEn: 'Lossless Compression',
    subtitleZh: 'Huffman Tree vs. 8-bit ASCII 編碼（100% 還原）',
    subtitleEn: 'Huffman Tree vs. 8-bit ASCII (100% lossless)',
    binaryTreeBridge: SANDBOX_BRIDGES['sim-huffman'],
  },
  {
    id: 'sim-leaderboard',
    phase: 2,
    ready: true,
    titleZh: '遊戲排行榜查詢',
    titleEn: 'Leaderboard Top-K',
    subtitleZh: '平衡 AVL Tree vs. 無序陣列排序（同分並列＋區間）',
    subtitleEn: 'Balanced AVL vs. Unsorted Array (ties & range)',
    binaryTreeBridge: SANDBOX_BRIDGES['sim-leaderboard'],
  },
  {
    id: 'sim-autocomplete',
    phase: 2,
    ready: true,
    titleZh: '搜尋框自動補全',
    titleEn: 'Autocomplete Simulator',
    subtitleZh: 'Trie 前綴樹 vs. Array 線性掃描（Unicode 安全）',
    subtitleEn: 'Trie vs. Array linear scan (Unicode-safe)',
    binaryTreeBridge: SANDBOX_BRIDGES['sim-autocomplete'],
  },
];

export function getSandboxEntry(id: SandboxModuleId): SandboxRegistryEntry | undefined {
  return SANDBOX_REGISTRY.find((entry) => entry.id === id);
}
