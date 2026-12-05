import { describe, expect, it } from 'vitest';
import { err, mapResult, ok, unwrapOr } from '../result';

describe('Result<T, E> 工具函式', () => {
  it('ok 與 mapResult 正確轉換成功值', () => {
    const res = ok(21);
    const doubled = mapResult(res, (n) => n * 2);
    expect(doubled).toEqual({ ok: true, value: 42 });
    expect(unwrapOr(doubled, 0)).toBe(42);
  });

  it('err 保持錯誤短路並由 unwrapOr 回退預設值', () => {
    const failed = err('EMPTY_INPUT');
    const mapped = mapResult(failed, () => 999);
    expect(mapped).toEqual({ ok: false, error: 'EMPTY_INPUT' });
    expect(unwrapOr(failed, 7)).toBe(7);
  });
});
