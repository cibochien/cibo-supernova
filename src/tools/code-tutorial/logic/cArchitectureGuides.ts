import type { TutorialLessonId } from './lessons';

export interface CArchitectureStep {
  readonly badge: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly descZh: string;
  readonly descEn: string;
}

export interface CArchitectureGuide {
  readonly headlineZh: string;
  readonly headlineEn: string;
  readonly steps: readonly [CArchitectureStep, CArchitectureStep, CArchitectureStep];
  readonly fullSkeletonC: string;
}

export const C_ARCHITECTURE_GUIDES: Readonly<Record<TutorialLessonId, CArchitectureGuide>> = {
  'binary-tree-basics': {
    headlineZh: 'C 語言二元樹三大核心骨架：struct 自參考指標 ＋ malloc 建節點 ＋ 遞迴三行',
    headlineEn: 'Core C Binary Tree Architecture: Self-referential struct + malloc + 3-line recursion',
    steps: [
      {
        badge: '① struct 定義',
        titleZh: '自參考結構（Self-Referential）',
        titleEn: 'Self-Referential Struct',
        descZh: '每個節點放 int val 與兩個指向自己的指標 struct Node *left, *right，空子樹用 NULL 表示。',
        descEn: 'Store int val with two struct Node *left, *right pointers; empty subtrees are NULL.',
      },
      {
        badge: '② malloc 配置',
        titleZh: '動態配置節點記憶體',
        titleEn: 'Dynamic Allocation via malloc',
        descZh: '寫一支 newNode(val) 用 malloc(sizeof(Node)) 向 Heap 要空間，並初始化 left = right = NULL。',
        descEn: 'Write newNode(val) using malloc(sizeof(Node)) and initialize left = right = NULL.',
      },
      {
        badge: '③ 遞迴走訪',
        titleZh: '終止條件 ＋ N/L/R 排列',
        titleEn: 'Base Case + N/L/R Order',
        descZh: '第一行永遠先寫 if (!root) return;，再調整 printf 與左右遞迴順序即得前／中／後序。',
        descEn: 'Always guard with if (!root) return;, then reorder printf vs left/right calls.',
      },
    ],
    fullSkeletonC: `#include <stdio.h>
#include <stdlib.h>

// ① 定義節點骨架（自參考指標）
typedef struct Node {
    int val;
    struct Node *left;
    struct Node *right;
} Node;

// ② 封裝建節點函式（動態配置 + 初始化 NULL）
Node *newNode(int val) {
    Node *n = (Node *)malloc(sizeof(Node));
    n->val = val;
    n->left = n->right = NULL;
    return n;
}

// ③ 遞迴走訪骨架（改動 printf 位置即切換前/中/後序）
void preorder(Node *root) {
    if (!root) return;          // 終止條件
    printf("%d ", root->val);   // N: 根
    preorder(root->left);       // L: 左子樹
    preorder(root->right);      // R: 右子樹
}

int main(void) {
    Node *root = newNode(10);
    root->left = newNode(5);
    root->right = newNode(15);
    preorder(root); // 輸出: 10 5 15
    return 0;
}`,
  },
  'bst-insert-search': {
    headlineZh: 'C 語言 BST 核心骨架：回傳新子樹根指標，避免指標修改遺失',
    headlineEn: 'Core C BST Architecture: Return updated subtree pointer on insert',
    steps: [
      {
        badge: '① 節點結構',
        titleZh: '沿用二元樹 Node 結構',
        titleEn: 'Same Binary Tree Node',
        descZh: 'BST 與一般二元樹共用完全相同的 struct Node，差別只在於插入與搜尋遵守左小右大規則。',
        descEn: 'BST uses the exact same struct Node; ordering lives in insert/search logic.',
      },
      {
        badge: '② 插入回傳指標',
        titleZh: 'root->left = insertBst(...)',
        titleEn: 'Re-link Returned Pointer',
        descZh: '碰到 NULL 時 return newNode(val)，外層接回指派給 root->left 或 root->right 即可掛上新節點。',
        descEn: 'Return newNode(val) at NULL and assign back to root->left or root->right.',
      },
      {
        badge: '③ 二分剪枝搜尋',
        titleZh: 'O(h) 迴圈或遞迴查找',
        titleEn: 'O(h) Pruned Lookup',
        descZh: '每次比較 target 與 root->val 只往一邊走，用 while (curr) 就能做到 O(1) 空間零爆棧。',
        descEn: 'Branch one side per comparison; a while (curr) loop achieves O(1) space.',
      },
    ],
    fullSkeletonC: `// ① 共用 Node 結構 + newNode()
Node *insertBst(Node *root, int val) {
    if (!root) return newNode(val);          // ② 空位就建立新節點回傳
    if (val < root->val)
        root->left = insertBst(root->left, val);
    else if (val > root->val)
        root->right = insertBst(root->right, val);
    return root;
}

// ③ 迭代搜尋：O(h) 時間、O(1) 額外空間
Node *searchBst(Node *root, int target) {
    Node *curr = root;
    while (curr != NULL) {
        if (target == curr->val) return curr;
        curr = (target < curr->val) ? curr->left : curr->right;
    }
    return NULL;
}`,
  },
  'stack-queue': {
    headlineZh: 'C 語言 Stack / Queue 陣列骨架：top 指標與環狀 front / rear',
    headlineEn: 'Core C Stack & Queue Architecture: top index and circular front/rear',
    steps: [
      {
        badge: '① 陣列 + 索引',
        titleZh: '固定容量陣列封裝成 struct',
        titleEn: 'Fixed Array Inside Struct',
        descZh: '課本最常以 struct 打包 data[MAX] 與索引（top 或 front/rear），避免散落全域變數。',
        descEn: 'Bundle data[MAX] and indices (top or front/rear) in a struct.',
      },
      {
        badge: '② 邊界檢查',
        titleZh: '先判滿／判空防溢位',
        titleEn: 'Check Full / Empty First',
        descZh: 'push 前檢查 top == MAX - 1，pop 前檢查 top == -1，這是 C 語言防陣列越界的基本功。',
        descEn: 'Guard overflow/underflow before indexing to keep C memory safe.',
      },
      {
        badge: '③ 環狀取餘數',
        titleZh: 'Queue 用 (rear + 1) % MAX',
        titleEn: 'Circular Queue Modulo',
        descZh: '佇列改用環狀陣列搭配 % MAX，就能在 O(1) 時間完成 enqueue 與 dequeue 不必搬移元素。',
        descEn: 'Use modulo wrap-around so enqueue/dequeue both run in O(1) time.',
      },
    ],
    fullSkeletonC: `#define MAX 100

// ① Stack 結構（LIFO）
typedef struct {
    int data[MAX];
    int top; // 初始化為 -1
} Stack;

void push(Stack *s, int x) {
    if (s->top < MAX - 1) s->data[++s->top] = x;
}
int pop(Stack *s) {
    return (s->top >= 0) ? s->data[s->top--] : -1;
}

// ③ 環狀 Queue 結構（FIFO）
typedef struct {
    int data[MAX];
    int front, rear; // 初始化皆為 0
} Queue;

void enqueue(Queue *q, int x) {
    q->data[q->rear] = x;
    q->rear = (q->rear + 1) % MAX;
}
int dequeue(Queue *q) {
    int x = q->data[q->front];
    q->front = (q->front + 1) % MAX;
    return x;
}`,
  },
  'linked-list': {
    headlineZh: 'C 語言單向鏈結串列骨架：next 指標串接、走訪指標 p 與 free 釋放',
    headlineEn: 'Core C Linked List Architecture: next pointers, cursor traversal & free()',
    steps: [
      {
        badge: '① ListNode',
        titleZh: '資料欄 ＋ next 指標',
        titleEn: 'Data + next Pointer',
        descZh: '每個節點只需 val 與 struct ListNode *next，尾端節點一定指向 NULL 作為結尾記號。',
        descEn: 'Each node holds val and struct ListNode *next; the tail points to NULL.',
      },
      {
        badge: '② 游標走訪',
        titleZh: '用 p = head 走訪不動原頭指標',
        titleEn: 'Traverse with Cursor p',
        descZh: '千萬不要直接改動 head！用暫存指標 for (ListNode *p = head; p != NULL; p = p->next) 走訪。',
        descEn: 'Never overwrite head directly; walk with a temporary cursor p = p->next.',
      },
      {
        badge: '③ 釋放記憶體',
        titleZh: '先存 next 再 free(p)',
        titleEn: 'Save next Before free()',
        descZh: '釋放整條串列時必須先記住 ListNode *next = p->next，再 free(p)，避免存取已釋放記憶體。',
        descEn: 'Always cache p->next before calling free(p) to avoid use-after-free.',
      },
    ],
    fullSkeletonC: `#include <stdio.h>
#include <stdlib.h>

// ① 定義鏈結節點
typedef struct ListNode {
    int val;
    struct ListNode *next;
} ListNode;

// ② 安全走訪（不破壞 head）
void printList(ListNode *head) {
    for (ListNode *p = head; p != NULL; p = p->next) {
        printf("[%d] -> ", p->val);
    }
    printf("NULL\\n");
}

// ③ 釋放整條串列（先存 next 再 free）
void freeList(ListNode *head) {
    ListNode *p = head;
    while (p != NULL) {
        ListNode *next = p->next;
        free(p);
        p = next;
    }
}`,
  },
  'graph-bfs': {
    headlineZh: 'C 語言圖形鄰接串列 ＋ BFS 骨架：Edge 陣列串列 ＋ visited ＋ Queue',
    headlineEn: 'Core C Graph BFS Architecture: Adjacency list array + visited + Queue',
    steps: [
      {
        badge: '① 鄰接串列',
        titleZh: 'Edge *adj[V] 指標陣列',
        titleEn: 'Array of Edge Head Pointers',
        descZh: '每個頂點 u 對應一條鏈結串列 adj[u]，用頭插法 O(1) 加入邊 (u -> v)。',
        descEn: 'Each vertex u owns a linked list adj[u]; prepend edges in O(1).',
      },
      {
        badge: '② visited 陣列',
        titleZh: '入隊當下立刻標記已訪',
        titleEn: 'Mark Visited on Enqueue',
        descZh: '把鄰居 v 放進 Queue 的同時立刻設 visited[v] = 1，防止同一頂點重複入隊。',
        descEn: 'Set visited[v] = 1 immediately upon enqueueing to prevent duplicates.',
      },
      {
        badge: '③ Queue 層層擴散',
        titleZh: 'while (front < rear) 取出展開',
        titleEn: 'Level-by-Level Queue Loop',
        descZh: '每次從隊頭拿出 u，掃完 adj[u] 所有未訪鄰居並入隊，即得無權圖最短跳數順序。',
        descEn: 'Pop u from queue front and enqueue all unvisited neighbors in adj[u].',
      },
    ],
    fullSkeletonC: `#define MAXV 100

// ① 鄰接串列邊節點
typedef struct Edge {
    int to;
    struct Edge *next;
} Edge;

Edge *adj[MAXV];

void addEdge(int u, int v) {
    Edge *e = (Edge *)malloc(sizeof(Edge));
    e->to = v;
    e->next = adj[u]; // 頭插法 O(1)
    adj[u] = e;
}

// ② + ③ BFS 核心迴圈
void bfs(int start, int n) {
    int visited[MAXV] = {0};
    int q[MAXV], front = 0, rear = 0;

    visited[start] = 1;       // 入隊立刻標記
    q[rear++] = start;

    while (front < rear) {
        int u = q[front++];
        printf("%d ", u);
        for (Edge *e = adj[u]; e != NULL; e = e->next) {
            if (!visited[e->to]) {
                visited[e->to] = 1;
                q[rear++] = e->to;
            }
        }
    }
}`,
  },
};
