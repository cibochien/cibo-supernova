import type {
  LevelOrderToken,
  TreeMutationFrame,
  TreeMutationResult,
  TreeNode,
} from './types';

function compareValues(a: string, b: string): number {
  const numA = Number(a);
  const numB = Number(b);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && a.trim() !== '' && b.trim() !== '') {
    if (numA < numB) {
      return -1;
    }
    if (numA > numB) {
      return 1;
    }
    return 0;
  }
  return a.localeCompare(b);
}

/**
 * 將二元樹序列化為精簡層序陣列（與 buildBinaryTreeFromLevelOrder 完全對應）。
 * 時間複雜度：O(N)
 * 空間複雜度：O(N)
 */
export function serializeTreeToLevelOrder(
  root: TreeNode | null,
): readonly LevelOrderToken[] {
  if (!root) {
    return [];
  }

  const tokens: LevelOrderToken[] = [root.value];
  const queue: TreeNode[] = [root];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (!current) {
      continue;
    }

    if (current.left) {
      tokens.push(current.left.value);
      queue.push(current.left);
    } else {
      tokens.push(null);
    }

    if (current.right) {
      tokens.push(current.right.value);
      queue.push(current.right);
    } else {
      tokens.push(null);
    }
  }

  while (tokens.length > 0 && tokens[tokens.length - 1] === null) {
    tokens.pop();
  }

  return tokens;
}

interface MutableNode {
  id: string;
  value: string;
  left: MutableNode | null;
  right: MutableNode | null;
}

function cloneTree(root: TreeNode | null): MutableNode | null {
  if (!root) {
    return null;
  }
  const clonedRoot: MutableNode = {
    id: root.id,
    value: root.value,
    left: null,
    right: null,
  };
  const queue: Array<{ src: TreeNode; dst: MutableNode }> = [
    { src: root, dst: clonedRoot },
  ];
  let head = 0;

  while (head < queue.length) {
    const pair = queue[head];
    head += 1;
    if (!pair) {
      continue;
    }
    if (pair.src.left) {
      const leftCopy: MutableNode = {
        id: pair.src.left.id,
        value: pair.src.left.value,
        left: null,
        right: null,
      };
      pair.dst.left = leftCopy;
      queue.push({ src: pair.src.left, dst: leftCopy });
    }
    if (pair.src.right) {
      const rightCopy: MutableNode = {
        id: pair.src.right.id,
        value: pair.src.right.value,
        left: null,
        right: null,
      };
      pair.dst.right = rightCopy;
      queue.push({ src: pair.src.right, dst: rightCopy });
    }
  }

  return clonedRoot;
}

/**
 * 產生二元搜尋樹 (BST) 插入節點的逐幀動畫快照。
 * 時間複雜度：O(h + N)（搜尋路徑 O(h) + 序列化結果 O(N)）
 */
export function computeBstInsertAnimation(
  root: TreeNode | null,
  rawValue: string,
): TreeMutationResult {
  const targetValue = rawValue.trim();
  const beforeTokens = serializeTreeToLevelOrder(root);

  if (!targetValue) {
    return {
      operation: 'insert',
      targetValue,
      changed: false,
      finalTokens: beforeTokens,
      frames: [],
    };
  }

  if (!root) {
    const finalTokens: LevelOrderToken[] = [targetValue];
    return {
      operation: 'insert',
      targetValue,
      changed: true,
      finalTokens,
      frames: [
        {
          stepIndex: 0,
          tokens: finalTokens,
          activeNodeId: 'node-0',
          activeValue: targetValue,
          note: `空樹插入：建立根節點「${targetValue}」！`,
          tone: 'found',
        },
      ],
    };
  }

  const cloned = cloneTree(root);
  const frames: TreeMutationFrame[] = [];
  let cursor = cloned;

  while (cursor !== null) {
    const cmp = compareValues(targetValue, cursor.value);
    if (cmp === 0) {
      frames.push({
        stepIndex: frames.length,
        tokens: beforeTokens,
        activeNodeId: cursor.id,
        activeValue: cursor.value,
        note: `節點「${targetValue}」已存在，BST 不重複插入。`,
        tone: 'not-found',
      });
      return {
        operation: 'insert',
        targetValue,
        changed: false,
        finalTokens: beforeTokens,
        frames,
      };
    }

    if (cmp < 0) {
      frames.push({
        stepIndex: frames.length,
        tokens: beforeTokens,
        activeNodeId: cursor.id,
        activeValue: cursor.value,
        note: `${targetValue} < ${cursor.value}，往左子樹尋找空位`,
        tone: 'step',
      });
      if (!cursor.left) {
        cursor.left = { id: 'inserted', value: targetValue, left: null, right: null };
        const finalTokens = serializeTreeToLevelOrder(cloned);
        frames.push({
          stepIndex: frames.length,
          tokens: finalTokens,
          activeNodeId: null,
          activeValue: targetValue,
          note: `找到空位！將「${targetValue}」插入為「${cursor.value}」的左子節點。`,
          tone: 'found',
        });
        return {
          operation: 'insert',
          targetValue,
          changed: true,
          finalTokens,
          frames,
        };
      }
      cursor = cursor.left;
    } else {
      frames.push({
        stepIndex: frames.length,
        tokens: beforeTokens,
        activeNodeId: cursor.id,
        activeValue: cursor.value,
        note: `${targetValue} > ${cursor.value}，往右子樹尋找空位`,
        tone: 'step',
      });
      if (!cursor.right) {
        cursor.right = { id: 'inserted', value: targetValue, left: null, right: null };
        const finalTokens = serializeTreeToLevelOrder(cloned);
        frames.push({
          stepIndex: frames.length,
          tokens: finalTokens,
          activeNodeId: null,
          activeValue: targetValue,
          note: `找到空位！將「${targetValue}」插入為「${cursor.value}」的右子節點。`,
          tone: 'found',
        });
        return {
          operation: 'insert',
          targetValue,
          changed: true,
          finalTokens,
          frames,
        };
      }
      cursor = cursor.right;
    }
  }

  return {
    operation: 'insert',
    targetValue,
    changed: false,
    finalTokens: beforeTokens,
    frames,
  };
}

