import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from '../../domain/createPlay';
import type { BallState, PlayerState } from '../../domain/types';
import {
  calculatePlayerMarkerRadius,
  PLAYER_MARKER_CONFIG,
  resolveBallRenderTarget,
  resolvePlayerRenderItems,
} from './playerRenderModel';

const PLAYER_STATES: PlayerState[] = [
  { playerId: 'player-1', position: { x: 0.25, y: 0.75 }, visible: true },
  { playerId: 'player-hidden', position: { x: 0.5, y: 0.5 }, visible: false },
];

describe('player marker sizing', () => {
  it('uses the minimum radius when the field scale is very small', () => {
    expect(calculatePlayerMarkerRadius(0.1)).toBe(PLAYER_MARKER_CONFIG.radius.minPx);
  });

  it('uses the maximum radius when the field scale is very large', () => {
    expect(calculatePlayerMarkerRadius(100)).toBe(PLAYER_MARKER_CONFIG.radius.maxPx);
  });
});

describe('ball render target', () => {
  it('resolves the position of a visible ball carrier', () => {
    const ball: BallState = { kind: 'possessed', playerId: 'player-1' };

    expect(resolveBallRenderTarget(ball, PLAYER_STATES)).toEqual({
      kind: 'possessed',
      playerId: 'player-1',
      position: { x: 0.25, y: 0.75 },
    });
  });

  it('uses the normalized position of a free ball', () => {
    const ball: BallState = { kind: 'free', position: { x: 0.4, y: 0.6 } };

    expect(resolveBallRenderTarget(ball, PLAYER_STATES)).toEqual({
      kind: 'free',
      position: { x: 0.4, y: 0.6 },
    });
  });

  it('returns null without throwing when the carrier does not exist', () => {
    const ball: BallState = { kind: 'possessed', playerId: 'missing-player' };

    expect(() => resolveBallRenderTarget(ball, PLAYER_STATES)).not.toThrow();
    expect(resolveBallRenderTarget(ball, PLAYER_STATES)).toBeNull();
  });
});

describe('player render items', () => {
  it('resolves all 20 default players and exactly one ball carrier', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];

    expect(step).toBeDefined();
    if (!step) return;

    const items = resolvePlayerRenderItems(play.players, step.playerStates, step.ball);

    expect(items).toHaveLength(20);
    expect(items.filter((item) => item.isBallCarrier)).toHaveLength(1);
  });
});
