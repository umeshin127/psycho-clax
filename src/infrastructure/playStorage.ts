import { CURRENT_SCHEMA_VERSION, type Play } from '../domain/types';
import { createDefaultPlay } from '../domain/createPlay';
import { UI_TEXT } from '../config/uiText';
import { DRAWING_LIMITS } from '../domain/drawingGeometry';
import { validatePlayTitle } from '../domain/playbook';
import { validatePlayerMetadata } from '../domain/playCommands';
import { validateStepDetails } from '../domain/stepCommands';

export const DEFAULT_PLAY_STORAGE_KEY = 'psycho-clax.active-play.v1';

export type LoadPlayResult =
  | { status: 'success'; play: Play }
  | { status: 'missing' }
  | { status: 'error'; message: string };

export type SavePlayResult =
  | { status: 'success' }
  | { status: 'error'; message: string };

export interface RestorePlayResult {
  play: Play;
  recoveredFromStorage: boolean;
  error: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNormalizedPoint(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.x === 'number' &&
    Number.isFinite(value.x) &&
    value.x >= 0 &&
    value.x <= 1 &&
    typeof value.y === 'number' &&
    Number.isFinite(value.y) &&
    value.y >= 0 &&
    value.y <= 1
  );
}

function isPlayer(value: unknown): boolean {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    value.id.length === 0 ||
    !(value.teamId === 'home' || value.teamId === 'away') ||
    typeof value.name !== 'string' ||
    typeof value.number !== 'string' ||
    typeof value.positionLabel !== 'string'
  ) {
    return false;
  }
  return validatePlayerMetadata({
    name: value.name,
    number: value.number,
    positionLabel: value.positionLabel,
  }).ok;
}

function isPlayerState(value: unknown, playerIds: ReadonlySet<string>): boolean {
  return (
    isRecord(value) &&
    typeof value.playerId === 'string' &&
    playerIds.has(value.playerId) &&
    typeof value.visible === 'boolean' &&
    isNormalizedPoint(value.position)
  );
}

function isBallState(
  value: unknown,
  playerIds: ReadonlySet<string>,
  visiblePlayerIds: ReadonlySet<string>,
): boolean {
  if (!isRecord(value)) return false;
  if (value.kind === 'free') return isNormalizedPoint(value.position);
  return (
    value.kind === 'possessed' &&
    typeof value.playerId === 'string' &&
    playerIds.has(value.playerId) &&
    visiblePlayerIds.has(value.playerId)
  );
}

function isFiniteRange(value: unknown, minimum: number, maximum: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= minimum &&
    value <= maximum
  );
}

function hasDrawingBase(value: Record<string, unknown>): boolean {
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.color === 'string' &&
    value.color.length > 0 &&
    isFiniteRange(
      value.strokeWidth,
      DRAWING_LIMITS.strokeWidth.min,
      DRAWING_LIMITS.strokeWidth.max,
    )
  );
}

function hasOptionalFillOpacity(value: Record<string, unknown>): boolean {
  return (
    value.fillOpacity === undefined ||
    isFiniteRange(
      value.fillOpacity,
      DRAWING_LIMITS.fillOpacity.min,
      DRAWING_LIMITS.fillOpacity.max,
    )
  );
}

function isDrawingObject(value: unknown): boolean {
  if (!isRecord(value) || typeof value.type !== 'string') return false;

  if (value.type === 'text') {
    return (
      typeof value.id === 'string' &&
      value.id.length > 0 &&
      typeof value.color === 'string' &&
      value.color.length > 0 &&
      isNormalizedPoint(value.position) &&
      typeof value.text === 'string' &&
      value.text.trim().length > 0 &&
      isFiniteRange(
        value.fontSize,
        DRAWING_LIMITS.fontSize.min,
        DRAWING_LIMITS.fontSize.max,
      )
    );
  }

  if (!hasDrawingBase(value)) return false;
  if (value.type === 'arrow') {
    return (
      (value.arrowKind === 'movement' ||
        value.arrowKind === 'pass' ||
        value.arrowKind === 'dodge' ||
        value.arrowKind === 'shot') &&
      Array.isArray(value.points) &&
      value.points.length >= 2 &&
      value.points.length <= DRAWING_LIMITS.maxFreehandPoints &&
      value.points.every(isNormalizedPoint)
    );
  }
  if (value.type === 'line') {
    return (
      value.lineKind === 'pick' &&
      Array.isArray(value.points) &&
      value.points.length === 2 &&
      value.points.every(isNormalizedPoint)
    );
  }
  if (value.type === 'freehand') {
    return (
      Array.isArray(value.points) &&
      value.points.length >= 2 &&
      value.points.length <= DRAWING_LIMITS.maxFreehandPoints &&
      value.points.every(isNormalizedPoint)
    );
  }
  if (value.type === 'ellipse') {
    return (
      isNormalizedPoint(value.center) &&
      isFiniteRange(value.radiusX, 0.0001, 1) &&
      isFiniteRange(value.radiusY, 0.0001, 1) &&
      hasOptionalFillOpacity(value) &&
      isRecord(value.center) &&
      typeof value.center.x === 'number' &&
      typeof value.center.y === 'number' &&
      value.center.x - value.radiusX >= 0 &&
      value.center.x + value.radiusX <= 1 &&
      value.center.y - value.radiusY >= 0 &&
      value.center.y + value.radiusY <= 1
    );
  }
  if (value.type === 'rectangle') {
    return (
      isNormalizedPoint(value.origin) &&
      isFiniteRange(value.width, 0.0001, 1) &&
      isFiniteRange(value.height, 0.0001, 1) &&
      hasOptionalFillOpacity(value) &&
      isRecord(value.origin) &&
      typeof value.origin.x === 'number' &&
      typeof value.origin.y === 'number' &&
      value.origin.x + value.width <= 1 &&
      value.origin.y + value.height <= 1
    );
  }
  return false;
}

