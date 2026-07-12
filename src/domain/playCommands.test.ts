import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import { createFieldViewport, FIELD_VIEW_BOUNDS, stageToNormalized } from './field/fieldViewport';
import {
  clearBallCarrier,
  movePlayerInStep,
  setBallCarrier,
  updatePlayerMetadata,
  validatePlayerMetadata,
} from './playCommands';

const UPDATED_AT = '2026-07-13T00:00:00.000Z';

describe('player position commands', () => {
  it('converts a half-field stage position back to full normalized coordinates', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    const player = play.players[0];
    expect(step).toBeDefined();
    expect(player).toBeDefined();
    if (!step || !player) return;
    const viewport = createFieldViewport(
      { width: 700, height: 700 },
      { top: 20, right: 20, bottom: 20, left: 20 },
      FIELD_VIEW_BOUNDS['offense-half'],
    );
    const position = stageToNormalized(
      {
        x: viewport.fieldRect.x + viewport.fieldRect.width / 2,
        y: viewport.fieldRect.y + viewport.fieldRect.height / 4,
      },
      viewport,
    );

    const result = movePlayerInStep(play, step.id, player.id, position, UPDATED_AT);
    const nextState = result.steps[0]?.playerStates.find((state) => state.playerId === player.id);

    expect(nextState?.position.x).toBeCloseTo(0.75);
    expect(nextState?.position.y).toBeCloseTo(0.25);
  });

  it('clamps a moved player to normalized field boundaries', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    const player = play.players[0];
    if (!step || !player) return;

    const result = movePlayerInStep(
      play,
      step.id,
      player.id,
      { x: -2, y: 3 },
      UPDATED_AT,
    );

    expect(result.steps[0]?.playerStates[0]?.position).toEqual({ x: 0, y: 1 });
  });

  it('returns the original play when the position is unchanged', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    const playerState = step?.playerStates[0];
    if (!step || !playerState) return;

    expect(
      movePlayerInStep(play, step.id, playerState.playerId, playerState.position, UPDATED_AT),
    ).toBe(play);
  });
});

describe('player metadata commands', () => {
  it('validates and updates player metadata', () => {
    const play = createDefaultPlay();
    const player = play.players[0];
    if (!player) return;
    const validation = validatePlayerMetadata({
      name: '  山田 太郎  ',
      number: '07',
      positionLabel: ' SSDM ',
    });

    expect(validation).toEqual({
      ok: true,
      value: { name: '山田 太郎', number: '7', positionLabel: 'SSDM' },
    });
    if (!validation.ok) return;
    const result = updatePlayerMetadata(play, player.id, validation.value, UPDATED_AT);

    expect(result.players[0]).toMatchObject(validation.value);
  });

  it('rejects an invalid jersey number', () => {
    expect(
      validatePlayerMetadata({ name: 'Player', number: '100', positionLabel: 'M' }),
    ).toEqual({ ok: false, field: 'number', code: 'number-invalid' });
  });
});

describe('ball commands', () => {
  it('sets one valid player as the carrier and can release the ball', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    const target = play.players[1];
    if (!step || !target) return;

    const possessed = setBallCarrier(play, step.id, target.id, UPDATED_AT);
    expect(possessed.steps[0]?.ball).toEqual({ kind: 'possessed', playerId: target.id });

    const released = clearBallCarrier(possessed, step.id, UPDATED_AT);
    const targetPosition = step.playerStates.find((state) => state.playerId === target.id)?.position;
    expect(released.steps[0]?.ball).toEqual({ kind: 'free', position: targetPosition });
  });

  it('rejects a carrier id that does not exist', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    if (!step) return;

    expect(setBallCarrier(play, step.id, 'missing', UPDATED_AT)).toBe(play);
  });
});
