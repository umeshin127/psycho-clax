import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from '../domain/createPlay';
import { UI_TEXT } from '../config/uiText';
import { loadPlay, restorePlay, savePlay } from './playStorage';

describe('playStorage', () => {
  it('round-trips a supported play', () => {
    const play = createDefaultPlay();
    const storage = window.localStorage;
    storage.clear();

    expect(savePlay(storage, play).status).toBe('success');
    const result = loadPlay(storage);

    expect(result.status).toBe('success');
    if (result.status === 'success') {
      expect(result.play.id).toBe(play.id);
    }
  });

  it('reports malformed JSON without throwing', () => {
    const storage = window.localStorage;
    storage.setItem('broken', '{not-json');

    expect(loadPlay(storage, 'broken')).toEqual({
      status: 'error',
      message: UI_TEXT.storageErrors.invalidJson,
    });
  });

  it('reports storage access failures', () => {
    const blockedStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;

    expect(loadPlay(blockedStorage)).toEqual({
      status: 'error',
      message: UI_TEXT.storageErrors.read,
    });
  });

  it('restores edited play data from storage', () => {
    const storage = window.localStorage;
    storage.clear();
    const play = createDefaultPlay();
    const edited = {
      ...play,
      players: play.players.map((player, index) =>
        index === 0 ? { ...player, name: '保存済み選手' } : player,
      ),
    };
    savePlay(storage, edited);

    const restored = restorePlay(storage);

    expect(restored.recoveredFromStorage).toBe(true);
    expect(restored.play.players[0]?.name).toBe('保存済み選手');
  });

  it('falls back safely when stored document structure is corrupt', () => {
    const storage = window.localStorage;
    storage.clear();
    storage.setItem(
      'psycho-clax.active-play.v1',
      JSON.stringify({ schemaVersion: 1, id: 'broken', title: 'Broken', players: [], steps: [] }),
    );

    const restored = restorePlay(storage);

    expect(restored.recoveredFromStorage).toBe(false);
    expect(restored.error).toBe(UI_TEXT.storageErrors.unsupportedDocument);
    expect(restored.play.players).toHaveLength(20);
    expect(restored.play.steps).toHaveLength(1);
  });
});
