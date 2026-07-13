import type { PlayStep } from './types';

export type PlaybackStatus = 'stopped' | 'playing' | 'paused';

export interface PlaybackState {
  status: PlaybackStatus;
  currentStepIndex: number;
  progress: number;
}

export function createPlaybackState(currentStepIndex = 0): PlaybackState {
  return { status: 'stopped', currentStepIndex: Math.max(0, currentStepIndex), progress: 0 };
}

export function playPlayback(state: PlaybackState): PlaybackState {
  return state.status === 'playing' ? state : { ...state, status: 'playing' };
}

export function pausePlayback(state: PlaybackState): PlaybackState {
  return state.status === 'playing' ? { ...state, status: 'paused' } : state;
}

export function stopPlayback(state: PlaybackState): PlaybackState {
  return { status: 'stopped', currentStepIndex: state.currentStepIndex, progress: 0 };
}

export function seekPlayback(stepIndex: number, stepCount: number): PlaybackState {
  const maximum = Math.max(0, stepCount - 1);
  return createPlaybackState(Math.min(maximum, Math.max(0, Math.floor(stepIndex))));
}

export function advancePlayback(
  state: PlaybackState,
  elapsedMs: number,
  steps: readonly PlayStep[],
  speed: number,
  loop: boolean,
): PlaybackState {
  if (state.status !== 'playing' || steps.length === 0) return state;
  if (steps.length === 1) {
    return loop ? { ...state, currentStepIndex: 0, progress: 0 } : createPlaybackState(0);
  }
  let currentStepIndex = Math.min(steps.length - 1, Math.max(0, state.currentStepIndex));
  let progress = Math.min(1, Math.max(0, state.progress));
  let remainingMs = Math.max(0, elapsedMs) * Math.max(0.1, speed);

  if (currentStepIndex >= steps.length - 1) {
    if (!loop) return createPlaybackState(steps.length - 1);
    currentStepIndex = 0;
    progress = 0;
  }

  while (remainingMs > 0) {
    const step = steps[currentStepIndex];
    if (!step) return createPlaybackState(steps.length - 1);
    const duration = Math.max(1, step.transitionDurationMs);
    const transitionRemaining = duration * (1 - progress);
    if (remainingMs < transitionRemaining) {
      progress += remainingMs / duration;
      break;
    }
    remainingMs -= transitionRemaining;
    currentStepIndex += 1;
    progress = 0;
    if (currentStepIndex >= steps.length - 1) {
      if (!loop) return createPlaybackState(steps.length - 1);
      if (remainingMs <= 0) {
        return { status: 'playing', currentStepIndex, progress: 0 };
      }
      currentStepIndex = 0;
    }
  }
  return { status: 'playing', currentStepIndex, progress };
}
