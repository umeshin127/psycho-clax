import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import { cloneStepSnapshot } from './stepCommands';
import {
  interpolateBallState,
  interpolatePlayerStates,
  interpolateStep,
} from './playback';

function createSteps() {
  const play = createDefaultPlay();
  const from = play.steps[0];
  if (!from) throw new Error('missing default step');
  const to = cloneStepSnapshot(from, 'to', 'TO');
  to.playerStates = to.playerStates.map((state, index) =>
    index === 0 ? { ...state, position: { x: 0.8, y: 0.2 } } : state,
  );
  return { play, from, to };
}

describe('playback interpolation', () => {
  it('interpolates player positions without mutating either step', () => {
    const { from, to } = createSteps();
    const before = JSON.stringify([from, to]);
    const result = interpolatePlayerStates(from.playerStates, to.playerStates, 0.5);
    const start = from.playerStates[0]?.position;
    const end = to.playerStates[0]?.position;
    expect(result[0]?.position.x).toBeCloseTo(((start?.x ?? 0) + (end?.x ?? 0)) / 2);
    expect(JSON.stringify([from, to])).toBe(before);
  });

  it('keeps the same valid carrier attached to the interpolated player', () => {
    const { from, to } = createSteps();
    const players = interpolatePlayerStates(from.playerStates, to.playerStates, 0.5);
    expect(interpolateBallState(from.ball, to.ball, from.playerStates, to.playerStates, players, 0.5)).toEqual(from.ball);
  });

  it('moves the ball between different carriers', () => {
    const { from, to } = createSteps();
    const firstCarrier = from.ball.kind === 'possessed' ? from.ball.playerId : '';
    const secondCarrier = to.playerStates.find((state) => state.playerId !== firstCarrier)?.playerId ?? '';
    to.ball = { kind: 'possessed', playerId: secondCarrier };
    const players = interpolatePlayerStates(from.playerStates, to.playerStates, 0.5);
    const ball = interpolateBallState(from.ball, to.ball, from.playerStates, to.playerStates, players, 0.5);
    expect(ball.kind).toBe('free');
  });

  it('interpolates possessed-to-free and free-to-possessed transitions', () => {
    const { from, to } = createSteps();
    to.ball = { kind: 'free', position: { x: 0.9, y: 0.9 } };
    const players = interpolatePlayerStates(from.playerStates, to.playerStates, 0.5);
    const outbound = interpolateBallState(from.ball, to.ball, from.playerStates, to.playerStates, players, 0.5);
    const inbound = interpolateBallState(to.ball, from.ball, to.playerStates, from.playerStates, players, 0.5);
    expect(outbound.kind).toBe('free');
    expect(inbound.kind).toBe('free');
  });

  it('falls back safely for invalid carrier ids', () => {
    const { from, to } = createSteps();
    const invalid = { kind: 'possessed' as const, playerId: 'missing' };
    const ball = interpolateBallState(invalid, invalid, from.playerStates, to.playerStates, [], 0.5);
    expect(ball).toEqual({ kind: 'free', position: { x: 0.5, y: 0.5 } });
  });

  it('switches drawings only at the completed step boundary', () => {
    const { from, to } = createSteps();
    from.drawings = [{ id: 'a', type: 'text', position: { x: 0.1, y: 0.1 }, text: 'A', color: '#fff', fontSize: 0.04 }];
    to.drawings = [{ id: 'b', type: 'text', position: { x: 0.2, y: 0.2 }, text: 'B', color: '#fff', fontSize: 0.04 }];
    expect(interpolateStep(from, to, 0.99).drawings[0]?.id).toBe('a');
    expect(interpolateStep(from, to, 1).drawings[0]?.id).toBe('b');
  });
});
