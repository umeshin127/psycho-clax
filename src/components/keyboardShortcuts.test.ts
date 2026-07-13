import { describe, expect, it } from 'vitest';
import { isEditableTarget, resolveToolShortcut } from './keyboardShortcuts';

describe('board keyboard shortcuts', () => {
  it('does not treat editable targets as board shortcuts', () => {
    expect(isEditableTarget(document.createElement('input'))).toBe(true);
    expect(isEditableTarget(document.createElement('textarea'))).toBe(true);
    expect(isEditableTarget(document.createElement('select'))).toBe(true);
    expect(isEditableTarget(document.createElement('button'))).toBe(false);
  });

  it('resolves supported tools and ignores modified keys', () => {
    expect(resolveToolShortcut({ key: 'L', ctrlKey: false, metaKey: false, altKey: false })).toBe('player-movement');
    expect(resolveToolShortcut({ key: 'p', ctrlKey: false, metaKey: false, altKey: false })).toBe('pass');
    expect(resolveToolShortcut({ key: 'v', ctrlKey: true, metaKey: false, altKey: false })).toBeNull();
  });
});
