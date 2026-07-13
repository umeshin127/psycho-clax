import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import {
  appendPlaybookPlays,
  createPlaybookDocument,
  deletePlaybookPlay,
  duplicatePlayWithNewIds,
} from './playbook';
import type { DrawingObject } from './types';

function sequentialIds() {
  let index = 0;
  return (prefix: string) => `${prefix}-${++index}`;
}

describe('playbook domain', () => {
  it('creates a playbook with one active play', () => {
    const playbook = createPlaybookDocument();

    expect(playbook.plays).toHaveLength(1);
    expect(playbook.activePlayId).toBe(playbook.plays[0]?.id);
    expect(playbook.containerVersion).toBe(1);
  });

  it('duplicates a play with remapped IDs and independent nested data', () => {
    const source = createDefaultPlay();
    const firstStep = source.steps[0];
    if (!firstStep) throw new Error('Default play requires a step');
    const drawing: DrawingObject = {
      id: 'drawing-source',
      type: 'freehand',
      points: [{ x: 0.1, y: 0.2 }, { x: 0.3, y: 0.4 }],
      color: '#ffffff',
      strokeWidth: 0.006,
    };
    const play = {
      ...source,
      steps: [{ ...firstStep, drawings: [drawing] }],
    };

    const duplicate = duplicatePlayWithNewIds(
      play,
      '複製プレー',
      '2026-07-13T00:00:00.000Z',
      sequentialIds(),
    );

    expect(duplicate.id).not.toBe(play.id);
    expect(duplicate.players.map((player) => player.id)).not.toEqual(
      play.players.map((player) => player.id),
    );
    expect(duplicate.steps[0]?.id).not.toBe(firstStep.id);
    expect(duplicate.steps[0]?.ball).toEqual({
      kind: 'possessed',
      playerId: duplicate.players[7]?.id,
    });
    const copiedPlayerState = duplicate.steps[0]?.playerStates[0];
    if (!copiedPlayerState) throw new Error('Duplicate requires player state');
    copiedPlayerState.position.x = 0.99;
    const copiedDrawing = duplicate.steps[0]?.drawings[0];
    if (copiedDrawing?.type === 'freehand') copiedDrawing.points[0]!.x = 0.88;
    expect(play.steps[0]?.playerStates[0]?.position.x).not.toBe(0.99);
    expect((play.steps[0]?.drawings[0] as DrawingObject & { points: { x: number }[] }).points[0]?.x)
      .toBe(0.1);
  });

  it('appends plays and selects the first appended play', () => {
    const first = createDefaultPlay();
    const second = duplicatePlayWithNewIds(first, 'Second', first.updatedAt, sequentialIds());
    const updated = appendPlaybookPlays(
      createPlaybookDocument(first),
      [second],
      '2026-07-13T01:00:00.000Z',
    );

    expect(updated.plays).toHaveLength(2);
    expect(updated.activePlayId).toBe(second.id);
  });

  it('deletes an active play and selects a neighboring play', () => {
    const first = createDefaultPlay();
    const second = duplicatePlayWithNewIds(first, 'Second', first.updatedAt, sequentialIds());
    const playbook = {
      ...createPlaybookDocument(first),
      activePlayId: second.id,
      plays: [first, second],
    };

    const updated = deletePlaybookPlay(playbook, second.id, first.updatedAt);

    expect(updated.plays.map((play) => play.id)).toEqual([first.id]);
    expect(updated.activePlayId).toBe(first.id);
  });

  it('never deletes the final play', () => {
    const playbook = createPlaybookDocument();

    expect(deletePlaybookPlay(playbook, playbook.activePlayId, playbook.updatedAt)).toBe(playbook);
  });
});
