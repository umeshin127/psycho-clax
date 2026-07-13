import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultPlay } from '../domain/createPlay';
import {
  createPlaybookDocument,
  duplicatePlayWithNewIds,
} from '../domain/playbook';
import { parsePlaybookImport } from '../infrastructure/playbookTransfer';
import {
  selectActivePlay,
  selectCanUndo,
  usePlayStore,
} from './usePlayStore';

function deterministicIds() {
  let index = 0;
  return (prefix: string) => `${prefix}-store-${++index}`;
}

describe('usePlayStore playbook sessions', () => {
  beforeEach(() => {
    usePlayStore.getState().hydratePlaybook(createPlaybookDocument());
  });

  it('creates and activates a new play', () => {
    const before = usePlayStore.getState().playOrder;

    usePlayStore.getState().createPlay();
    const after = usePlayStore.getState();

    expect(after.playOrder).toHaveLength(before.length + 1);
    expect(after.activePlayId).toBe(after.playOrder.at(-1));
  });

  it('duplicates and deletes plays while preserving at least one', () => {
    const firstId = usePlayStore.getState().activePlayId;
    usePlayStore.getState().duplicatePlay();
    const duplicateId = usePlayStore.getState().activePlayId;

    expect(duplicateId).not.toBe(firstId);
    expect(usePlayStore.getState().playOrder).toHaveLength(2);
    usePlayStore.getState().deletePlay(duplicateId);
    expect(usePlayStore.getState().activePlayId).toBe(firstId);
    usePlayStore.getState().deletePlay(firstId);
    expect(usePlayStore.getState().playOrder).toEqual([firstId]);
  });

  it('keeps undo history isolated when switching plays', () => {
    const first = createDefaultPlay();
    const second = duplicatePlayWithNewIds(
      first,
      'Second',
      first.updatedAt,
      deterministicIds(),
    );
    usePlayStore.getState().hydratePlaybook({
      ...createPlaybookDocument(first),
      activePlayId: first.id,
      plays: [first, second],
    });

    usePlayStore.getState().renamePlay(first.id, 'First edited');
    expect(selectCanUndo(usePlayStore.getState())).toBe(true);
    usePlayStore.getState().switchPlay(second.id);
    expect(selectCanUndo(usePlayStore.getState())).toBe(false);
    usePlayStore.getState().renamePlay(second.id, 'Second edited');
    usePlayStore.getState().undo();
    expect(selectActivePlay(usePlayStore.getState()).title).toBe('Second');
    usePlayStore.getState().switchPlay(first.id);
    expect(selectActivePlay(usePlayStore.getState()).title).toBe('First edited');
    expect(selectCanUndo(usePlayStore.getState())).toBe(true);
  });

  it('remaps every imported play to avoid ID collisions', () => {
    const source = selectActivePlay(usePlayStore.getState());
    const importedIds = usePlayStore.getState().importPlays([source]);
    const imported = selectActivePlay(usePlayStore.getState());

    expect(importedIds).toEqual([imported.id]);
    expect(imported.id).not.toBe(source.id);
    const sourcePlayerIds = new Set(source.players.map((player) => player.id));
    expect(imported.players.every((player) => !sourcePlayerIds.has(player.id))).toBe(true);
    expect(imported.steps[0]?.id).not.toBe(source.steps[0]?.id);
  });

  it('does not mutate existing plays when import validation fails', () => {
    const before = usePlayStore.getState().sessions;
    const parsed = parsePlaybookImport('{broken');

    expect(parsed.ok).toBe(false);
    expect(usePlayStore.getState().sessions).toBe(before);
  });
});
