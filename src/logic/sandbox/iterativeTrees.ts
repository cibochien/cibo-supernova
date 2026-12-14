export interface BstNode {
  readonly key: number;
  left: BstNode | null;
  right: BstNode | null;
}

export interface AvlNode {
  readonly key: number;
  height: number;
  left: AvlNode | null;
  right: AvlNode | null;
}

export function avlNodeHeight(node: AvlNode | null): number {
  return node ? node.height : 0;
}

function updateAvlHeight(node: AvlNode): void {
  const lh = avlNodeHeight(node.left);
  const rh = avlNodeHeight(node.right);
  node.height = (lh > rh ? lh : rh) + 1;
}

function rotateRight(y: AvlNode): AvlNode {
  const x = y.left;
  if (!x) return y;
  y.left = x.right;
  x.right = y;
  updateAvlHeight(y);
  updateAvlHeight(x);
  return x;
}

function rotateLeft(x: AvlNode): AvlNode {
  const y = x.right;
  if (!y) return x;
  x.right = y.left;
  y.left = x;
  updateAvlHeight(x);
  updateAvlHeight(y);
  return y;
}

function rebalanceAvlNode(node: AvlNode): { readonly next: AvlNode; readonly rotations: number } {
  updateAvlHeight(node);
  const bf = avlNodeHeight(node.left) - avlNodeHeight(node.right);
  if (bf > 1 && node.left) {
    if (avlNodeHeight(node.left.left) < avlNodeHeight(node.left.right)) {
      node.left = rotateLeft(node.left);
      return { next: rotateRight(node), rotations: 2 };
    }
    return { next: rotateRight(node), rotations: 1 };
  }
  if (bf < -1 && node.right) {
    if (avlNodeHeight(node.right.right) < avlNodeHeight(node.right.left)) {
      node.right = rotateRight(node.right);
      return { next: rotateLeft(node), rotations: 2 };
    }
    return { next: rotateLeft(node), rotations: 1 };
  }
  return { next: node, rotations: 0 };
}

export function insertBstIterative(
  root: BstNode | null,
  key: number,
): { readonly root: BstNode; readonly comparisons: number; readonly visited: number; readonly depth: number } {
  const created: BstNode = { key, left: null, right: null };
  if (!root) return { root: created, comparisons: 0, visited: 1, depth: 1 };

  let cur: BstNode = root;
  let comparisons = 0;
  let visited = 1;
  let depth = 1;
  while (true) {
    comparisons += 1;
    if (key < cur.key) {
      if (!cur.left) {
        cur.left = created;
        return { root, comparisons, visited: visited + 1, depth: depth + 1 };
      }
      cur = cur.left;
    } else if (key > cur.key) {
      if (!cur.right) {
        cur.right = created;
        return { root, comparisons, visited: visited + 1, depth: depth + 1 };
      }
      cur = cur.right;
    } else {
      return { root, comparisons, visited, depth };
    }
    visited += 1;
    depth += 1;
  }
}

export function insertAvlIterative(
  root: AvlNode | null,
  key: number,
): { readonly root: AvlNode; readonly comparisons: number; readonly visited: number; readonly rotations: number } {
  const created: AvlNode = { key, height: 1, left: null, right: null };
  if (!root) return { root: created, comparisons: 0, visited: 1, rotations: 0 };

  const path: Array<{ readonly node: AvlNode; readonly dir: 'L' | 'R' }> = [];
  let cur: AvlNode | null = root;
  let comparisons = 0;
  let visited = 0;

  while (cur) {
    visited += 1;
    comparisons += 1;
    if (key < cur.key) {
      path.push({ node: cur, dir: 'L' });
      cur = cur.left;
    } else if (key > cur.key) {
      path.push({ node: cur, dir: 'R' });
      cur = cur.right;
    } else {
      return { root, comparisons, visited, rotations: 0 };
    }
  }

  let child: AvlNode = created;
  let rotations = 0;
  for (let i = path.length - 1; i >= 0; i -= 1) {
    const step = path[i];
    if (!step) continue;
    if (step.dir === 'L') step.node.left = child;
    else step.node.right = child;
    const balanced = rebalanceAvlNode(step.node);
    rotations += balanced.rotations;
    child = balanced.next;
  }
  return { root: child, comparisons, visited: visited + 1, rotations };
}

export function searchTreeIterative(
  root: BstNode | AvlNode | null,
  target: number,
  recordSteps: boolean,
): { readonly found: boolean; readonly comparisons: number; readonly visited: number; readonly steps: readonly number[] } {
  const steps: number[] = [];
  let cur = root;
  let comparisons = 0;
  let visited = 0;
  while (cur) {
    visited += 1;
    comparisons += 1;
    if (recordSteps) steps.push(cur.key);
    if (target === cur.key) {
      return { found: true, comparisons, visited, steps };
    }
    cur = target < cur.key ? cur.left : cur.right;
  }
  return { found: false, comparisons, visited, steps };
}

export function searchArrayLinear(
  arr: readonly number[],
  target: number,
  recordSteps: boolean,
): { readonly found: boolean; readonly comparisons: number; readonly steps: readonly number[] } {
  const steps: number[] = [];
  for (let i = 0; i < arr.length; i += 1) {
    const val = arr[i];
    if (val === undefined) continue;
    if (recordSteps) steps.push(val);
    if (val === target) {
      return { found: true, comparisons: i + 1, steps };
    }
  }
  return { found: false, comparisons: arr.length, steps };
}
