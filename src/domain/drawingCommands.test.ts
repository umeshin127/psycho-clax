import { describe, expect, it } from 'vitest';
import { DEFAULT_DRAWING_STYLE, createDragDrawing, moveDrawing } from './drawingGeometry';
import { commitHistory, createHistory, redoHistory, undoHistory } from './history';
import { addDrawingToStep, removeDrawingFromStep, updateDrawingInStep } from './playCommands';
import { createDefaultPlay } from './createPlay';

const UPDATED_AT = '2026-07-13T12:00:00.000Z';

describe('drawing commands with history', () => {
  it('undoes and redoes drawing addition', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    if (!step) return;
    const drawing = createDragDrawing('pass', 'pass', { x: 0.2, y: 0.2 }, { x: 0.7, y: 0.6 }, DEFAULT_DRAWING_STYLE);
    if (!drawing) return;
    const added = addDrawingToStep(play, step.id, drawing, UPDATED_AT);
    const history = commitHistory(createHistory(play), added);

    expect(history.present.steps[0]?.drawings).toHaveLength(1);
    expect(undoHistory(history).present.steps[0]?.drawings).toHaveLength(0);
    expect(redoHistory(undoHistory(history)).present.steps[0]?.drawings).toHaveLength(1);
  });

  it('undoes drawing edits and deletion as single commits', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    if (!step) return;
    const drawing = createDragDrawing('rectangle', 'rect', { x: 0.1, y: 0.1 }, { x: 0.3, y: 0.3 }, DEFAULT_DRAWING_STYLE);
    if (!drawing) return;
    const added = addDrawingToStep(play, step.id, drawing, UPDATED_AT);
    const edited = updateDrawingInStep(
      added,
      step.id,
      drawing.id,
      (item) => moveDrawing(item, { x: 0.2, y: 0.1 }),
      UPDATED_AT,
    );
    const deleted = removeDrawingFromStep(edited, step.id, drawing.id, UPDATED_AT);
    const afterEdit = commitHistory(commitHistory(createHistory(play), added), edited);
    const afterDelete = commitHistory(afterEdit, deleted);

    expect(afterDelete.present.steps[0]?.drawings).toHaveLength(0);
    expect(undoHistory(afterDelete).present.steps[0]?.drawings).toHaveLength(1);
    expect(undoHistory(afterEdit).present.steps[0]?.drawings[0]).toBe(drawing);
  });

  it('does not add history for an unchanged drawing edit', () => {
    const play = createDefaultPlay();
    const step = play.steps[0];
    if (!step) return;
    const next = updateDrawingInStep(play, step.id, 'missing', (drawing) => drawing, UPDATED_AT);
    expect(next).toBe(play);
    expect(commitHistory(createHistory(play), next).past).toHaveLength(0);
  });
});
