import type { TraversalOrder, TraversalStep, TreeNode } from './types';

/**
 * 計算二元樹的四種標準走訪序列（全採迭代實作，避免極端斜樹遞迴爆棧）。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function computeTraversalSteps(
  root: TreeNode | null,
  order: TraversalOrder,
): readonly TraversalStep[] {
  if (!root) {
    return [];
  }

  const visitedNodes: TreeNode[] = [];

  if (order === 'preorder') {
    const stack: TreeNode[] = [root];
    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) {
        continue;
      }
      visitedNodes.push(current);
      if (current.right) {
        stack.push(current.right);
      }
      if (current.left) {
        stack.push(current.left);
      }
    }
  } else if (order === 'inorder') {
    const stack: TreeNode[] = [];
    let current: TreeNode | null = root;
    while (current !== null || stack.length > 0) {
      while (current !== null) {
        stack.push(current);
        current = current.left;
      }
      const popped = stack.pop();
      if (!popped) {
        break;
      }
      visitedNodes.push(popped);
      current = popped.right;
    }
  } else if (order === 'postorder') {
    const stack: Array<{ node: TreeNode; expanded: boolean }> = [
      { node: root, expanded: false },
    ];
    while (stack.length > 0) {
      const entry = stack.pop();
      if (!entry) {
        continue;
      }
      if (entry.expanded) {
        visitedNodes.push(entry.node);
      } else {
        stack.push({ node: entry.node, expanded: true });
        if (entry.node.right) {
          stack.push({ node: entry.node.right, expanded: false });
        }
        if (entry.node.left) {
          stack.push({ node: entry.node.left, expanded: false });
        }
      }
    }
  } else {
    // levelorder: 使用 head 指標避免 Array.shift() 造成 O(N^2)
    const queue: TreeNode[] = [root];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      if (!current) {
        continue;
      }
      visitedNodes.push(current);
      if (current.left) {
        queue.push(current.left);
      }
      if (current.right) {
        queue.push(current.right);
      }
    }
  }

  return visitedNodes.map((node, index) => ({
    nodeId: node.id,
    value: node.value,
    stepIndex: index,
  }));
}
