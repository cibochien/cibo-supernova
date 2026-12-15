import { useState } from 'react';
import { usePreferences } from './preferences';

interface RuleDefinition {
  readonly id: string;
  readonly keywords: readonly string[];
  readonly titleZh: string;
  readonly titleEn: string;
  readonly formulaZh: string;
  readonly formulaEn: string;
  readonly explainZh: string;
  readonly explainEn: string;
}

const RULE_DEFINITIONS: readonly RuleDefinition[] = [
  {
    id: 'singly-linked-list-bst',
    keywords: ['單向鏈結串列', 'Singly Linked List'],
    titleZh: '為什麼單向鏈結串列不能使用 BST 搜尋？',
    titleEn: 'Why Singly Linked Lists Cannot Use BST Search',
    formulaZh: '單向鏈結串列僅有 next 指標（線性 O(N)）；BST 需要 left / right 雙指標（樹狀 O(log N)）',
    formulaEn: 'Singly Linked List has only one next pointer (linear O(N)); BST requires left/right pointers (O(log N))',
    explainZh:
      'BST 搜尋依賴「比較後往左或往右子樹分枝」來每次淘汰一半節點；單向鏈結串列沒有左右子樹指標也無法隨機存取中間元素，只能從 head 依序線性掃描（請改用 BFS／DFS 或切回樹狀圖／二元樹指標視圖）。',
    explainEn:
      'BST search branches left or right to discard half the remaining nodes each step. A singly linked list only has next pointers and no random access, so it can only scan linearly from head (switch to Tree / Binary Pointers view or use BFS/DFS).',
  },
  {
    id: 'bst',
    keywords: ['BST', '二元搜尋樹', 'Binary Search Tree'],
    titleZh: '二元搜尋樹（BST）排序規則',
    titleEn: 'Binary Search Tree (BST) Ordering Rule',
    formulaZh: '左子樹所有節點 < 當前節點 < 右子樹所有節點',
    formulaEn: 'All Left Subtree < Current Node < All Right Subtree',
    explainZh: '修改或插入數值後若破壞左右子樹大小關係（或重複鍵值），BST 的 O(log N) 二分搜尋就會失效。',
    explainEn: 'Any edit violating left < node < right (or duplicate keys) breaks O(log N) binary search.',
  },
  {
    id: 'max-heap',
    keywords: ['Max-Heap', '最大堆積'],
    titleZh: '最大堆積（Max-Heap）規則',
    titleEn: 'Max-Heap Property',
    formulaZh: '父節點 ≥ 子節點，且必須維持「完全二元樹」形狀',
    formulaEn: 'Parent ≥ Children, and must remain a Complete Binary Tree',
    explainZh: '根節點永遠是最大值；所有層除了最後一層外必須填滿，且最後一層須由左至右連續排列。',
    explainEn: 'The root is always the maximum; every level except the last is full, filled left-to-right.',
  },
  {
    id: 'min-heap',
    keywords: ['Min-Heap', '最小堆積'],
    titleZh: '最小堆積（Min-Heap）規則',
    titleEn: 'Min-Heap Property',
    formulaZh: '父節點 ≤ 子節點，且必須維持「完全二元樹」形狀',
    formulaEn: 'Parent ≤ Children, and must remain a Complete Binary Tree',
    explainZh: '根節點永遠是最小值；若任意父節點大於子節點或出現缺口，即違反堆積定義。',
    explainEn: 'The root is always the minimum; if any parent exceeds a child or leaves a gap, the heap is invalid.',
  },
  {
    id: 'cycle',
    keywords: ['成環', '自環', 'cycle', 'self', 'itself'],
    titleZh: '樹／圖無環與防自環規則',
    titleEn: 'Acyclic & No Self-Loop Rule',
    formulaZh: '樹不可有環路（父不能指向自己的後代）；節點不可連回自己',
    formulaEn: 'Trees must be acyclic (no ancestor→descendant loop); no self-loops',
    explainZh: '一旦形成環路，樹的父子層級就會無限循環，導致走訪與排版失去起點與終點。',
    explainEn: 'A cycle breaks parent-child hierarchy and causes infinite loops during traversal or layout.',
  },
  {
    id: 'negative-weight',
    keywords: ['負權重', 'negative', 'Dijkstra'],
    titleZh: 'Dijkstra 最短路徑前提',
    titleEn: 'Dijkstra Shortest Path Precondition',
    formulaZh: '所有邊權重 w ≥ 0（不支援負權重邊）',
    formulaEn: 'All edge weights must satisfy w ≥ 0',
    explainZh: 'Dijkstra 假設「已確定最短距離的節點不會再被後續路徑縮短」，負權重邊會推翻此貪婪假設。',
    explainEn: 'Dijkstra greedily locks finalized distances; negative weights can shorten already-finalized paths.',
  },
  {
    id: 'mst',
    keywords: ['連通', '有向', 'Prim', 'Kruskal', 'MST', 'disconnected', 'directed'],
    titleZh: '最小生成樹（MST）前提',
    titleEn: 'Minimum Spanning Tree (MST) Precondition',
    formulaZh: '必須是「無向」且「連通」的加權圖',
    formulaEn: 'Must be an Undirected and Connected weighted graph',
    explainZh: 'Prim 與 Kruskal 透過 V − 1 條無向邊串連所有節點；若圖不連通或為有向圖，無法構成標準 MST。',
    explainEn: 'Prim and Kruskal connect all V nodes with V − 1 undirected edges; disconnected or directed graphs are invalid.',
  },
];