/**
 * 產生二元搜尋樹 (BST) 刪除節點的逐幀動畫快照（支援葉節點、單子節點、雙子節點找中序後繼）。
 * 時間複雜度：O(h + N)
 */
export function computeBstDeleteAnimation(
  root: TreeNode | null,
  rawValue: string,
): TreeMutationResult {
  const targetValue = rawValue.trim();
  const beforeTokens = serializeTreeToLevelOrder(root);

  if (!root || !targetValue) {
    return {
      operation: 'delete',
      targetValue,
      changed: false,
      finalTokens: beforeTokens,
      frames: [],
    };
  }

  let cloned = cloneTree(root);
  const frames: TreeMutationFrame[] = [];

  let parent: MutableNode | null = null;
  let parentSide: 'left' | 'right' | null = null;
  let cursor: MutableNode | null = cloned;

  while (cursor !== null) {
    const cmp = compareValues(targetValue, cursor.value);
    if (cmp === 0) {
      frames.push({
        stepIndex: frames.length,
        tokens: beforeTokens,
        activeNodeId: cursor.id,
        activeValue: cursor.value,
        note: `找到目標節點「${cursor.value}」，準備執行刪除。`,
        tone: 'found',
      });
      break;
    }

    frames.push({
      stepIndex: frames.length,
      tokens: beforeTokens,
      activeNodeId: cursor.id,
      activeValue: cursor.value,
      note:
        cmp < 0
          ? `${targetValue} < ${cursor.value}，往左子樹找`
          : `${targetValue} > ${cursor.value}，往右子樹找`,
      tone: 'step',
    });

    parent = cursor;
    if (cmp < 0) {
      parentSide = 'left';
      cursor = cursor.left;
    } else {
      parentSide = 'right';
      cursor = cursor.right;
    }
  }

  if (!cursor) {
    frames.push({
      stepIndex: frames.length,
      tokens: beforeTokens,
      activeNodeId: null,
      activeValue: targetValue,
      note: `找不到節點「${targetValue}」，未修改樹結構。`,
      tone: 'not-found',
    });
    return {
      operation: 'delete',
      targetValue,
      changed: false,
      finalTokens: beforeTokens,
      frames,
    };
  }

  // Case 1 & 2: 葉節點或單子節點
  if (!cursor.left || !cursor.right) {
    const replacement = cursor.left ?? cursor.right;
    const caseDesc = !cursor.left && !cursor.right
      ? `「${cursor.value}」為葉節點，直接移除。`
      : `「${cursor.value}」只有單一子節點「${replacement?.value ?? ''}」，由子節點直接頂替。`;

    if (!parent) {
      cloned = replacement;
    } else if (parentSide === 'left') {
      parent.left = replacement;
    } else {
      parent.right = replacement;
    }

    const finalTokens = serializeTreeToLevelOrder(cloned);
    frames.push({
      stepIndex: frames.length,
      tokens: finalTokens,
      activeNodeId: null,
      activeValue: cursor.value,
      note: caseDesc,
      tone: 'delete',
    });

    return {
      operation: 'delete',
      targetValue,
      changed: true,
      finalTokens,
      frames,
    };
  }

  // Case 3: 雙子節點 -> 找右子樹最小節點（中序後繼）
  let succParent: MutableNode = cursor;
  let succ: MutableNode = cursor.right;

  frames.push({
    stepIndex: frames.length,
    tokens: beforeTokens,
    activeNodeId: succ.id,
    activeValue: succ.value,
    note: `「${cursor.value}」有左右兩個子節點，前往右子樹尋找中序後繼（最小值）。`,
    tone: 'step',
  });

  while (succ.left !== null) {
    succParent = succ;
    succ = succ.left;
    frames.push({
      stepIndex: frames.length,
      tokens: beforeTokens,
      activeNodeId: succ.id,
      activeValue: succ.value,
      note: `往左找到更小的後繼候選「${succ.value}」`,
      tone: 'step',
    });
  }

  const deletedVal = cursor.value;
  const succVal = succ.value;
  cursor.value = succVal;
  if (succParent === cursor) {
    succParent.right = succ.right;
  } else {
    succParent.left = succ.right;
  }

  const finalTokens = serializeTreeToLevelOrder(cloned);
  frames.push({
    stepIndex: frames.length,
    tokens: finalTokens,
    activeNodeId: null,
    activeValue: succVal,
    note: `以中序後繼「${succVal}」替換「${deletedVal}」，並移除原後繼節點！`,
    tone: 'delete',
  });

  return {
    operation: 'delete',
    targetValue,
    changed: true,
    finalTokens,
    frames,
  };
}
