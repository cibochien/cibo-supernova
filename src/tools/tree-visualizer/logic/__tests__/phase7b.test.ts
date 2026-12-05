import { describe, expect, it } from 'vitest';
import { parseTreeTextSafe } from '../parser';
import { INITIAL_PLAYBACK_STATE, playbackReducer } from '../playbackMachine';

describe('Phase 7B：Result<T, E> 與單一播放狀態機', () => {
  it('parseTreeTextSafe 能以型別安全 Result 區分空輸入、根為 null 與合法資料', () => {
    expect(parseTreeTextSafe('   ')).toEqual({ ok: false, error: 'EMPTY_INPUT' });
    expect(parseTreeTextSafe('null, 1, 2')).toEqual({ ok: false, error: 'ROOT_IS_NULL' });
    const valid = parseTreeTextSafe('10, 5, 15');
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.value.nonNullCount).toBe(3);
    }
  });

  it('playbackReducer 確保三通道互斥播放並於末幀自動停止', () => {
    // 啟動 tree 播放（共 2 步）
    let state = playbackReducer(INITIAL_PLAYBACK_STATE, {
      type: 'PLAY_FROM_START',
      channel: 'tree',
      totalSteps: 2,
    });
    expect(state.status).toBe('playing');
    expect(state.activeChannel).toBe('tree');
    expect(state.treeStep).toBe(0);

    // 推進到最後一步應自動暫停
    state = playbackReducer(state, { type: 'TICK', totalSteps: 2 });
    expect(state.treeStep).toBe(1);
    expect(state.status).toBe('paused');

    // 切換到 lcrs 播放時，activeChannel 轉移為 lcrs
    state = playbackReducer(state, {
      type: 'TOGGLE_PLAY',
      channel: 'lcrs',
      totalSteps: 4,
    });
    expect(state.status).toBe('playing');
    expect(state.activeChannel).toBe('lcrs');

    // 單步前進應暫停播放
    state = playbackReducer(state, {
      type: 'STEP_NEXT',
      channel: 'lcrs',
      totalSteps: 4,
    });
    expect(state.status).toBe('paused');
    expect(state.lcrsStage).toBe(1);
  });

  it('RESET_ALL 會停止播放並重設 tree / list 索引', () => {
    let state = playbackReducer(INITIAL_PLAYBACK_STATE, {
      type: 'PLAY_FROM_START',
      channel: 'list',
      totalSteps: 5,
    });
    state = playbackReducer(state, { type: 'RESET_ALL' });
    expect(state.status).toBe('idle');
    expect(state.treeStep).toBe(-1);
    expect(state.listStep).toBe(-1);
  });
});
