/**
 * 統一的節點值比較函式：
 * 純有限數字優先採數值比較（避免負數或多位數被字串比錯），
 * 非數字（含 Infinity、NaN、空字串或文字）回退字典序比較。
 *
 * 時間複雜度：O(1)（字串長度常數級）
 * 空間複雜度：O(1)
 */
export function compareTreeValues(a: string, b: string): number {
  const trimA = a.trim();
  const trimB = b.trim();

  if (trimA !== '' && trimB !== '') {
    const numA = Number(trimA);
    const numB = Number(trimB);
    if (Number.isFinite(numA) && Number.isFinite(numB)) {
      if (numA < numB) {
        return -1;
      }
      if (numA > numB) {
        return 1;
      }
      return 0;
    }
  }

  return trimA.localeCompare(trimB);
}
