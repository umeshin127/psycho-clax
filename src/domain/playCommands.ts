import { clampPoint } from './coordinates';
import type { DrawingObject, NormalizedPoint, Play, Player, PlayStep } from './types';

const POSITION_EPSILON = 0.000001;

export const PLAYER_METADATA_LIMITS = {
  nameMaxLength: 40,
  positionMaxLength: 8,
} as const;

export interface PlayerMetadataDraft {
  name: string;
  number: string;
  positionLabel: string;
}

export type PlayerMetadataField = keyof PlayerMetadataDraft;
export type PlayerMetadataErrorCode =
  | 'name-required'
  | 'name-too-long'
  | 'number-invalid'
  | 'position-required'
  | 'position-too-long';

export type PlayerMetadataValidationResult =
  | { ok: true; value: PlayerMetadataDraft }
  | { ok: false; field: PlayerMetadataField; code: PlayerMetadataErrorCode };

function pointsEqual(left: NormalizedPoint, right: NormalizedPoint): boolean {
  return (
    Math.abs(left.x - right.x) <= POSITION_EPSILON &&
    Math.abs(left.y - right.y) <= POSITION_EPSILON
  );
}

function replaceStep(
  play: Play,
  stepId: string,
  update: (step: PlayStep) => PlayStep,
  updatedAt: string,
): Play {
  let didChange = false;
  const steps = play.steps.map((step) => {
    if (step.id !== stepId) return step;
    const nextStep = update(step);
    didChange ||= nextStep !== step;
    return nextStep;
  });

  return didChange ? { ...play, updatedAt, steps } : play;
}

export function movePlayerInStep(
  play: Play,
  stepId: string,
  playerId: string,
  position: NormalizedPoint,
  updatedAt: string,
): Play {
  if (!play.players.some((player) => player.id === playerId)) return play;
  const safePosition = clampPoint(position);

  return replaceStep(
    play,
    stepId,
    (step) => {
      let didChange = false;
      const playerStates = step.playerStates.map((state) => {
        if (state.playerId !== playerId || pointsEqual(state.position, safePosition)) return state;
        didChange = true;
        return { ...state, position: safePosition };
      });

      return didChange ? { ...step, playerStates } : step;
    },
    updatedAt,
  );
}

export function validatePlayerMetadata(
  draft: PlayerMetadataDraft,
): PlayerMetadataValidationResult {
  const name = draft.name.trim();
  const number = draft.number.trim();
  const positionLabel = draft.positionLabel.trim();

  if (name.length === 0) return { ok: false, field: 'name', code: 'name-required' };
  if (name.length > PLAYER_METADATA_LIMITS.nameMaxLength) {
    return { ok: false, field: 'name', code: 'name-too-long' };
  }
  if (!/^\d{1,2}$/.test(number) || Number(number) > 99) {
    return { ok: false, field: 'number', code: 'number-invalid' };
  }
  if (positionLabel.length === 0) {
    return { ok: false, field: 'positionLabel', code: 'position-required' };
  }
  if (positionLabel.length > PLAYER_METADATA_LIMITS.positionMaxLength) {
    return { ok: false, field: 'positionLabel', code: 'position-too-long' };
  }

  return {
    ok: true,
    value: {
      name,
      number: String(Number(number)),
      positionLabel,
    },
  };
}

export function updatePlayerMetadata(
  play: Play,
  playerId: string,
  metadata: PlayerMetadataDraft,
  updatedAt: string,
): Play {
  let didChange = false;
  const players = play.players.map((player): Player => {
    if (
      player.id !== playerId ||
      (player.name === metadata.name &&
        player.number === metadata.number &&
        player.positionLabel === metadata.positionLabel)
    ) {
      return player;
    }
    didChange = true;
    return { ...player, ...metadata };
  });

  return didChange ? { ...play, updatedAt, players } : play;
}

export function setBallCarrier(
  play: Play,
  stepId: string,
  playerId: string,
  updatedAt: string,
): Play {
  if (!play.players.some((player) => player.id === playerId)) return play;

  return replaceStep(
    play,
    stepId,
    (step) => {
      const playerState = step.playerStates.find(
        (state) => state.playerId === playerId && state.visible,
      );
      if (!playerState) return step;
      if (step.ball.kind === 'possessed' && step.ball.playerId === playerId) return step;
      return { ...step, ball: { kind: 'possessed', playerId } };
    },
    updatedAt,
  );
}

export function clearBallCarrier(play: Play, stepId: string, updatedAt: string): Play {
  return replaceStep(
    play,
    stepId,
    (step) => {
      if (step.ball.kind === 'free') return step;
      const carrierId = step.ball.playerId;
      const carrierState = step.playerStates.find(
        (state) => state.playerId === carrierId && state.visible,
      );
      return {
        ...step,
        ball: {
          kind: 'free',
          position: carrierState?.position ?? { x: 0.5, y: 0.5 },
        },
      };
    },
    updatedAt,
  );
}

export function addDrawingToStep(
  play: Play,
  stepId: string,
  drawing: DrawingObject,
  updatedAt: string,
): Play {
  return replaceStep(
    play,
    stepId,
    (step) => {
      if (step.drawings.some((item) => item.id === drawing.id)) return step;
      return { ...step, drawings: [...step.drawings, drawing] };
    },
    updatedAt,
  );
}

export function updateDrawingInStep(
  play: Play,
  stepId: string,
  drawingId: string,
  update: (drawing: DrawingObject) => DrawingObject,
  updatedAt: string,
): Play {
  return replaceStep(
    play,
    stepId,
    (step) => {
      let didChange = false;
      const drawings = step.drawings.map((drawing) => {
        if (drawing.id !== drawingId) return drawing;
        const nextDrawing = update(drawing);
        didChange ||= nextDrawing !== drawing;
        return nextDrawing;
      });
      return didChange ? { ...step, drawings } : step;
    },
    updatedAt,
  );
}

export function removeDrawingFromStep(
  play: Play,
  stepId: string,
  drawingId: string,
  updatedAt: string,
): Play {
  return replaceStep(
    play,
    stepId,
    (step) => {
      const drawings = step.drawings.filter((drawing) => drawing.id !== drawingId);
      return drawings.length === step.drawings.length ? step : { ...step, drawings };
    },
    updatedAt,
  );
}
