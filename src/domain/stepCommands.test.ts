import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import { commitHistory, createHistory, redoHistory, undoHistory } from './history';
import {
  cloneStepSnapshot,
  deleteStep,
  insertStepAfter,
  moveStep,
  updateStepDetails,
  validateStepDetails,
} from './stepCommands';

const NOW = '2026-07-14T00:00:00.000Z';

describe('step commands', () => {
  it('adds a step after the source and deeply copies tactical state', () => {
    const play = createDefaultPlay();
    const source = play.steps[0];
    if (!source) return;
    const result = insertStepAfter(play, source.id, 'step-2', 'DODGE', NOW);
    const clone = result.steps[1];

    expect(result.steps).toHaveLength(2);
    expect(clone?.id).toBe('step-2');
    expect(clone?.playerStates).not.toBe(source.playerStates);
    expect(clone?.playerStates[0]?.position).not.toBe(source.playerStates[0]?.position);
    expect(clone?.ball).not.toBe(source.ball);
    expect(clone?.drawings).not.toBe(source.drawings);
  });

  it('clones drawing geometry without shared references', () => {
    const play = createDefaultPlay();
    const source = play.steps[0];
    if (!source) return;
    const enriched = {
      ...source,
      drawings: [
        {
          id: 'arrow',
          type: 'arrow' as const,
          arrowKind: 'movement' as const,
          points: [{ x: 0.1, y: 0.1 }, { x: 0.4, y: 0.4 }],
          color: '#ff6ec7',
          strokeWidth: 0.006,
        },
      ],
    };
    const clone = cloneStepSnapshot(enriched, 'clone', 'COPY');

    expect(clone.drawings[0]).not.toBe(enriched.drawings[0]);
    if (clone.drawings[0]?.type === 'arrow') {
      expect(clone.drawings[0].points[0]).not.toBe(enriched.drawings[0]?.points[0]);
    }
  });

  it('deletes a step but never deletes the final remaining step', () => {
    const play = createDefaultPlay();
    const first = play.steps[0];
    if (!first) return;
    expect(deleteStep(play, first.id, NOW)).toBe(play);
    const two = insertStepAfter(play, first.id, 'second', 'SECOND', NOW);
    expect(deleteStep(two, first.id, NOW).steps.map((step) => step.id)).toEqual(['second']);
  });

  it('reorders steps by opaque id', () => {
    const play = createDefaultPlay();
    const first = play.steps[0];
    if (!first) return;
    const two = insertStepAfter(play, first.id, 'second', 'SECOND', NOW);
    const three = insertStepAfter(two, 'second', 'third', 'THIRD', NOW);
    expect(moveStep(three, 'third', 0, NOW).steps.map((step) => step.id)).toEqual([
      'third',
      first.id,
      'second',
    ]);
  });

  it('validates and updates step details', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    if (!step) return;
    const validation = validateStepDetails({
      name: '  SLIDE ',
      description: '  ニアへスライド ',
      transitionDurationMs: 1200,
    });
    expect(validation).toEqual({
      ok: true,
      value: { name: 'SLIDE', description: 'ニアへスライド', transitionDurationMs: 1200 },
    });
    if (!validation.ok) return;
    expect(updateStepDetails(play, step.id, validation.value, NOW).steps[0]).toMatchObject(validation.value);
    expect(validateStepDetails({ name: 'X', description: '', transitionDurationMs: 100 })).toEqual({
      ok: false,
      code: 'duration-invalid',
    });
  });

  it('integrates step edits with undo and redo', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    if (!step) return;
    const added = insertStepAfter(play, step.id, 'second', 'SECOND', NOW);
    const history = commitHistory(createHistory(play), added);
    expect(undoHistory(history).present.steps).toHaveLength(1);
    expect(redoHistory(undoHistory(history)).present.steps).toHaveLength(2);
  });
});
