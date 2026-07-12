import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from '../domain/createPlay';
import { UI_TEXT } from '../config/uiText';
import { loadPlay, savePlay } from './playStorage';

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
});
