import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from '../domain/createPlay';
import { UI_TEXT } from '../config/uiText';
import { createDragDrawing, DEFAULT_DRAWING_STYLE } from '../domain/drawingGeometry';
import { loadPlay, restorePlay, savePlay } from './playStorage';
import { cloneStepSnapshot } from '../domain/stepCommands';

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

  it('round-trips compatible schema version 1 drawing data', () => {
    const storage = window.localStorage;
    storage.clear();
    const play = createDefaultPlay();
    const drawing = createDragDrawing(
      'ellipse',
      'ellipse-1',
      { x: 0.2, y: 0.2 },
      { x: 0.5, y: 0.5 },
      DEFAULT_DRAWING_STYLE,
    );
    expect(drawing).not.toBeNull();
    if (!drawing || !play.steps[0]) return;
    const edited = {
      ...play,
      steps: [{ ...play.steps[0], drawings: [drawing] }],
    };

    expect(savePlay(storage, edited).status).toBe('success');
    const restored = restorePlay(storage);

    expect(restored.recoveredFromStorage).toBe(true);
    expect(restored.play.schemaVersion).toBe(1);
    expect(restored.play.steps[0]?.drawings[0]).toEqual(drawing);
  });

  it('loads schema version 1 area drawings saved before fill opacity existed', () => {
    const storage = window.localStorage;
    storage.clear();
    const play = createDefaultPlay();
    const drawing = createDragDrawing(
      'rectangle',
      'legacy-rectangle',
      { x: 0.2, y: 0.2 },
      { x: 0.4, y: 0.4 },
      DEFAULT_DRAWING_STYLE,
    );
    if (!drawing || drawing.type !== 'rectangle' || !play.steps[0]) return;
    const legacyDrawing = {
      id: drawing.id,
      type: drawing.type,
      origin: drawing.origin,
      width: drawing.width,
      height: drawing.height,
      color: drawing.color,
      strokeWidth: drawing.strokeWidth,
    };
    const legacyPlay = {
      ...play,
      steps: [{ ...play.steps[0], drawings: [legacyDrawing] }],
    };
    storage.setItem('psycho-clax.active-play.v1', JSON.stringify(legacyPlay));

    const restored = restorePlay(storage);

    expect(restored.recoveredFromStorage).toBe(true);
    expect(restored.play.steps[0]?.drawings[0]).not.toHaveProperty('fillOpacity');
  });

  it('rejects invalid drawing geometry and safely restores the default play', () => {
    const storage = window.localStorage;
    storage.clear();
    const play = createDefaultPlay();
    if (!play.steps[0]) return;
    const invalidPlay = {
      ...play,
      steps: [
        {
          ...play.steps[0],
          drawings: [
            {
              id: 'outside',
              type: 'rectangle',
              origin: { x: 0.9, y: 0.9 },
              width: 0.5,
              height: 0.5,
              color: '#ffffff',
              strokeWidth: 0.006,
            },
          ],
        },
      ],
    };
    storage.setItem('psycho-clax.active-play.v1', JSON.stringify(invalidPlay));

    const restored = restorePlay(storage);

    expect(restored.recoveredFromStorage).toBe(false);
    expect(restored.error).toBe(UI_TEXT.storageErrors.unsupportedDocument);
    expect(restored.play.steps[0]?.drawings).toEqual([]);
  });

  it('round-trips every step and its ordering', () => {
    const storage = window.localStorage;
    storage.clear();
    const play = createDefaultPlay();
    const first = play.steps[0];
    if (!first) return;
    const second = cloneStepSnapshot(first, 'second', 'SLIDE');
    second.description = 'スライド説明';
    second.transitionDurationMs = 1400;
    const multiStep = { ...play, steps: [second, first] };

    savePlay(storage, multiStep);
    const restored = restorePlay(storage);

    expect(restored.play.steps.map((step) => step.id)).toEqual(['second', first.id]);
    expect(restored.play.steps[0]).toMatchObject({
      name: 'SLIDE',
      description: 'スライド説明',
      transitionDurationMs: 1400,
    });
  });
});
