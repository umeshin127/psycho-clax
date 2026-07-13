import { createDefaultPlay } from './createPlay';
import type { BallState, DrawingObject, Play } from './types';

export const PLAYBOOK_CONTAINER_VERSION = 1 as const;
export type PlaybookContainerVersion = typeof PLAYBOOK_CONTAINER_VERSION;

export interface PlaybookDocument {
  containerVersion: PlaybookContainerVersion;
  activePlayId: string;
  updatedAt: string;
  plays: Play[];
}

export const PLAY_TITLE_LIMITS = { maxLength: 80 } as const;

export type PlayTitleValidationResult =
  | { ok: true; value: string }
  | { ok: false; code: 'title-required' | 'title-too-long' };

type IdFactory = (prefix: string) => string;

export function createPlaybookDocument(play = createDefaultPlay()): PlaybookDocument {
  return {
    containerVersion: PLAYBOOK_CONTAINER_VERSION,
    activePlayId: play.id,
    updatedAt: play.updatedAt,
    plays: [play],
  };
}

export function validatePlayTitle(title: string): PlayTitleValidationResult {
  const value = title.trim();
  if (value.length === 0) return { ok: false, code: 'title-required' };
  if (value.length > PLAY_TITLE_LIMITS.maxLength) return { ok: false, code: 'title-too-long' };
  return { ok: true, value };
}

export function updatePlayTitle(play: Play, title: string, updatedAt: string): Play {
  return play.title === title ? play : { ...play, title, updatedAt };
}

function remapBall(ball: BallState, playerIds: ReadonlyMap<string, string>): BallState {
  if (ball.kind === 'free') return { kind: 'free', position: { ...ball.position } };
  return { kind: 'possessed', playerId: playerIds.get(ball.playerId) ?? ball.playerId };
}

function remapDrawing(drawing: DrawingObject, idFactory: IdFactory): DrawingObject {
  const id = idFactory('drawing');
  if (drawing.type === 'ellipse') return { ...drawing, id, center: { ...drawing.center } };
  if (drawing.type === 'rectangle') return { ...drawing, id, origin: { ...drawing.origin } };
  if (drawing.type === 'text') return { ...drawing, id, position: { ...drawing.position } };
  if (drawing.type === 'line') {
    return { ...drawing, id, points: [{ ...drawing.points[0] }, { ...drawing.points[1] }] };
  }
  return { ...drawing, id, points: drawing.points.map((point) => ({ ...point })) };
}

export function duplicatePlayWithNewIds(
  source: Play,
  title: string,
  updatedAt: string,
  idFactory: IdFactory,
): Play {
  const playerIds = new Map<string, string>();
  const players = source.players.map((player) => {
    const id = idFactory(`player-${player.teamId}`);
    playerIds.set(player.id, id);
    return { ...player, id };
  });
  return {
    ...source,
    id: idFactory('play'),
    title,
    createdAt: updatedAt,
    updatedAt,
    players,
    steps: source.steps.map((step) => ({
      ...step,
      id: idFactory('step'),
      playerStates: step.playerStates.map((state) => ({
        ...state,
        playerId: playerIds.get(state.playerId) ?? state.playerId,
        position: { ...state.position },
      })),
      ball: remapBall(step.ball, playerIds),
      drawings: step.drawings.map((drawing) => remapDrawing(drawing, idFactory)),
    })),
  };
}

export function appendPlaybookPlays(
  playbook: PlaybookDocument,
  plays: readonly Play[],
  updatedAt: string,
): PlaybookDocument {
  if (plays.length === 0) return playbook;
  return {
    ...playbook,
    activePlayId: plays[0]?.id ?? playbook.activePlayId,
    updatedAt,
    plays: [...playbook.plays, ...plays],
  };
}

export function deletePlaybookPlay(
  playbook: PlaybookDocument,
  playId: string,
  updatedAt: string,
): PlaybookDocument {
  if (playbook.plays.length <= 1) return playbook;
  const index = playbook.plays.findIndex((play) => play.id === playId);
  if (index < 0) return playbook;
  const plays = playbook.plays.filter((play) => play.id !== playId);
  const activePlayId =
    playbook.activePlayId === playId
      ? plays[Math.min(index, plays.length - 1)]?.id ?? plays[0]?.id ?? ''
      : playbook.activePlayId;
  return { ...playbook, plays, activePlayId, updatedAt };
}