function isPlayStep(value: unknown, playerIds: ReadonlySet<string>): boolean {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    value.id.length === 0 ||
    typeof value.name !== 'string' ||
    typeof value.description !== 'string' ||
    typeof value.transitionDurationMs !== 'number' ||
    !Number.isFinite(value.transitionDurationMs) ||
    !Array.isArray(value.playerStates) ||
    !Array.isArray(value.drawings) ||
    !value.playerStates.every((state) => isPlayerState(state, playerIds)) ||
    !value.drawings.every(isDrawingObject)
  ) {
    return false;
  }
  if (
    !validateStepDetails({
      name: value.name,
      description: value.description,
      transitionDurationMs: value.transitionDurationMs,
    }).ok
  ) {
    return false;
  }
  const stateIds = value.playerStates.map((state) =>
    isRecord(state) && typeof state.playerId === 'string' ? state.playerId : '',
  );
  if (new Set(stateIds).size !== stateIds.length) return false;
  const visiblePlayerIds = new Set(
    value.playerStates.flatMap((state) =>
      isRecord(state) && state.visible === true && typeof state.playerId === 'string'
        ? [state.playerId]
        : [],
    ),
  );
  const drawingIds = value.drawings.map((drawing) =>
    isRecord(drawing) && typeof drawing.id === 'string' ? drawing.id : '',
  );
  return (
    new Set(drawingIds).size === drawingIds.length &&
    isBallState(value.ball, playerIds, visiblePlayerIds)
  );
}

export function isSupportedPlay(value: unknown): value is Play {
  if (
    !isRecord(value) ||
    value.schemaVersion !== CURRENT_SCHEMA_VERSION ||
    typeof value.id !== 'string' ||
    value.id.length === 0 ||
    typeof value.title !== 'string' ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string' ||
    !(
      value.fieldView === 'full' ||
      value.fieldView === 'offense-half' ||
      value.fieldView === 'defense-half'
    ) ||
    !isRecord(value.playback) ||
    typeof value.playback.speed !== 'number' ||
    !Number.isFinite(value.playback.speed) ||
    typeof value.playback.loop !== 'boolean' ||
    !Array.isArray(value.players) ||
    value.players.length === 0 ||
    !value.players.every(isPlayer) ||
    !Array.isArray(value.steps) ||
    value.steps.length === 0
  ) {
    return false;
  }
  if (!validatePlayTitle(value.title).ok) return false;
  const playerIds = value.players.map((player) =>
    isRecord(player) && typeof player.id === 'string' ? player.id : '',
  );
  if (new Set(playerIds).size !== playerIds.length) return false;
  const playerIdSet = new Set(playerIds);
  return (
    value.steps.every((step) => isPlayStep(step, playerIdSet)) &&
    new Set(
      value.steps.map((step) => (isRecord(step) && typeof step.id === 'string' ? step.id : '')),
    ).size === value.steps.length
  );
}

export function loadPlay(storage: Storage, key = DEFAULT_PLAY_STORAGE_KEY): LoadPlayResult {
  let serialized: string | null;

  try {
    serialized = storage.getItem(key);
  } catch {
    return { status: 'error', message: UI_TEXT.storageErrors.read };
  }

  if (serialized === null) {
    return { status: 'missing' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch {
    return { status: 'error', message: UI_TEXT.storageErrors.invalidJson };
  }

  if (!isSupportedPlay(parsed)) {
    return {
      status: 'error',
      message: UI_TEXT.storageErrors.unsupportedDocument,
    };
  }

  return { status: 'success', play: parsed };
}

export function savePlay(
  storage: Storage,
  play: Play,
  key = DEFAULT_PLAY_STORAGE_KEY,
): SavePlayResult {
  try {
    storage.setItem(key, JSON.stringify(play));
    return { status: 'success' };
  } catch {
    return { status: 'error', message: UI_TEXT.storageErrors.write };
  }
}

export function restorePlay(storage: Storage): RestorePlayResult {
  const result = loadPlay(storage);
  if (result.status === 'success') {
    return { play: result.play, recoveredFromStorage: true, error: null };
  }
  return {
    play: createDefaultPlay(),
    recoveredFromStorage: false,
    error: result.status === 'error' ? result.message : null,
  };
}
