import { err, ok, type Result } from '../../../shell/result';
import type { LevelOrderToken, ParseResult } from './types';

export type TreeParseError = 'EMPTY_INPUT' | 'ROOT_IS_NULL';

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

  // 若為合法 JSON 陣列（例如 [1, null, "A B"]），優先以 JSON.parse 精準解析
  if (normalized.startsWith('[') && normalized.endsWith(']')) {
    try {
      const parsed: unknown = JSON.parse(normalized);
      if (Array.isArray(parsed)) {
        const tokens: LevelOrderToken[] = [];
        let nonNullCount = 0;
        for (const item of parsed) {
          if (item === null || item === undefined) {
            tokens.push(null);
            continue;
          }
          const str = String(item).trim();
          if (str.length === 0 || NULL_KEYWORDS.has(str.toLowerCase())) {
            tokens.push(null);
          } else {
            tokens.push(str);
            nonNullCount += 1;
          }
        }
        return { tokens, nonNullCount };
      }
    } catch {
      // 非標準 JSON（例如 [A, B, null]），退回容錯文字解析
    }
    normalized = normalized.slice(1, -1).trim();
  }

  if (normalized.length === 0) {
    return { tokens: [], nonNullCount: 0 };
  }

  // 若包含明確分隔符（半形／全形逗號或分號），保留連續分隔符間的空欄位為 null（相容 CSV 如 1,,2），
  // 同時對未加引號的單元格也容許以空白再切分（相容混用如 "10, 5 15 3"）
  const hasExplicitDelimiter = /[,，;]/.test(normalized);
  const rawParts = hasExplicitDelimiter
    ? normalized
        .split(/\r?\n/)
        .flatMap((line) => {
          const trimmedLine = line.trim();
          if (trimmedLine.length === 0) {
            return [];
          }
          return trimmedLine.split(/[,，;]/).flatMap((rawCell) => {
            const cell = rawCell.trim();
            if (cell.length === 0) {
              return [''];
            }
            const isQuoted =
              (cell.startsWith('"') && cell.endsWith('"') && cell.length >= 2) ||
              (cell.startsWith("'") && cell.endsWith("'") && cell.length >= 2);
            return isQuoted ? [cell] : cell.split(/\s+/);
          });
        })
    : normalized.split(/\s+/);

  const tokens: LevelOrderToken[] = [];
  let nonNullCount = 0;

  for (const part of rawParts) {
    if (part.length === 0) {
      if (hasExplicitDelimiter) {
        tokens.push(null);
      }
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
 * 型別安全版解析器：以 Result<ParseResult, TreeParseError> 明確區分空輸入與根節點為 null。
 * 時間複雜度：O(L)，空間複雜度：O(N)
 */
export function parseTreeTextSafe(rawText: string): Result<ParseResult, TreeParseError> {
  const parsed = parseTreeText(rawText);
  if (parsed.tokens.length === 0) {
    return err('EMPTY_INPUT');
  }
  if (parsed.tokens[0] === null) {
    return err('ROOT_IS_NULL');
  }
  return ok(parsed);
}

/**
 * 將精簡層序 token 陣列格式化為易讀文字（供隨機產生後同步顯示於輸入框）。
 * 時間複雜度：O(N)，空間複雜度：O(N)
 */
export function formatLevelOrderTokens(tokens: readonly LevelOrderToken[]): string {
  return tokens.map((token) => (token === null ? 'null' : token)).join(', ');
}
