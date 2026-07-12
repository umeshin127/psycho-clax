import { describe, expect, it } from 'vitest';
import { createDefaultPlay } from './createPlay';
import { CURRENT_SCHEMA_VERSION } from './types';

describe('createDefaultPlay', () => {
  it('creates a versioned two-team play with the required formation', () => {
    const play = createDefaultPlay(new Date('2026-01-02T03:04:05.000Z'));

    expect(play.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(play.createdAt).toBe('2026-01-02T03:04:05.000Z');
    expect(play.players).toHaveLength(20);
    expect(play.players.filter((player) => player.teamId === 'home')).toHaveLength(10);
    expect(play.players.filter((player) => player.teamId === 'away')).toHaveLength(10);
    expect(play.steps).toHaveLength(1);
    expect(play.steps[0]?.playerStates).toHaveLength(20);
  });

  it('uses normalized coordinates for every initial player state', () => {
    const play = createDefaultPlay();

    for (const state of play.steps[0]?.playerStates ?? []) {
      expect(state.position.x).toBeGreaterThanOrEqual(0);
      expect(state.position.x).toBeLessThanOrEqual(1);
      expect(state.position.y).toBeGreaterThanOrEqual(0);
      expect(state.position.y).toBeLessThanOrEqual(1);
    }
  });

  it('does not place two initial players at the exact same coordinate', () => {
    const play = createDefaultPlay();
    const positions = (play.steps[0]?.playerStates ?? []).map(
      (state) => `${state.position.x}:${state.position.y}`,
    );

    expect(new Set(positions).size).toBe(20);
  });
});