export type BannerTone = 'error' | 'success';

const ERROR_KEYWORDS: readonly string[] = [
  '無法',
  '不可',
  '不能',
  '違反',
  '失敗',
  '錯誤',
  '為空',
  '不存在',
  '重複',
  '成環',
  '自環',
  '負權重',
  '不連通',
  '請先',
  '請輸入',
  '找不到',
  '無效',
  '不支援',
  '不合法',
  '不符',
  '超過',
  '上限',
  '沒有此功能',
  '皮在癢',
  'cannot',
  "can't",
  'invalid',
  'error',
  'fail',
  'violat',
  'empty',
  'duplicate',
  'cycle',
  'self-loop',
  'itself',
  'negative',
  'disconnected',
  'not found',
  'not available',
  'stop poking',
  'already exists',
  'must be',
  'unable',
  'please',
  'unsupported',
];

export function detectBannerTone(message: string): BannerTone {
  const lower = message.toLowerCase();
  return ERROR_KEYWORDS.some((kw) => lower.includes(kw)) ? 'error' : 'success';
}

export function matchRuleDefinition(message: string): RuleDefinition | null {
  const lower = message.toLowerCase();
  for (const rule of RULE_DEFINITIONS) {
    if (rule.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return rule;
    }
  }
  return null;
}

interface RuleViolationBannerProps {
  readonly message: string | null;
  readonly tone?: BannerTone;
  readonly onDismiss?: () => void;
}

/**
 * 跨工具共用「操作狀態與規則定義」直覺提示條：
 * - 成功操作顯示綠色勾勾，若命中規則關鍵字仍提供一鍵展開規則定義。
 * - 錯誤／違規操作顯示紅色驚嘆號，提供「錯在哪？看規則定義」。
 */
export function RuleViolationBanner({ message, tone, onDismiss }: RuleViolationBannerProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [expanded, setExpanded] = useState(false);

  if (!message) return null;
  const matchedRule = matchRuleDefinition(message);
  const resolvedTone: BannerTone = tone ?? detectBannerTone(message);
  const isSuccess = resolvedTone === 'success';

  return (
    <div
      className={
        isSuccess
          ? 'border-b border-emerald-200 bg-emerald-50/95 px-4 py-2 text-xs text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/80 dark:text-emerald-100'
          : 'border-b border-rose-200 bg-rose-50/95 px-4 py-2 text-xs text-rose-900 dark:border-rose-800/80 dark:bg-rose-950/80 dark:text-rose-100'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          {isSuccess ? (
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white"
            >
              ✓
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white"
            >
              !
            </span>
          )}
          <span>{message}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {matchedRule ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className={
                isSuccess
                  ? 'rounded-full border border-emerald-300 bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                  : 'rounded-full border border-rose-300 bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-700 dark:bg-rose-900/60 dark:text-rose-200'
              }
            >
              {expanded
                ? isEn
                  ? 'Hide Rule ▴'
                  : '收合規則 ▴'
                : isSuccess
                  ? isEn
                    ? 'View Rule ▾'
                    : '看規則定義 ▾'
                  : isEn
                    ? 'Why? View Rule ▾'
                    : '錯在哪？看規則定義 ▾'}
            </button>
          ) : null}
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={isEn ? 'Dismiss' : '關閉提示'}
              className={
                isSuccess
                  ? 'rounded-full px-1.5 py-0.5 text-emerald-600 hover:bg-emerald-200/60 dark:text-emerald-300'
                  : 'rounded-full px-1.5 py-0.5 text-rose-500 hover:bg-rose-200/60 dark:text-rose-300'
              }
            >
              ×
            </button>
          ) : null}
        </div>
      </div>

      {matchedRule && expanded ? (
        <div
          className={
            isSuccess
              ? 'mt-2 rounded-xl border border-emerald-200/80 bg-white/90 p-2.5 text-[11px] text-slate-700 shadow-xs dark:border-emerald-800/70 dark:bg-slate-900/90 dark:text-slate-200'
              : 'mt-2 rounded-xl border border-rose-200/80 bg-white/90 p-2.5 text-[11px] text-slate-700 shadow-xs dark:border-rose-800/70 dark:bg-slate-900/90 dark:text-slate-200'
          }
        >
          <div
            className={
              isSuccess
                ? 'font-bold text-emerald-700 dark:text-emerald-300'
                : 'font-bold text-rose-700 dark:text-rose-300'
            }
          >
            {isEn ? matchedRule.titleEn : matchedRule.titleZh}
          </div>
          <div
            className={
              isSuccess
                ? 'mt-1 rounded-md bg-emerald-50 px-2 py-1 font-mono text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                : 'mt-1 rounded-md bg-rose-50 px-2 py-1 font-mono text-[11px] font-bold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
            }
          >
            {isEn ? matchedRule.formulaEn : matchedRule.formulaZh}
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
            {isEn ? matchedRule.explainEn : matchedRule.explainZh}
          </p>
        </div>
      ) : null}
    </div>
  );
}
