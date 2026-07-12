import type { FieldViewport, StagePoint } from '../../domain/field/fieldViewport';
import { MEN_FIELD_DIMENSIONS } from '../../domain/field/fieldDimensions';
import type { BallState, Player, PlayerState } from '../../domain/types';

export const PLAYER_MARKER_CONFIG = {
  radius: {
    minPx: 14,
    maxPx: 22,
    fieldYards: 1.7,
  },
  numberFont: {
    minPx: 12,
    maxPx: 17,
    radiusMultiplier: 0.82,
  },
  positionFont: {
    minPx: 8,
    maxPx: 11,
    radiusMultiplier: 0.5,
  },
  ball: {
    minRadiusPx: 4,
    maxRadiusPx: 6,
    markerRadiusMultiplier: 0.28,
    offsetMultiplier: 0.72,
  },
  carrierHaloWidthPx: 3,
} as const;

export interface PlayerMarkerMetrics {
  radius: number;
  numberFontSize: number;
  positionFontSize: number;
  ballRadius: number;
  ballOffset: StagePoint;
}

export interface PlayerRenderItem {
  player: Player;
  state: PlayerState;
  isBallCarrier: boolean;
}

export type BallRenderTarget =
  | { kind: 'possessed'; playerId: string; position: PlayerState['position'] }
  | { kind: 'free'; position: PlayerState['position'] };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function calculatePlayerMarkerRadius(pixelsPerFieldYard: number): number {
  const safeScale = Number.isFinite(pixelsPerFieldYard) ? Math.max(0, pixelsPerFieldYard) : 0;

  return clamp(
    safeScale * PLAYER_MARKER_CONFIG.radius.fieldYards,
    PLAYER_MARKER_CONFIG.radius.minPx,
    PLAYER_MARKER_CONFIG.radius.maxPx,
  );
}

export function calculatePlayerMarkerMetrics(viewport: FieldViewport): PlayerMarkerMetrics {
  const visibleFieldLengthYards =
    MEN_FIELD_DIMENSIONS.lengthYards * (viewport.bounds.maxX - viewport.bounds.minX);
  const pixelsPerFieldYard = viewport.fieldRect.width / visibleFieldLengthYards;
  const radius = calculatePlayerMarkerRadius(pixelsPerFieldYard);

  return {
    radius,
    numberFontSize: clamp(
      radius * PLAYER_MARKER_CONFIG.numberFont.radiusMultiplier,
      PLAYER_MARKER_CONFIG.numberFont.minPx,
      PLAYER_MARKER_CONFIG.numberFont.maxPx,
    ),
    positionFontSize: clamp(
      radius * PLAYER_MARKER_CONFIG.positionFont.radiusMultiplier,
      PLAYER_MARKER_CONFIG.positionFont.minPx,
      PLAYER_MARKER_CONFIG.positionFont.maxPx,
    ),
    ballRadius: clamp(
      radius * PLAYER_MARKER_CONFIG.ball.markerRadiusMultiplier,
      PLAYER_MARKER_CONFIG.ball.minRadiusPx,
      PLAYER_MARKER_CONFIG.ball.maxRadiusPx,
    ),
    ballOffset: {
      x: radius * PLAYER_MARKER_CONFIG.ball.offsetMultiplier,
      y: -radius * PLAYER_MARKER_CONFIG.ball.offsetMultiplier,
    },
  };
}

export function resolvePlayerRenderItems(
  players: readonly Player[],
  playerStates: readonly PlayerState[],
  ball: BallState,
): PlayerRenderItem[] {
  const statesByPlayerId = new Map(playerStates.map((state) => [state.playerId, state]));
  const carrierId = ball.kind === 'possessed' ? ball.playerId : null;

  return players.flatMap((player) => {
    const state = statesByPlayerId.get(player.id);
    if (!state?.visible) return [];

    return [{ player, state, isBallCarrier: player.id === carrierId }];
  });
}

export function resolveBallRenderTarget(
  ball: BallState,
  playerStates: readonly PlayerState[],
): BallRenderTarget | null {
  if (ball.kind === 'free') {
    return { kind: 'free', position: ball.position };
  }

  const carrierState = playerStates.find(
    (state) => state.playerId === ball.playerId && state.visible,
  );

  return carrierState
    ? { kind: 'possessed', playerId: ball.playerId, position: carrierState.position }
    : null;
}
