import { useEffect, useMemo, useRef, useState } from 'react';
import { interpolateStep } from '../domain/playback';
import {
  advancePlayback,
  createPlaybackState,
  pausePlayback,
  playPlayback,
  seekPlayback,
  stopPlayback,
  type PlaybackState,
} from '../domain/playbackController';
import type { PlayStep } from '../domain/types';

export const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;

export function usePlaybackController(
  steps: readonly PlayStep[],
  activeStepIndex: number,
  onStepChange: (stepId: string) => void,
) {
  const [state, setState] = useState<PlaybackState>(() => createPlaybackState(activeStepIndex));
  const [speed, setSpeed] = useState<number>(1);
  const [loop, setLoop] = useState(false);
  const previousStatusRef = useRef(state.status);
  useEffect(() => {
    const step = steps[state.currentStepIndex];
    const stoppedAfterPlayback =
      state.status === 'stopped' && previousStatusRef.current !== 'stopped';
    if (step && (state.status !== 'stopped' || stoppedAfterPlayback)) onStepChange(step.id);
    previousStatusRef.current = state.status;
  }, [onStepChange, state.currentStepIndex, state.status, steps]);

  useEffect(() => {
    if (state.status !== 'playing') return;
    let frameId = 0;
    let previousTime: number | null = null;
    const tick = (time: number) => {
      const elapsed = previousTime === null ? 0 : time - previousTime;
      previousTime = time;
      setState((current) => advancePlayback(current, elapsed, steps, speed, loop));
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [loop, speed, state.status, steps]);

  const frame = useMemo(() => {
    if (state.status === 'stopped') return null;
    const from = steps[state.currentStepIndex];
    const to = steps[state.currentStepIndex + 1];
    if (!from) return null;
    return to ? interpolateStep(from, to, state.progress) : from;
  }, [state, steps]);

  const seek = (index: number) => {
    const next = seekPlayback(index, steps.length);
    setState(next);
    const step = steps[next.currentStepIndex];
    if (step) onStepChange(step.id);
  };

  return {
    state,
    frame,
    speed,
    loop,
    isPlaying: state.status === 'playing',
    setSpeed,
    setLoop,
    playFromBeginning: () => setState(playPlayback(createPlaybackState(0))),
    playFromCurrent: () => setState(playPlayback(createPlaybackState(activeStepIndex))),
    togglePlayPause: () =>
      setState((current) => {
        if (current.status === 'playing') return pausePlayback(current);
        if (current.status === 'paused') return playPlayback(current);
        return playPlayback(createPlaybackState(activeStepIndex));
      }),
    pause: () => setState(pausePlayback),
    stop: () => setState(stopPlayback),
    previous: () => seek((state.status === 'stopped' ? activeStepIndex : state.currentStepIndex) - 1),
    next: () => seek((state.status === 'stopped' ? activeStepIndex : state.currentStepIndex) + 1),
    first: () => seek(0),
    reset: () => setState(createPlaybackState(activeStepIndex)),
  };
}
