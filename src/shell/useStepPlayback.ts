import { useCallback, useEffect, useReducer } from 'react';

export interface StepPlaybackState {
  readonly status: 'idle' | 'playing';
  readonly stepIndex: number;
}

export type StepPlaybackAction =
  | { readonly type: 'PLAY'; readonly totalSteps: number }
  | { readonly type: 'PAUSE' }
  | { readonly type: 'TOGGLE'; readonly totalSteps: number }
  | { readonly type: 'NEXT'; readonly totalSteps: number }
  | { readonly type: 'PREV' }
  | { readonly type: 'TICK'; readonly totalSteps: number }
  | { readonly type: 'SEEK'; readonly stepIndex: number; readonly totalSteps: number }
  | { readonly type: 'RESET' };

export const INITIAL_STEP_PLAYBACK_STATE: StepPlaybackState = {
  status: 'idle',
  stepIndex: 0,
};

function clampStep(index: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  return Math.max(0, Math.min(index, totalSteps - 1));
}

/**
 * 單通道純播放狀態機 Reducer（時間複雜度 O(1)、空間複雜度 O(1)）。
 * 專供單一步驟序列工具使用，避免 setInterval 內嵌 setState 的副作用。
 */
export function stepPlaybackReducer(
  state: StepPlaybackState,
  action: StepPlaybackAction,
): StepPlaybackState {
  switch (action.type) {
    case 'PLAY': {
      if (action.totalSteps <= 1) {
        return { status: 'idle', stepIndex: 0 };
      }
      const nextIndex =
        state.stepIndex >= action.totalSteps - 1 ? 0 : clampStep(state.stepIndex, action.totalSteps);
      return { status: 'playing', stepIndex: nextIndex };
    }
    case 'PAUSE':
      return state.status === 'idle' ? state : { ...state, status: 'idle' };
    case 'TOGGLE':
      return state.status === 'playing'
        ? { ...state, status: 'idle' }
        : stepPlaybackReducer(state, { type: 'PLAY', totalSteps: action.totalSteps });
    case 'NEXT': {
      if (action.totalSteps <= 0) return INITIAL_STEP_PLAYBACK_STATE;
      return {
        status: 'idle',
        stepIndex: clampStep(state.stepIndex + 1, action.totalSteps),
      };
    }
    case 'PREV':
      return {
        status: 'idle',
        stepIndex: Math.max(0, state.stepIndex - 1),
      };
    case 'TICK': {
      if (state.status !== 'playing' || action.totalSteps <= 1) {
        return { ...state, status: 'idle' };
      }
      const nextIndex = state.stepIndex + 1;
      if (nextIndex >= action.totalSteps - 1) {
        return { status: 'idle', stepIndex: action.totalSteps - 1 };
      }
      return { status: 'playing', stepIndex: nextIndex };
    }
    case 'SEEK':
      return {
        status: 'idle',
        stepIndex: clampStep(action.stepIndex, action.totalSteps),
      };
    case 'RESET':
      return INITIAL_STEP_PLAYBACK_STATE;
    default:
      return state;
  }
}

interface UseStepPlaybackOptions {
  readonly totalSteps: number;
  readonly speedMs: number;
}

/**
 * 跨工具共用的單通道播放狀態機與計時器 Hook。
 */
export function useStepPlayback({ totalSteps, speedMs }: UseStepPlaybackOptions) {
  const [state, dispatch] = useReducer(stepPlaybackReducer, INITIAL_STEP_PLAYBACK_STATE);

  const clampedStepIndex = clampStep(state.stepIndex, totalSteps);
  const isPlaying = state.status === 'playing' && totalSteps > 1;

  useEffect(() => {
    if (!isPlaying || clampedStepIndex >= totalSteps - 1) {
      return;
    }
    const timerId = window.setTimeout(() => {
      dispatch({ type: 'TICK', totalSteps });
    }, speedMs);
    return () => window.clearTimeout(timerId);
  }, [isPlaying, clampedStepIndex, totalSteps, speedMs]);

  const play = useCallback(() => dispatch({ type: 'PLAY', totalSteps }), [totalSteps]);
  const pause = useCallback(() => dispatch({ type: 'PAUSE' }), []);
  const toggle = useCallback(() => dispatch({ type: 'TOGGLE', totalSteps }), [totalSteps]);
  const next = useCallback(() => dispatch({ type: 'NEXT', totalSteps }), [totalSteps]);
  const prev = useCallback(() => dispatch({ type: 'PREV' }), []);
  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);
  const seek = useCallback(
    (stepIndex: number) => dispatch({ type: 'SEEK', stepIndex, totalSteps }),
    [totalSteps],
  );

  return {
    stepIndex: clampedStepIndex,
    isPlaying,
    play,
    pause,
    toggle,
    next,
    prev,
    reset,
    seek,
  };
}
