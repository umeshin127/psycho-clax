import { create } from 'zustand';
import { createDefaultPlay } from '../domain/createPlay';
import { createOpaqueId } from '../domain/id';
import { UI_TEXT } from '../config/uiText';
import {
  commitHistory,
  createHistory,
  DEFAULT_HISTORY_LIMIT,
  redoHistory,
  undoHistory,
  type HistoryState,
} from '../domain/history';
import {
  addDrawingToStep,
  clearBallCarrier as clearBallCarrierCommand,
  movePlayerInStep,
  removeDrawingFromStep,
  setBallCarrier as setBallCarrierCommand,
  updateDrawingInStep,
  updatePlayerMetadata,
  validatePlayerMetadata,
  type PlayerMetadataDraft,
  type PlayerMetadataValidationResult,
} from '../domain/playCommands';
import type { DrawingObject, NormalizedPoint, Play } from '../domain/types';
import {
  deleteStep as deleteStepCommand,
  insertStepAfter,
  moveStep as moveStepCommand,
  updateStepDetails as updateStepDetailsCommand,
  validateStepDetails,
  type StepDetailsDraft,
  type StepDetailsValidationResult,
} from '../domain/stepCommands';

interface PlayStoreState {
  history: HistoryState<Play>;
  activeStepId: string;
  revision: number;
  hasHydrated: boolean;
  hydrate: (play: Play) => void;
  movePlayer: (playerId: string, position: NormalizedPoint) => void;
  updatePlayer: (
    playerId: string,
    draft: PlayerMetadataDraft,
  ) => PlayerMetadataValidationResult;
  setBallCarrier: (playerId: string) => void;
  clearBallCarrier: () => void;
  addDrawing: (drawing: DrawingObject) => void;
  updateDrawing: (
    drawingId: string,
    update: (drawing: DrawingObject) => DrawingObject,
  ) => void;
  deleteDrawing: (drawingId: string) => void;
  selectStep: (stepId: string) => void;
  addStep: () => void;
  duplicateStep: () => void;
  deleteStep: () => void;
  moveStep: (stepId: string, targetIndex: number) => void;
  updateStepDetails: (draft: StepDetailsDraft) => StepDetailsValidationResult;
  undo: () => void;
  redo: () => void;
}

function now(): string {
  return new Date().toISOString();
}

const initialPlay = createDefaultPlay();

function resolveStepId(play: Play, preferredId: string): string {
  return play.steps.some((step) => step.id === preferredId)
    ? preferredId
    : play.steps[0]?.id ?? '';
}

export const usePlayStore = create<PlayStoreState>((set) => ({
  history: createHistory(initialPlay),
  activeStepId: initialPlay.steps[0]?.id ?? '',
  revision: 0,
  hasHydrated: false,
  hydrate: (play) =>
    set({
      history: createHistory(play),
      activeStepId: play.steps[0]?.id ?? '',
      revision: 0,
      hasHydrated: true,
    }),
  movePlayer: (playerId, position) =>
    set((state) => {
      const nextPlay = movePlayerInStep(
        state.history.present,
        state.activeStepId,
        playerId,
        position,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  updatePlayer: (playerId, draft) => {
    const validation = validatePlayerMetadata(draft);
    if (!validation.ok) return validation;
    set((state) => {
      const nextPlay = updatePlayerMetadata(
        state.history.present,
        playerId,
        validation.value,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    });
    return validation;
  },
  setBallCarrier: (playerId) =>
    set((state) => {
      const nextPlay = setBallCarrierCommand(
        state.history.present,
        state.activeStepId,
        playerId,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  clearBallCarrier: () =>
    set((state) => {
      const nextPlay = clearBallCarrierCommand(
        state.history.present,
        state.activeStepId,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  addDrawing: (drawing) =>
    set((state) => {
      const nextPlay = addDrawingToStep(
        state.history.present,
        state.activeStepId,
        drawing,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  updateDrawing: (drawingId, update) =>
    set((state) => {
      const nextPlay = updateDrawingInStep(
        state.history.present,
        state.activeStepId,
        drawingId,
        update,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  deleteDrawing: (drawingId) =>
    set((state) => {
      const nextPlay = removeDrawingFromStep(
        state.history.present,
        state.activeStepId,
        drawingId,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  selectStep: (stepId) =>
    set((state) =>
      state.history.present.steps.some((step) => step.id === stepId)
        ? { ...state, activeStepId: stepId }
        : state,
    ),
  addStep: () =>
    set((state) => {
      const stepId = createOpaqueId('step');
      const nextPlay = insertStepAfter(
        state.history.present,
        state.activeStepId,
        stepId,
        UI_TEXT.steps.newStepName,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, activeStepId: stepId, revision: state.revision + 1 };
    }),
  duplicateStep: () =>
    set((state) => {
      const source = state.history.present.steps.find(
        (step) => step.id === state.activeStepId,
      );
      if (!source) return state;
      const stepId = createOpaqueId('step');
      const nextPlay = insertStepAfter(
        state.history.present,
        source.id,
        stepId,
        UI_TEXT.steps.duplicateName(source.name),
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, activeStepId: stepId, revision: state.revision + 1 };
    }),
  deleteStep: () =>
    set((state) => {
      const currentIndex = state.history.present.steps.findIndex(
        (step) => step.id === state.activeStepId,
      );
      const nextPlay = deleteStepCommand(
        state.history.present,
        state.activeStepId,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      if (history === state.history) return state;
      const nextIndex = Math.min(Math.max(0, currentIndex), nextPlay.steps.length - 1);
      return {
        ...state,
        history,
        activeStepId: nextPlay.steps[nextIndex]?.id ?? '',
        revision: state.revision + 1,
      };
    }),
  moveStep: (stepId, targetIndex) =>
    set((state) => {
      const nextPlay = moveStepCommand(
        state.history.present,
        stepId,
        targetIndex,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    }),
  updateStepDetails: (draft) => {
    const validation = validateStepDetails(draft);
    if (!validation.ok) return validation;
    set((state) => {
      const nextPlay = updateStepDetailsCommand(
        state.history.present,
        state.activeStepId,
        validation.value,
        now(),
      );
      const history = commitHistory(state.history, nextPlay, DEFAULT_HISTORY_LIMIT);
      return history === state.history
        ? state
        : { ...state, history, revision: state.revision + 1 };
    });
    return validation;
  },
  undo: () =>
    set((state) => {
      const history = undoHistory(state.history);
      return history === state.history
        ? state
        : {
            ...state,
            history,
            activeStepId: resolveStepId(history.present, state.activeStepId),
            revision: state.revision + 1,
          };
    }),
  redo: () =>
    set((state) => {
      const history = redoHistory(state.history);
      return history === state.history
        ? state
        : {
            ...state,
            history,
            activeStepId: resolveStepId(history.present, state.activeStepId),
            revision: state.revision + 1,
          };
    }),
}));
