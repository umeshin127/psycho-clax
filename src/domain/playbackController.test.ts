import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import { cloneStepSnapshot } from './stepCommands';
import {
  advancePlayback,
  createPlaybackState,
  pausePlayback,
  playPlayback,
} from './playbackController';

function steps() {
  const first = createDefaultPlay().steps[0];
  if (!first) throw new Error('missing step');
  first.transitionDurationMs = 1000;
  return [first, cloneStepSnapshot(first, 'second', 'SECOND')];
}

describe('playback controller', () => {
  it('applies playback speed', () => {
    const state = playPlayback(createPlaybackState(0));
    expect(advancePlayback(state, 250, steps(), 2, false).progress).toBeCloseTo(0.5);
  });

  it('pauses and resumes without losing progress', () => {
    const moving = advancePlayback(playPlayback(createPlaybackState(0)), 400, steps(), 1, false);
    const paused = pausePlayback(moving);
    expect(advancePlayback(paused, 500, steps(), 1, false)).toBe(paused);
    expect(playPlayback(paused).progress).toBeCloseTo(0.4);
  });

  it('stops on the last step without a loop', () => {
    const result = advancePlayback(playPlayback(createPlaybackState(0)), 1200, steps(), 1, false);
    expect(result).toEqual({ status: 'stopped', currentStepIndex: 1, progress: 0 });
  });

  it('loops safely after the final step', () => {
    const atEnd = { status: 'playing' as const, currentStepIndex: 1, progress: 0 };
    const result = advancePlayback(atEnd, 200, steps(), 1, true);
    expect(result.currentStepIndex).toBe(0);
    expect(result.progress).toBeCloseTo(0.2);
  });
});
