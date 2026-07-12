import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import { commitHistory, createHistory, redoHistory, undoHistory } from './history';

describe('history', () => {
  it('does not add an unchanged value', () => {
    const present = { value: 1 };
    const history = createHistory(present);

    expect(commitHistory(history, present)).toBe(history);
  });

  it('undoes and redoes a change', () => {
    const committed = commitHistory(createHistory('first'), 'second');

    const undone = undoHistory(committed);
    expect(undone.present).toBe('first');
    expect(undone.future).toEqual(['second']);

    const redone = redoHistory(undone);
    expect(redone.present).toBe('second');
    expect(redone.past).toEqual(['first']);
  });

  it('discards redo entries after a new change', () => {
    const history = commitHistory(createHistory('first'), 'second');
    const undone = undoHistory(history);
    const branched = commitHistory(undone, 'third');

    expect(branched.future).toEqual([]);
    expect(redoHistory(branched)).toBe(branched);
  });

  it('keeps only the configured number of past entries', () => {
    let history = createHistory(0);
    for (let value = 1; value <= 8; value += 1) {
      history = commitHistory(history, value, 3);
    }

    expect(history.past).toEqual([5, 6, 7]);
    expect(history.present).toBe(8);
  });

  it('preserves the play schema version through undo and redo', () => {
    const first = createDefaultPlay();
    const second = { ...first, title: 'Changed' };
    const committed = commitHistory(createHistory(first), second);

    expect(undoHistory(committed).present.schemaVersion).toBe(first.schemaVersion);
    expect(redoHistory(undoHistory(committed)).present.schemaVersion).toBe(first.schemaVersion);
  });
});
