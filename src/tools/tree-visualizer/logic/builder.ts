import type { BuildTreeResult, LevelOrderToken, TreeNode } from './types';

interface QueueItem {
  readonly node: TreeNode;
  readonly depth: number;
}

/**
 * 依據「精簡層序格式」（Compact Level-Order，遇 null 不佔後續子節點位置）建立二元樹。
 * 使用索引指標佇列避免 Array.shift() 造成 O(N^2)。
 *
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function buildBinaryTreeFromLevelOrder(
  tokens: readonly LevelOrderToken[]
): BuildTreeResult {
  const firstToken = tokens[0];
  if (tokens.length === 0 || firstToken === undefined || firstToken === null) {
    return { root: null, nodeCount: 0, height: 0 };
  }

  let nextId = 0;
  const createNode = (value: string): TreeNode => {
    nextId += 1;
    return {
      id: `node-${nextId}`,
      value,
      left: null,
      right: null,
    };
  };

  const root = createNode(firstToken);
  const queue: QueueItem[] = [{ node: root, depth: 1 }];
  let head = 0;
  let tokenIndex = 1;
  let nodeCount = 1;
  let maxHeight = 1;

  while (head < queue.length && tokenIndex < tokens.length) {
    const current = queue[head];
    head += 1;
    if (!current) {
      break;
    }

    // 左子節點
    if (tokenIndex < tokens.length) {
      const leftToken = tokens[tokenIndex];
      tokenIndex += 1;
      if (leftToken !== undefined && leftToken !== null) {
        const leftNode = createNode(leftToken);
        current.node.left = leftNode;
        const childDepth = current.depth + 1;
        nodeCount += 1;
        if (childDepth > maxHeight) {
          maxHeight = childDepth;
        }
        queue.push({ node: leftNode, depth: childDepth });
      }
    }

    // 右子節點
    if (tokenIndex < tokens.length) {
      const rightToken = tokens[tokenIndex];
      tokenIndex += 1;
      if (rightToken !== undefined && rightToken !== null) {
        const rightNode = createNode(rightToken);
        current.node.right = rightNode;
        const childDepth = current.depth + 1;
        nodeCount += 1;
        if (childDepth > maxHeight) {
          maxHeight = childDepth;
        }
        queue.push({ node: rightNode, depth: childDepth });
      }
    }
  }

  return { root, nodeCount, height: maxHeight };
}
