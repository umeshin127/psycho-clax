import { UI_TEXT } from '../config/uiText';
import {
  PLAYBOOK_CONTAINER_VERSION,
  createPlaybookDocument,
  type PlaybookDocument,
} from '../domain/playbook';
import { isSupportedPlay, loadPlay } from './playStorage';

export const PLAYBOOK_STORAGE_KEY = 'psycho-clax.playbook.v1';

export type LoadPlaybookResult =
  | { status: 'success'; playbook: PlaybookDocument }
  | { status: 'missing' }
  | { status: 'error'; message: string };

export interface RestorePlaybookResult {
  playbook: PlaybookDocument;
  recoveredFromStorage: boolean;
  migratedLegacyPlay: boolean;
  error: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isSupportedPlaybook(value: unknown): value is PlaybookDocument {
  if (
    !isRecord(value) ||
    value.containerVersion !== PLAYBOOK_CONTAINER_VERSION ||
    typeof value.activePlayId !== 'string' ||
    typeof value.updatedAt !== 'string' ||
    !Array.isArray(value.plays) ||
    value.plays.length === 0 ||
    !value.plays.every(isSupportedPlay)
  ) {
    return false;
  }
  const ids = value.plays.map((play) => (isRecord(play) && typeof play.id === 'string' ? play.id : ''));
  return new Set(ids).size === ids.length && ids.includes(value.activePlayId);
}

export function loadPlaybook(storage: Storage): LoadPlaybookResult {
  let serialized: string | null;
  try {
    serialized = storage.getItem(PLAYBOOK_STORAGE_KEY);
  } catch {
    return { status: 'error', message: UI_TEXT.storageErrors.read };
  }
  if (serialized === null) return { status: 'missing' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch {
    return { status: 'error', message: UI_TEXT.storageErrors.invalidJson };
  }
  return isSupportedPlaybook(parsed)
    ? { status: 'success', playbook: parsed }
    : { status: 'error', message: UI_TEXT.storageErrors.unsupportedPlaybook };
}

export function savePlaybook(storage: Storage, playbook: PlaybookDocument) {
  try {
    storage.setItem(PLAYBOOK_STORAGE_KEY, JSON.stringify(playbook));
    return { status: 'success' as const };
  } catch {
    return { status: 'error' as const, message: UI_TEXT.storageErrors.write };
  }
}

export function restorePlaybook(storage: Storage): RestorePlaybookResult {
  const stored = loadPlaybook(storage);
  if (stored.status === 'success') {
    return {
      playbook: stored.playbook,
      recoveredFromStorage: true,
      migratedLegacyPlay: false,
      error: null,
    };
  }
  const legacy = loadPlay(storage);
  if (legacy.status === 'success') {
    const playbook = createPlaybookDocument(legacy.play);
    const migrationSave = savePlaybook(storage, playbook);
    return {
      playbook,
      recoveredFromStorage: true,
      migratedLegacyPlay: true,
      error:
        migrationSave.status === 'error'
          ? migrationSave.message
          : stored.status === 'error'
            ? stored.message
            : null,
    };
  }
  return {
    playbook: createPlaybookDocument(),
    recoveredFromStorage: false,
    migratedLegacyPlay: false,
    error:
      stored.status === 'error'
        ? stored.message
        : legacy.status === 'error'
          ? legacy.message
          : null,
  };
}
