import { useEffect, useReducer } from 'react';
import {
  INITIAL_PLAYBACK_STATE,
  playbackReducer,
  type PlaybackAction,
  type PlaybackChannel,
  type PlaybackMachineState,
} from '../logic/playbackMachine';

/**
 * 單一播放狀態機 Hook（純 reducer 狀態管理）。
 */
export function usePlaybackMachine() {
  const [state, dispatch] = useReducer(playbackReducer, INITIAL_PLAYBACK_STATE);

  const isChannelPlaying = (channel: PlaybackChannel): boolean =>
    state.status === 'playing' && state.activeChannel === channel;

  return {
    state,
    dispatch,
    isChannelPlaying,
  };
}

interface UsePlaybackTimerOptions {
  readonly state: PlaybackMachineState;
  readonly dispatch: (action: PlaybackAction) => void;
  readonly speedMs: number;
  readonly treeTotalSteps: number;
  readonly listTotalSteps: number;
}

/**
 * 單一播放計時器：集中驅動 tree / list / lcrs 三個通道，避免多計時器衝突。
 */
export function usePlaybackTimer({
  state,
  dispatch,
  speedMs,
  treeTotalSteps,
  listTotalSteps,
}: UsePlaybackTimerOptions) {
  const activeTotalSteps =
    state.activeChannel === 'lcrs'
      ? 4
      : state.activeChannel === 'list'
        ? listTotalSteps
        : treeTotalSteps;

  const activeStep =
    state.activeChannel === 'lcrs'
      ? state.lcrsStage
      : state.activeChannel === 'list'
        ? state.listStep
        : state.treeStep;

  useEffect(() => {
    if (state.status !== 'playing' || activeTotalSteps <= 0) {
      return;
    }
    const delayMs =
      state.activeChannel === 'lcrs'
        ? Math.max(450, Math.round(speedMs * 1.4))
        : speedMs;

    const timerId = window.setTimeout(() => {
      dispatch({ type: 'TICK', totalSteps: activeTotalSteps });
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [state.status, state.activeChannel, activeStep, activeTotalSteps, speedMs, dispatch]);
}
