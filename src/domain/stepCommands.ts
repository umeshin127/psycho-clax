import type { BallState, DrawingObject, Play, PlayStep } from './types';

export const STEP_LIMITS = {
  nameMaxLength: 60,
  descriptionMaxLength: 1000,
  transitionMinMs: 200,
  transitionMaxMs: 10000,
} as const;

export interface StepDetailsDraft {
  name: string;
  description: string;
  transitionDurationMs: number;
}

export type StepDetailsErrorCode =
  | 'name-required'
  | 'name-too-long'
  | 'description-too-long'
  | 'duration-invalid';

export type StepDetailsValidationResult =
  | { ok: true; value: StepDetailsDraft }
  | { ok: false; code: StepDetailsErrorCode };

function cloneBall(ball: BallState): BallState {
  return ball.kind === 'possessed'
    ? { kind: 'possessed', playerId: ball.playerId }
    : { kind: 'free', position: { ...ball.position } };
}

function cloneDrawing(drawing: DrawingObject): DrawingObject {
  if (drawing.type === 'ellipse') {
    return { ...drawing, center: { ...drawing.center } };
  }
  if (drawing.type === 'rectangle') {
    return { ...drawing, origin: { ...drawing.origin } };
  }
  if (drawing.type === 'text') {
    return { ...drawing, position: { ...drawing.position } };
  }
  if (drawing.type === 'line') {
    return {
      ...drawing,
      points: [{ ...drawing.points[0] }, { ...drawing.points[1] }],
    };
  }
  return { ...drawing, points: drawing.points.map((point) => ({ ...point })) };
}

export function cloneStepSnapshot(
  source: PlayStep,
  id: string,
  name: string,
): PlayStep {
  return {
    ...source,
    id,
    name,
    playerStates: source.playerStates.map((state) => ({
      ...state,
      position: { ...state.position },
    })),
    ball: cloneBall(source.ball),
    drawings: source.drawings.map(cloneDrawing),
  };
}

export function insertStepAfter(
  play: Play,
  sourceStepId: string,
  newStepId: string,
  name: string,
  updatedAt: string,
): Play {
  if (play.steps.some((step) => step.id === newStepId)) return play;
  const sourceIndex = play.steps.findIndex((step) => step.id === sourceStepId);
  const source = play.steps[sourceIndex];
  if (!source) return play;
  const step = cloneStepSnapshot(source, newStepId, name);
  const steps = [...play.steps];
  steps.splice(sourceIndex + 1, 0, step);
  return { ...play, updatedAt, steps };
}

export function deleteStep(
  play: Play,
  stepId: string,
  updatedAt: string,
): Play {
  if (play.steps.length <= 1 || !play.steps.some((step) => step.id === stepId)) return play;
  return {
    ...play,
    updatedAt,
    steps: play.steps.filter((step) => step.id !== stepId),
  };
}

export function moveStep(
  play: Play,
  stepId: string,
  targetIndex: number,
  updatedAt: string,
): Play {
  const fromIndex = play.steps.findIndex((step) => step.id === stepId);
  if (fromIndex < 0) return play;
  const safeIndex = Math.min(play.steps.length - 1, Math.max(0, Math.floor(targetIndex)));
  if (fromIndex === safeIndex) return play;
  const steps = [...play.steps];
  const [step] = steps.splice(fromIndex, 1);
  if (!step) return play;
  steps.splice(safeIndex, 0, step);
  return { ...play, updatedAt, steps };
}

export function validateStepDetails(draft: StepDetailsDraft): StepDetailsValidationResult {
  const name = draft.name.trim();
  const description = draft.description.trim();
  const duration = draft.transitionDurationMs;
  if (name.length === 0) return { ok: false, code: 'name-required' };
  if (name.length > STEP_LIMITS.nameMaxLength) return { ok: false, code: 'name-too-long' };
  if (description.length > STEP_LIMITS.descriptionMaxLength) {
    return { ok: false, code: 'description-too-long' };
  }
  if (
    !Number.isInteger(duration) ||
    duration < STEP_LIMITS.transitionMinMs ||
    duration > STEP_LIMITS.transitionMaxMs
  ) {
    return { ok: false, code: 'duration-invalid' };
  }
  return { ok: true, value: { name, description, transitionDurationMs: duration } };
}

export function updateStepDetails(
  play: Play,
  stepId: string,
  details: StepDetailsDraft,
  updatedAt: string,
): Play {
  let didChange = false;
  const steps = play.steps.map((step) => {
    if (
      step.id !== stepId ||
      (step.name === details.name &&
        step.description === details.description &&
        step.transitionDurationMs === details.transitionDurationMs)
    ) {
      return step;
    }
    didChange = true;
    return { ...step, ...details };
  });
  return didChange ? { ...play, updatedAt, steps } : play;
}
