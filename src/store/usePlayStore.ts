import { create } from 'zustand';
import { UI_TEXT } from '../config/uiText';
import { createDefaultPlay } from '../domain/createPlay';
import {
  commitHistory,
  createHistory,
  DEFAULT_HISTORY_LIMIT,
  redoHistory,
  undoHistory,
  type HistoryState,
} from '../domain/history';
import { createOpaqueId } from '../domain/id';
import {
  duplicatePlayWithNewIds,
  updatePlayTitle,
  validatePlayTitle,
  type PlaybookDocument,
  type PlayTitleValidationResult,
} from '../domain/playbook';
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
import {
  deleteStep as deleteStepCommand,
  insertStepAfter,
  moveStep as moveStepCommand,
  updateStepDetails as updateStepDetailsCommand,
  validateStepDetails,
  type StepDetailsDraft,
  type StepDetailsValidationResult,
} from '../domain/stepCommands';
import type { DrawingObject, NormalizedPoint, Play } from '../domain/types';

export interface PlaySession {
  history: HistoryState<Play>;
  activeStepId: string;
}

export interface PlayStoreState {
  sessions: Record<string, PlaySession>;
  playOrder: string[];
  activePlayId: string;
  revision: number;
  hasHydrated: boolean;
  hydratePlaybook: (playbook: PlaybookDocument) => void;
  switchPlay: (playId: string) => void;
  createPlay: () => void;
  duplicatePlay: (playId?: string) => void;
  deletePlay: (playId: string) => void;
  renamePlay: (playId: string, title: string) => PlayTitleValidationResult;
  importPlays: (plays: readonly Play[]) => string[];
  movePlayer: (playerId: string, position: NormalizedPoint) => void;
  updatePlayer: (playerId: string, draft: PlayerMetadataDraft) => PlayerMetadataValidationResult;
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

function createSession(play: Play): PlaySession {
  return {
    history: createHistory(play),
    activeStepId: play.steps[0]?.id ?? '',
  };
}

function activeSession(state: PlayStoreState): PlaySession {
  const session = state.sessions[state.activePlayId];
  if (session) return session;
  const fallbackId = state.playOrder[0];
  const fallback = fallbackId ? state.sessions[fallbackId] : undefined;
  if (fallback) return fallback;
  throw new Error('PlayStore has no active play session');
}

function resolveStepId(play: Play, preferredId: string): string {
  return play.steps.some((step) => step.id === preferredId)
    ? preferredId
    : play.steps[0]?.id ?? '';
}

function commitActivePlay(
  state: PlayStoreState,
  play: Play,
  activeStepId = activeSession(state).activeStepId,
): PlayStoreState {
  const session = activeSession(state);
  const history = commitHistory(session.history, play, DEFAULT_HISTORY_LIMIT);
  if (history === session.history) return state;
  return {
    ...state,
    sessions: {
      ...state.sessions,
      [state.activePlayId]: { history, activeStepId: resolveStepId(play, activeStepId) },
    },
    revision: state.revision + 1,
  };
}

const initialPlay = createDefaultPlay();

export const usePlayStore = create<PlayStoreState>((set) => ({
  sessions: { [initialPlay.id]: createSession(initialPlay) },
  playOrder: [initialPlay.id],
  activePlayId: initialPlay.id,
  revision: 0,
  hasHydrated: false,
  hydratePlaybook: (playbook) => {
    const sessions = Object.fromEntries(
      playbook.plays.map((play) => [play.id, createSession(play)]),
    );
    set({
      sessions,
      playOrder: playbook.plays.map((play) => play.id),
      activePlayId: playbook.activePlayId,
      revision: 0,
      hasHydrated: true,
    });
  },
  switchPlay: (playId) =>
    set((state) =>
      state.sessions[playId] && playId !== state.activePlayId
        ? { ...state, activePlayId: playId, revision: state.revision + 1 }
        : state,
    ),
  createPlay: () =>
    set((state) => {
      const play = createDefaultPlay();
      return {
        ...state,
        sessions: { ...state.sessions, [play.id]: createSession(play) },
        playOrder: [...state.playOrder, play.id],
        activePlayId: play.id,
        revision: state.revision + 1,
      };
    }),
  duplicatePlay: (requestedPlayId) =>
    set((state) => {
      const playId = requestedPlayId ?? state.activePlayId;
      const source = state.sessions[playId]?.history.present;
      if (!source) return state;
      const timestamp = now();
      const play = duplicatePlayWithNewIds(
        source,
        UI_TEXT.playbook.duplicateTitle(source.title),
        timestamp,
        createOpaqueId,
      );
      const sourceIndex = state.playOrder.indexOf(playId);
      const playOrder = [...state.playOrder];
      playOrder.splice(sourceIndex + 1, 0, play.id);
      return {
        ...state,
        sessions: { ...state.sessions, [play.id]: createSession(play) },
        playOrder,
        activePlayId: play.id,
        revision: state.revision + 1,
      };
    }),
  deletePlay: (playId) =>
    set((state) => {
      if (state.playOrder.length <= 1 || !state.sessions[playId]) return state;
      const index = state.playOrder.indexOf(playId);
      const playOrder = state.playOrder.filter((id) => id !== playId);
      const sessions = { ...state.sessions };
      delete sessions[playId];
      const activePlayId =
        state.activePlayId === playId
          ? playOrder[Math.min(index, playOrder.length - 1)] ?? playOrder[0] ?? ''
          : state.activePlayId;
      return {
        ...state,
        sessions,
        playOrder,
        activePlayId,
        revision: state.revision + 1,
      };
    }),
  renamePlay: (playId, title) => {
    const validation = validatePlayTitle(title);
    if (!validation.ok) return validation;
    set((state) => {
      const session = state.sessions[playId];
      if (!session) return state;
      const play = updatePlayTitle(session.history.present, validation.value, now());
      const history = commitHistory(session.history, play, DEFAULT_HISTORY_LIMIT);
      if (history === session.history) return state;
      return {
        ...state,
        sessions: { ...state.sessions, [playId]: { ...session, history } },
        revision: state.revision + 1,
      };
    });
    return validation;
  },
  importPlays: (plays) => {
    const importedIds: string[] = [];
    set((state) => {
      if (plays.length === 0) return state;
      const timestamp = now();
      const sessions = { ...state.sessions };
      const playOrder = [...state.playOrder];
      for (const source of plays) {
        const play = duplicatePlayWithNewIds(source, source.title, timestamp, createOpaqueId);
        sessions[play.id] = createSession(play);
        playOrder.push(play.id);
        importedIds.push(play.id);
      }
      return {
        ...state,
        sessions,
        playOrder,
        activePlayId: importedIds[0] ?? state.activePlayId,
        revision: state.revision + 1,
      };
    });
    return importedIds;
  },
  movePlayer: (playerId, position) =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        movePlayerInStep(session.history.present, session.activeStepId, playerId, position, now()),
      );
    }),
  updatePlayer: (playerId, draft) => {
    const validation = validatePlayerMetadata(draft);
    if (!validation.ok) return validation;
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        updatePlayerMetadata(session.history.present, playerId, validation.value, now()),
      );
    });
    return validation;
  },
  setBallCarrier: (playerId) =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        setBallCarrierCommand(session.history.present, session.activeStepId, playerId, now()),
      );
    }),
  clearBallCarrier: () =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        clearBallCarrierCommand(session.history.present, session.activeStepId, now()),
      );
    }),
  addDrawing: (drawing) =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        addDrawingToStep(session.history.present, session.activeStepId, drawing, now()),
      );
    }),
  updateDrawing: (drawingId, update) =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        updateDrawingInStep(session.history.present, session.activeStepId, drawingId, update, now()),
      );
    }),
  deleteDrawing: (drawingId) =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        removeDrawingFromStep(session.history.present, session.activeStepId, drawingId, now()),
      );
    }),
  selectStep: (stepId) =>
    set((state) => {
      const session = activeSession(state);
      if (!session.history.present.steps.some((step) => step.id === stepId)) return state;
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [state.activePlayId]: { ...session, activeStepId: stepId },
        },
      };
    }),
  addStep: () =>
    set((state) => {
      const session = activeSession(state);
      const stepId = createOpaqueId('step');
      const play = insertStepAfter(
        session.history.present,
        session.activeStepId,
        stepId,
        UI_TEXT.steps.newStepName,
        now(),
      );
      return commitActivePlay(state, play, stepId);
    }),
  duplicateStep: () =>
    set((state) => {
      const session = activeSession(state);
      const source = session.history.present.steps.find((step) => step.id === session.activeStepId);
      if (!source) return state;
      const stepId = createOpaqueId('step');
      const play = insertStepAfter(
        session.history.present,
        source.id,
        stepId,
        UI_TEXT.steps.duplicateName(source.name),
        now(),
      );
      return commitActivePlay(state, play, stepId);
    }),
  deleteStep: () =>
    set((state) => {
      const session = activeSession(state);
      const currentIndex = session.history.present.steps.findIndex(
        (step) => step.id === session.activeStepId,
      );
      const play = deleteStepCommand(session.history.present, session.activeStepId, now());
      const nextIndex = Math.min(Math.max(0, currentIndex), play.steps.length - 1);
      return commitActivePlay(state, play, play.steps[nextIndex]?.id ?? '');
    }),
  moveStep: (stepId, targetIndex) =>
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        moveStepCommand(session.history.present, stepId, targetIndex, now()),
      );
    }),
  updateStepDetails: (draft) => {
    const validation = validateStepDetails(draft);
    if (!validation.ok) return validation;
    set((state) => {
      const session = activeSession(state);
      return commitActivePlay(
        state,
        updateStepDetailsCommand(
          session.history.present,
          session.activeStepId,
          validation.value,
          now(),
        ),
      );
    });
    return validation;
  },
  undo: () =>
    set((state) => {
      const session = activeSession(state);
      const history = undoHistory(session.history);
      if (history === session.history) return state;
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [state.activePlayId]: {
            history,
            activeStepId: resolveStepId(history.present, session.activeStepId),
          },
        },
        revision: state.revision + 1,
      };
    }),
  redo: () =>
    set((state) => {
      const session = activeSession(state);
      const history = redoHistory(session.history);
      if (history === session.history) return state;
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [state.activePlayId]: {
            history,
            activeStepId: resolveStepId(history.present, session.activeStepId),
          },
        },
        revision: state.revision + 1,
      };
    }),
}));

export function selectActiveSession(state: PlayStoreState): PlaySession {
  return activeSession(state);
}

export function selectActivePlay(state: PlayStoreState): Play {
  return activeSession(state).history.present;
}

export function selectActiveStepId(state: PlayStoreState): string {
  return activeSession(state).activeStepId;
}

export function selectCanUndo(state: PlayStoreState): boolean {
  return activeSession(state).history.past.length > 0;
}

export function selectCanRedo(state: PlayStoreState): boolean {
  return activeSession(state).history.future.length > 0;
}
