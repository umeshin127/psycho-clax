import { CURRENT_SCHEMA_VERSION, type Play } from '../domain/types';
import { UI_TEXT } from '../config/uiText';

export const DEFAULT_PLAY_STORAGE_KEY = 'psycho-clax.active-play.v1';

export type LoadPlayResult =
  | { status: 'success'; play: Play }
  | { status: 'missing' }
  | { status: 'error'; message: string };

export type SavePlayResult =
  | { status: 'success' }
  | { status: 'error'; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasSupportedDocumentRoot(value: unknown): value is Play {
  return (
    isRecord(value) &&
    value.schemaVersion === CURRENT_SCHEMA_VERSION &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    Array.isArray(value.players) &&
    Array.isArray(value.steps)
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

  if (!hasSupportedDocumentRoot(parsed)) {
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
