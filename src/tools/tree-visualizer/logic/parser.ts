import type { LevelOrderToken, ParseResult } from './types';

const NULL_KEYWORDS = new Set(['null', 'none', 'nil', 'undefined', '-']);

/**
 * 將手動輸入或 .txt 檔案內容解析為精簡層序 token 陣列。
 * 容錯：UTF-8 BOM、前後中括號 [...]、逗號（半形／全形）、空白、換行，以及 null/None/nil/- 空節點。
 *
 * 時間複雜度：O(L)，L 為輸入字串長度
 * 空間複雜度：O(N)，N 為 token 數量
 */
export function parseTreeText(rawText: string): ParseResult {
  // 移除 UTF-8 BOM 與前後空白
  let normalized = rawText.replace(/^\uFEFF/, '').trim();

  if (normalized.length === 0) {
    return { tokens: [], nonNullCount: 0 };
  }

  // 若整段被 [ ... ] 包裹，剝除外層中括號
  if (normalized.startsWith('[') && normalized.endsWith(']')) {
    normalized = normalized.slice(1, -1).trim();
  }

  if (normalized.length === 0) {
    return { tokens: [], nonNullCount: 0 };
  }

  // 統一將全形逗號、分號、半形逗號與各種空白／換行視為分隔符
  const rawParts = normalized.split(/[\s,，;]+/);
  const tokens: LevelOrderToken[] = [];
  let nonNullCount = 0;

  for (const part of rawParts) {
    if (part.length === 0) {
      continue;
    }

    // 剝除成對引號（例如 "A" 或 'A'）
    const cleaned =
      (part.startsWith('"') && part.endsWith('"') && part.length >= 2) ||
      (part.startsWith("'") && part.endsWith("'") && part.length >= 2)
        ? part.slice(1, -1).trim()
        : part;

    if (cleaned.length === 0 || NULL_KEYWORDS.has(cleaned.toLowerCase())) {
      tokens.push(null);
    } else {
      tokens.push(cleaned);
      nonNullCount += 1;
    }
  }

  return { tokens, nonNullCount };
}

/**
 * 將精簡層序 token 陣列格式化為易讀文字（供隨機產生後同步顯示於輸入框）。
 * 時間複雜度：O(N)，空間複雜度：O(N)
 */
export function formatLevelOrderTokens(tokens: readonly LevelOrderToken[]): string {
  return tokens.map((token) => (token === null ? 'null' : token)).join(', ');
}
