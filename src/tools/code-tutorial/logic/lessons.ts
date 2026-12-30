export type TutorialLessonId =
  | 'binary-tree-basics'
  | 'bst-insert-search'
  | 'stack-queue'
  | 'linked-list'
  | 'graph-bfs';

export interface CodeTutorialLesson {
  readonly id: TutorialLessonId;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly levelZh: string;
  readonly levelEn: string;
  readonly summaryZh: string;
  readonly summaryEn: string;
  readonly challengeZh: string;
  readonly challengeEn: string;
  readonly starterJs: string;
  readonly referenceC: string;
  readonly referencePy: string;
}

export const CODE_TUTORIAL_LESSONS: readonly CodeTutorialLesson[] = [
  {
    id: 'binary-tree-basics',
    titleZh: '1. 二元樹節點與前／中／後序走訪',
    titleEn: '1. Binary Tree & Pre/In/Post Traversal',
    levelZh: '新手入門',
    levelEn: 'Beginner',
    summaryZh: '每個節點只要存「數值 val、左子節點 left、右子節點 right」，再用 3 行遞迴就能走遍整棵樹！',
    summaryEn: 'Each node only stores val, left, and right — 3 lines of recursion traverse the entire tree.',
    challengeZh: '試著幫節點 15 加上一個右子節點 20，並觀察三種走訪順序的變化！',
    challengeEn: 'Try adding a right child 20 under node 15 and watch how the 3 orders change!',
    starterJs: `// 建立二元樹節點的工廠函式
function createNode(val, left = null, right = null) {
  return { val, left, right };
}

// 組合一棵小樹：    10
//                 /  \\
//                5    15
//               / \\
//              3   7
const root = createNode(
  10,
  createNode(5, createNode(3), createNode(7)),
  createNode(15)
);

function preorder(node, out = []) {
  if (!node) return out;
  out.push(node.val);          // N: 先印根
  preorder(node.left, out);    // L: 再走左
  preorder(node.right, out);   // R: 最後走右
  return out;
}

function inorder(node, out = []) {
  if (!node) return out;
  inorder(node.left, out);     // L
  out.push(node.val);          // N
  inorder(node.right, out);    // R
  return out;
}

function postorder(node, out = []) {
  if (!node) return out;
  postorder(node.left, out);   // L
  postorder(node.right, out);  // R
  out.push(node.val);          // N
  return out;
}

console.log("前序 (NLR):", preorder(root).join(" -> "));
console.log("中序 (LNR):", inorder(root).join(" -> "));
console.log("後序 (LRN):", postorder(root).join(" -> "));`,
    referenceC: `typedef struct Node {
    int val;
    struct Node *left, *right;
} Node;

void preorder(Node *root) {
    if (!root) return;
    printf("%d ", root->val); // N
    preorder(root->left);     // L
    preorder(root->right);    // R
}`,
    referencePy: `class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def preorder(node):
    if not node:
        return []
    return [node.val] + preorder(node.left) + preorder(node.right)`,
  },
  {
    id: 'bst-insert-search',
    titleZh: '2. 二元搜尋樹（BST）插入與搜尋',
    titleEn: '2. Binary Search Tree (BST) Insert & Search',
    levelZh: '核心必學',
    levelEn: 'Core',
    summaryZh: '遵守「左子樹 < 根節點 < 右子樹」，每次比較就能砍掉一半搜尋範圍，中序走訪剛好由小排到大！',
    summaryEn: 'Keeping left < root < right halves the search space each step, and in-order traversal is sorted.',
    challengeZh: '試著在 nums 陣列多加入 42 和 18，再搜尋 42 看看路徑走了幾步！',
    challengeEn: 'Add 42 and 18 to nums, then search for 42 to see the comparison path!',
    starterJs: `function insertBst(root, val) {
  if (!root) return { val, left: null, right: null };
  if (val < root.val) {
    root.left = insertBst(root.left, val);
  } else if (val > root.val) {
    root.right = insertBst(root.right, val);
  }
  return root;
}

function searchBst(root, target, path = []) {
  if (!root) return { found: false, path };
  path.push(root.val);
  if (target === root.val) return { found: true, path };
  return target < root.val
    ? searchBst(root.left, target, path)
    : searchBst(root.right, target, path);
}

function inorder(node, out = []) {
  if (!node) return out;
  inorder(node.left, out);
  out.push(node.val);
  inorder(node.right, out);
  return out;
}

let tree = null;
const nums = [50, 30, 70, 20, 40, 60, 80];
for (const n of nums) tree = insertBst(tree, n);

console.log("中序排序結果:", inorder(tree).join(", "));
const res = searchBst(tree, 40);
console.log("搜尋 40:", res.found ? "找到了!" : "不存在", "| 路徑:", res.path.join(" -> "));`,
    referenceC: `Node* insertBst(Node *root, int val) {
    if (!root) return newNode(val);
    if (val < root->val) root->left = insertBst(root->left, val);
    else if (val > root->val) root->right = insertBst(root->right, val);
    return root;
}`,
    referencePy: `def insert_bst(root, val):
    if not root:
        return Node(val)
    if val < root.val:
        root.left = insert_bst(root.left, val)
    elif val > root.val:
        root.right = insert_bst(root.right, val)
    return root`,
  },
  {
    id: 'stack-queue',
    titleZh: '3. 堆疊（Stack）與佇列（Queue）',
    titleEn: '3. Stack (LIFO) & Queue (FIFO)',
    levelZh: '新手入門',
    levelEn: 'Beginner',
    summaryZh: '堆疊像疊盤子「後進先出 (LIFO)」，佇列像排隊買飲料「先進先出 (FIFO)」，是 DFS 與 BFS 的核心引擎。',
    summaryEn: 'Stack is Last-In-First-Out (DFS), while Queue is First-In-First-Out (BFS).',
    challengeZh: '試著多推入一個 "D"，比較堆疊與佇列彈出的順序差別！',
    challengeEn: 'Push/enqueue "D" and compare the pop vs dequeue output order!',
    starterJs: `// 1. 堆疊 Stack (後進先出 LIFO)
const stack = [];
stack.push("A");
stack.push("B");
stack.push("C");
console.log("Stack 彈出順序:");
while (stack.length > 0) {
  console.log("  pop ->", stack.pop());
}

// 2. 佇列 Queue (先進先出 FIFO)
const queue = [];
queue.push("A");
queue.push("B");
queue.push("C");
console.log("Queue 出列順序:");
while (queue.length > 0) {
  console.log("  dequeue ->", queue.shift());
}`,
    referenceC: `// 陣列實作 Stack
int stack[100], top = -1;
stack[++top] = 10;      // push
int x = stack[top--];   // pop`,
    referencePy: `from collections import deque

stack = ["A", "B", "C"]
print(stack.pop())      # LIFO -> C

queue = deque(["A", "B", "C"])
print(queue.popleft())  # FIFO -> A`,
  },
  {
    id: 'linked-list',
    titleZh: '4. 單向鏈結串列（Linked List）',
    titleEn: '4. Singly Linked List',
    levelZh: '基礎指標',
    levelEn: 'Fundamentals',
    summaryZh: '不靠連續陣列，而是讓每個節點用 next 指標牽起下一個節點，走到 null 就代表尾巴！',
    summaryEn: 'Nodes link together via next references instead of contiguous array indices until null.',
    challengeZh: '試著在尾巴再串接一個數值 40 的節點，並印出整條串列！',
    challengeEn: 'Append a new node with value 40 to the tail and print the updated list!',
    starterJs: `function createListNode(val, next = null) {
  return { val, next };
}

// 建立 HEAD -> [10] -> [20] -> [30] -> NULL
const head = createListNode(10, createListNode(20, createListNode(30)));

function printList(node) {
  const parts = [];
  let curr = node;
  while (curr !== null) {
    parts.push("[" + curr.val + "]");
    curr = curr.next;
  }
  parts.push("NULL");
  return "HEAD -> " + parts.join(" -> ");
}

console.log(printList(head));`,
    referenceC: `typedef struct ListNode {
    int val;
    struct ListNode *next;
} ListNode;

for (ListNode *p = head; p != NULL; p = p->next) {
    printf("%d -> ", p->val);
}`,
    referencePy: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

curr = head
while curr:
    print(curr.val, end=" -> ")
    curr = curr.next`,
  },
  {
    id: 'graph-bfs',
    titleZh: '5. 圖形鄰接串列與 BFS 廣度優先搜尋',
    titleEn: '5. Graph Adjacency List & BFS',
    levelZh: '進階銜接',
    levelEn: 'Intermediate',
    summaryZh: '用物件存每個頂點的鄰居清單（鄰接串列），搭配 Queue 與 visited 集合就能由近到遠走訪整張圖。',
    summaryEn: 'Represent graphs with an adjacency list object and use a Queue + visited Set for level-by-level BFS.',
    challengeZh: '試著把起點從 "A" 改成 "C"，觀察 BFS 造訪順序如何變化！',
    challengeEn: 'Change the start vertex from "A" to "C" and inspect the new BFS order!',
    starterJs: `const graph = {
  A: ["B", "C"],
  B: ["A", "D", "E"],
  C: ["A", "F"],
  D: ["B"],
  E: ["B", "F"],
  F: ["C", "E"],
};

function bfs(adj, start) {
  const visited = new Set([start]);
  const queue = [start];
  const order = [];

  while (queue.length > 0) {
    const u = queue.shift();
    order.push(u);
    for (const v of adj[u] || []) {
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
      }
    }
  }
  return order;
}

console.log("BFS 走訪順序 (起點 A):", bfs(graph, "A").join(" -> "));`,
    referenceC: `// 以鄰接串列 + Queue 實作 BFS
visited[start] = 1;
enqueue(q, start);
while (!isEmpty(q)) {
    int u = dequeue(q);
    for (Edge *e = adj[u]; e; e = e->next)
        if (!visited[e->to]) { visited[e->to] = 1; enqueue(q, e->to); }
}`,
    referencePy: `from collections import deque

def bfs(adj, start):
    visited, q, order = {start}, deque([start]), []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj.get(u, []):
            if v not in visited:
                visited.add(v)
                q.append(v)
    return order`,
  },
];

export function getCodeTutorialLesson(id: TutorialLessonId): CodeTutorialLesson {
  return CODE_TUTORIAL_LESSONS.find((l) => l.id === id) ?? CODE_TUTORIAL_LESSONS[0]!;
}

/**
 * 根據目前單元、使用者程式碼與執行結果，組裝可直接貼給 AI 導師請教的提示詞。
 */
export function buildAiTutorPrompt(args: {
  readonly lesson: CodeTutorialLesson;
  readonly code: string;
  readonly outputLines: readonly string[];
  readonly errorMessage: string | null;
  readonly isEn: boolean;
}): string {
  const { lesson, code, outputLines, errorMessage, isEn } = args;
  const outputBlock = errorMessage
    ? errorMessage
    : outputLines.length > 0
      ? outputLines.join('\n')
      : isEn
        ? '(No output yet)'
        : '（目前尚無輸出）';

  if (isEn) {
    return [
      `I am a beginner learning data structures: "${lesson.titleEn}".`,
      `Please act as a patient tutor: explain step by step in plain language, guide me with hints instead of only dumping the final answer, and point out any bugs or improvements.`,
      '',
      'My current JavaScript code:',
      '```js',
      code.trim(),
      '```',
      '',
      errorMessage ? 'Error I got:' : 'Output I got:',
      outputBlock,
      '',
      'My question: <type what confused you here, e.g. why does recursion stop at !node?>',
    ].join('\n');
  }

  return [
    `我是資料結構新手，正在練習「${lesson.titleZh}」。`,
    `請你當我的程式導師，用最白話、循序漸進的方式一步步教我（先給觀念提示再講解法，不要只丟整段答案），並幫我檢查下面這段程式碼有沒有問題或可以寫得更好：`,
    '',
    '我目前的 JavaScript 程式碼：',
    '```js',
    code.trim(),
    '```',
    '',
    errorMessage ? '執行時遇到的錯誤：' : '目前的執行結果：',
    outputBlock,
    '',
    '我想請教的問題：<在這裡寫下你卡住的地方，例如：為什麼遞迴要先寫 if (!node) return？>',
  ].join('\n');
}
