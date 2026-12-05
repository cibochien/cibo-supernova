export type PlaybackChannel = 'tree' | 'list' | 'lcrs';
export type PlaybackStatus = 'idle' | 'playing' | 'paused';
export type LcrsStageIndex = 0 | 1 | 2 | 3;

export interface PlaybackOverlay {
  readonly kind: 'play' | 'pause';
  readonly seq: number;
}

export interface PlaybackMachineState {
  readonly status: PlaybackStatus;
  readonly activeChannel: PlaybackChannel;
  readonly treeStep: number;
  readonly listStep: number;
  readonly lcrsStage: LcrsStageIndex;
  readonly overlay: PlaybackOverlay | null;
}

export type PlaybackAction =
  | { readonly type: 'PLAY_FROM_START'; readonly channel: PlaybackChannel; readonly totalSteps: number }
  | { readonly type: 'TOGGLE_PLAY'; readonly channel: PlaybackChannel; readonly totalSteps: number }
  | { readonly type: 'PAUSE'; readonly showOverlay?: boolean }
  | { readonly type: 'TICK'; readonly totalSteps: number }
  | { readonly type: 'STEP_PREV'; readonly channel: PlaybackChannel }
  | { readonly type: 'STEP_NEXT'; readonly channel: PlaybackChannel; readonly totalSteps: number }
  | { readonly type: 'SKIP_TO_END'; readonly channel: PlaybackChannel; readonly totalSteps: number }
  | { readonly type: 'RESET_CHANNEL'; readonly channel: PlaybackChannel }
  | { readonly type: 'RESET_ALL' }
  | { readonly type: 'SET_LCRS_STAGE'; readonly stage: LcrsStageIndex };

export const INITIAL_PLAYBACK_STATE: PlaybackMachineState = {
  status: 'idle',
  activeChannel: 'tree',
  treeStep: -1,
  listStep: -1,
  lcrsStage: 0,
  overlay: null,
};

function nextOverlay(
  prev: PlaybackOverlay | null,
  kind: 'play' | 'pause',
): PlaybackOverlay {
  return { kind, seq: (prev?.seq ?? 0) + 1 };
}

function getChannelStep(state: PlaybackMachineState, channel: PlaybackChannel): number {
  if (channel === 'lcrs') {
    return state.lcrsStage;
  }
  return channel === 'list' ? state.listStep : state.treeStep;
}

function withChannelStep(
  state: PlaybackMachineState,
  channel: PlaybackChannel,
  step: number,
): PlaybackMachineState {
  if (channel === 'lcrs') {
    const clamped = Math.max(0, Math.min(3, step)) as LcrsStageIndex;
    return { ...state, lcrsStage: clamped };
  }
  if (channel === 'list') {
    return { ...state, listStep: step };
  }
  return { ...state, treeStep: step };
}

/**
 * 單一播放狀態機 reducer（取代原本分散的三組 isPlaying / listPlaying / lcrsPlaying）。
 * 確保同一時間最多只有一個通道處於 playing 狀態。
 * 時間／空間複雜度：O(1)
 */
export function playbackReducer(
  state: PlaybackMachineState,
  action: PlaybackAction,
): PlaybackMachineState {
  switch (action.type) {
    case 'PLAY_FROM_START': {
      if (action.totalSteps <= 0) {
        return state;
      }
      const next = withChannelStep(state, action.channel, 0);
      return {
        ...next,
        activeChannel: action.channel,
        status: 'playing',
        overlay: nextOverlay(state.overlay, 'play'),
      };
    }

    case 'TOGGLE_PLAY': {
      if (action.totalSteps <= 0) {
        return state;
      }
      if (state.status === 'playing' && state.activeChannel === action.channel) {
        return {
          ...state,
          status: 'paused',
          overlay: nextOverlay(state.overlay, 'pause'),
        };
      }
      const current = getChannelStep(state, action.channel);
      const maxStep = action.channel === 'lcrs' ? 3 : action.totalSteps - 1;
      const shouldRestart = current >= maxStep || current < 0;
      const next = shouldRestart ? withChannelStep(state, action.channel, 0) : state;
      return {
        ...next,
        activeChannel: action.channel,
        status: 'playing',
        overlay: nextOverlay(state.overlay, 'play'),
      };
    }

    case 'PAUSE': {
      if (state.status !== 'playing') {
        return state;
      }
      return {
        ...state,
        status: 'paused',
        overlay: action.showOverlay ? nextOverlay(state.overlay, 'pause') : state.overlay,
      };
    }

    case 'TICK': {
      if (state.status !== 'playing' || action.totalSteps <= 0) {
        return state;
      }
      const channel = state.activeChannel;
      const current = getChannelStep(state, channel);
      const maxStep = channel === 'lcrs' ? 3 : action.totalSteps - 1;
      if (current >= maxStep) {
        return { ...state, status: 'paused' };
      }
      const nextStep = current + 1;
      const updated = withChannelStep(state, channel, nextStep);
      return {
        ...updated,
        status: nextStep >= maxStep ? 'paused' : 'playing',
      };
    }

    case 'STEP_PREV': {
      const current = getChannelStep(state, action.channel);
      const minStep = action.channel === 'lcrs' ? 0 : -1;
      const updated = withChannelStep(state, action.channel, Math.max(minStep, current - 1));
      return {
        ...updated,
        activeChannel: action.channel,
        status: 'paused',
      };
    }

    case 'STEP_NEXT': {
      if (action.totalSteps <= 0) {
        return state;
      }
      const current = getChannelStep(state, action.channel);
      const maxStep = action.channel === 'lcrs' ? 3 : action.totalSteps - 1;
      const updated = withChannelStep(state, action.channel, Math.min(maxStep, current + 1));
      return {
        ...updated,
        activeChannel: action.channel,
        status: 'paused',
      };
    }

    case 'SKIP_TO_END': {
      if (action.totalSteps <= 0) {
        return state;
      }
      const maxStep = action.channel === 'lcrs' ? 3 : action.totalSteps - 1;
      const updated = withChannelStep(state, action.channel, maxStep);
      return {
        ...updated,
        activeChannel: action.channel,
        status: 'paused',
      };
    }

    case 'RESET_CHANNEL': {
      const resetValue = action.channel === 'lcrs' ? 0 : -1;
      const updated = withChannelStep(state, action.channel, resetValue);
      return {
        ...updated,
        status: state.activeChannel === action.channel ? 'idle' : state.status,
      };
    }

    case 'RESET_ALL': {
      return {
        ...state,
        status: 'idle',
        treeStep: -1,
        listStep: -1,
      };
    }

    case 'SET_LCRS_STAGE': {
      return {
        ...state,
        lcrsStage: action.stage,
      };
    }
  }
}
