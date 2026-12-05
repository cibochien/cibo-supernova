import { describe, expect, it } from 'vitest';
import {
  INITIAL_STEP_PLAYBACK_STATE,
  stepPlaybackReducer,
} from '../useStepPlayback';

describe('stepPlaybackReducer', () => {
  it('PLAY 在 totalSteps <= 1 時保持 idle 與 0', () => {
    expect(
      stepPlaybackReducer(INITIAL_STEP_PLAYBACK_STATE, { type: 'PLAY', totalSteps: 0 }),
    ).toEqual({ status: 'idle', stepIndex: 0 });
    expect(
      stepPlaybackReducer(INITIAL_STEP_PLAYBACK_STATE, { type: 'PLAY', totalSteps: 1 }),
    ).toEqual({ status: 'idle', stepIndex: 0 });
  });

  it('PLAY 在最後一步時自動從 0 重新播放', () => {
    const atEnd = { status: 'idle' as const, stepIndex: 3 };
    expect(stepPlaybackReducer(atEnd, { type: 'PLAY', totalSteps: 4 })).toEqual({
      status: 'playing',
      stepIndex: 0,
    });
  });

  it('TICK 逐步遞增並在抵達最後一步時自動停止', () => {
    let state = stepPlaybackReducer(INITIAL_STEP_PLAYBACK_STATE, {
      type: 'PLAY',
      totalSteps: 3,
    });
    expect(state).toEqual({ status: 'playing', stepIndex: 0 });

    state = stepPlaybackReducer(state, { type: 'TICK', totalSteps: 3 });
    expect(state).toEqual({ status: 'playing', stepIndex: 1 });

    state = stepPlaybackReducer(state, { type: 'TICK', totalSteps: 3 });
    expect(state).toEqual({ status: 'idle', stepIndex: 2 });
  });

  it('NEXT / PREV / SEEK / RESET 均正確夾擠邊界並暫停播放', () => {
    const playing = { status: 'playing' as const, stepIndex: 1 };
    expect(stepPlaybackReducer(playing, { type: 'NEXT', totalSteps: 3 })).toEqual({
      status: 'idle',
      stepIndex: 2,
    });
    expect(stepPlaybackReducer({ status: 'idle', stepIndex: 2 }, { type: 'NEXT', totalSteps: 3 })).toEqual({
      status: 'idle',
      stepIndex: 2,
    });
    expect(stepPlaybackReducer({ status: 'idle', stepIndex: 0 }, { type: 'PREV' })).toEqual({
      status: 'idle',
      stepIndex: 0,
    });
    expect(
      stepPlaybackReducer(playing, { type: 'SEEK', stepIndex: 99, totalSteps: 4 }),
    ).toEqual({ status: 'idle', stepIndex: 3 });
    expect(stepPlaybackReducer(playing, { type: 'RESET' })).toEqual({
      status: 'idle',
      stepIndex: 0,
    });
  });
});
