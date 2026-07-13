import { clampNormalized } from './coordinates';
import type { BallState, NormalizedPoint, PlayStep, PlayerState } from './types';

export interface PlaybackFrame extends PlayStep {
  playbackProgress: number;
}

function interpolatePoint(
  start: NormalizedPoint,
  end: NormalizedPoint,
  progress: number,
): NormalizedPoint {
  return {
    x: start.x + (end.x - start.x) * progress,
    y: start.y + (end.y - start.y) * progress,
  };
}

export function interpolatePlayerStates(
  from: readonly PlayerState[],
  to: readonly PlayerState[],
  progress: number,
): PlayerState[] {
  const safeProgress = clampNormalized(progress);
  const toById = new Map(to.map((state) => [state.playerId, state]));
  const fromIds = new Set(from.map((state) => state.playerId));
  const interpolated = from.map((state) => {
    const target = toById.get(state.playerId);
    if (!target) return { ...state, position: { ...state.position } };
    return {
      playerId: state.playerId,
      position: interpolatePoint(state.position, target.position, safeProgress),
      visible: safeProgress < 1 ? state.visible : target.visible,
    };
  });
  for (const state of to) {
    if (!fromIds.has(state.playerId)) {
      interpolated.push({ ...state, position: { ...state.position } });
    }
  }
  return interpolated;
}

export function resolveBallPosition(
  ball: BallState,
  playerStates: readonly PlayerState[],
): NormalizedPoint | null {
  if (ball.kind === 'free') return { ...ball.position };
  const carrier = playerStates.find(
    (state) => state.playerId === ball.playerId && state.visible,
  );
  return carrier ? { ...carrier.position } : null;
}

export function interpolateBallState(
  fromBall: BallState,
  toBall: BallState,
  fromPlayers: readonly PlayerState[],
  toPlayers: readonly PlayerState[],
  interpolatedPlayers: readonly PlayerState[],
  progress: number,
): BallState {
  const safeProgress = clampNormalized(progress);
  if (
    fromBall.kind === 'possessed' &&
    toBall.kind === 'possessed' &&
    fromBall.playerId === toBall.playerId &&
    interpolatedPlayers.some(
      (state) => state.playerId === fromBall.playerId && state.visible,
    )
  ) {
    return { kind: 'possessed', playerId: fromBall.playerId };
  }
  const start = resolveBallPosition(fromBall, fromPlayers);
  const end = resolveBallPosition(toBall, toPlayers);
  if (!start && !end) return { kind: 'free', position: { x: 0.5, y: 0.5 } };
  return {
    kind: 'free',
    position: interpolatePoint(start ?? end ?? { x: 0.5, y: 0.5 }, end ?? start ?? { x: 0.5, y: 0.5 }, safeProgress),
  };
}

export function interpolateStep(
  from: PlayStep,
  to: PlayStep,
  progress: number,
): PlaybackFrame {
  const safeProgress = clampNormalized(progress);
  const playerStates = interpolatePlayerStates(from.playerStates, to.playerStates, safeProgress);
  return {
    ...from,
    playerStates,
    ball: interpolateBallState(
      from.ball,
      to.ball,
      from.playerStates,
      to.playerStates,
      playerStates,
      safeProgress,
    ),
    drawings: safeProgress < 1 ? from.drawings : to.drawings,
    playbackProgress: safeProgress,
  };
}
