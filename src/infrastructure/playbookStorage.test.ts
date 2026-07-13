import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultPlay } from '../domain/createPlay';
import {
  createPlaybookDocument,
  duplicatePlayWithNewIds,
} from '../domain/playbook';
import { DEFAULT_PLAY_STORAGE_KEY, savePlay } from './playStorage';
import {
  PLAYBOOK_STORAGE_KEY,
  loadPlaybook,
  restorePlaybook,
  savePlaybook,
} from './playbookStorage';
import { UI_TEXT } from '../config/uiText';

function idFactory() {
  let index = 0;
  return (prefix: string) => `${prefix}-storage-${++index}`;
}

describe('playbookStorage', () => {
  beforeEach(() => window.localStorage.clear());

  it('migrates the legacy single-play key without deleting it', () => {
    const legacyPlay = createDefaultPlay();
    legacyPlay.title = '移行対象';
    savePlay(window.localStorage, legacyPlay);

    const restored = restorePlaybook(window.localStorage);

    expect(restored.migratedLegacyPlay).toBe(true);
    expect(restored.playbook.plays[0]?.title).toBe('移行対象');
    expect(window.localStorage.getItem(DEFAULT_PLAY_STORAGE_KEY)).not.toBeNull();
    expect(window.localStorage.getItem(PLAYBOOK_STORAGE_KEY)).not.toBeNull();
  });

  it('round-trips multiple plays and the active play ID', () => {
    const first = createDefaultPlay();
    const second = duplicatePlayWithNewIds(
      first,
      'Second',
      '2026-07-13T00:00:00.000Z',
      idFactory(),
    );
    const playbook = {
      ...createPlaybookDocument(first),
      activePlayId: second.id,
      plays: [first, second],
    };

    expect(savePlaybook(window.localStorage, playbook)).toEqual({ status: 'success' });
    const loaded = loadPlaybook(window.localStorage);

    expect(loaded.status).toBe('success');
    if (loaded.status === 'success') {
      expect(loaded.playbook.plays.map((play) => play.id)).toEqual([first.id, second.id]);
      expect(loaded.playbook.activePlayId).toBe(second.id);
    }
  });

  it('falls back safely when the playbook JSON is malformed', () => {
    window.localStorage.setItem(PLAYBOOK_STORAGE_KEY, '{broken');

    const restored = restorePlaybook(window.localStorage);

    expect(restored.recoveredFromStorage).toBe(false);
    expect(restored.error).toBe(UI_TEXT.storageErrors.invalidJson);
    expect(restored.playbook.plays).toHaveLength(1);
  });

  it('rejects duplicate play IDs in a stored container', () => {
    const play = createDefaultPlay();
    window.localStorage.setItem(
      PLAYBOOK_STORAGE_KEY,
      JSON.stringify({
        ...createPlaybookDocument(play),
        plays: [play, play],
      }),
    );

    expect(loadPlaybook(window.localStorage)).toEqual({
      status: 'error',
      message: UI_TEXT.storageErrors.unsupportedPlaybook,
    });
  });

  it('recovers a valid legacy play when the new container is corrupt', () => {
    const legacyPlay = createDefaultPlay();
    legacyPlay.title = '救出したプレー';
    savePlay(window.localStorage, legacyPlay);
    window.localStorage.setItem(PLAYBOOK_STORAGE_KEY, '{broken');

    const restored = restorePlaybook(window.localStorage);

    expect(restored.recoveredFromStorage).toBe(true);
    expect(restored.migratedLegacyPlay).toBe(true);
    expect(restored.playbook.plays[0]?.title).toBe('救出したプレー');
    expect(restored.error).toBe(UI_TEXT.storageErrors.invalidJson);
  });
});
