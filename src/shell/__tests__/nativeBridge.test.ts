import { describe, expect, it } from 'vitest';
import { fetchNativeRuntimeInfo, tryParseTreeTokensNative } from '../nativeBridge';

describe('nativeBridge 網頁環境安全回退', () => {
  it('無 Tauri 環境時安全回傳 null 不拋錯', async () => {
    await expect(fetchNativeRuntimeInfo()).resolves.toBeNull();
    await expect(tryParseTreeTokensNative('1, 2, 3')).resolves.toBeNull();
  });
});
