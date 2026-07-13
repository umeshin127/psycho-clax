import { UI_TEXT } from '../config/uiText';
import {
  PLAYBOOK_CONTAINER_VERSION,
  type PlaybookDocument,
} from '../domain/playbook';
import { CURRENT_SCHEMA_VERSION, type Play } from '../domain/types';
import { isSupportedPlay } from './playStorage';
import { isSupportedPlaybook } from './playbookStorage';

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

interface SinglePlayExport {
  format: 'psycho-clax-play';
  exportedAt: string;
  play: Play;
}

interface PlaybookExport extends PlaybookDocument {
  format: 'psycho-clax-playbook';
  exportedAt: string;
}

export type ParsedImport =
  | { kind: 'play'; plays: [Play] }
  | { kind: 'playbook'; plays: Play[]; activePlayId: string };

export type ParseImportResult =
  | { ok: true; value: ParsedImport }
  | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function serializePlayExport(play: Play, exportedAt: string): string {
  const payload: SinglePlayExport = { format: 'psycho-clax-play', exportedAt, play };
  return JSON.stringify(payload, null, 2);
}

export function serializePlaybookExport(
  playbook: PlaybookDocument,
  exportedAt: string,
): string {
  const payload: PlaybookExport = {
    ...playbook,
    format: 'psycho-clax-playbook',
    exportedAt,
  };
  return JSON.stringify(payload, null, 2);
}

export function parsePlaybookImport(text: string): ParseImportResult {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    return { ok: false, message: UI_TEXT.transferErrors.tooLarge };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    return { ok: false, message: UI_TEXT.transferErrors.invalidJson };
  }
  if (isSupportedPlay(parsed)) return { ok: true, value: { kind: 'play', plays: [parsed] } };
  if (!isRecord(parsed)) return { ok: false, message: UI_TEXT.transferErrors.invalidDocument };
  if (
    typeof parsed.schemaVersion === 'number' &&
    parsed.schemaVersion !== CURRENT_SCHEMA_VERSION
  ) {
    return { ok: false, message: UI_TEXT.transferErrors.unsupportedVersion };
  }

  if (parsed.format === 'psycho-clax-play') {
    if (isSupportedPlay(parsed.play)) {
      return { ok: true, value: { kind: 'play', plays: [parsed.play] } };
    }
    if (
      isRecord(parsed.play) &&
      typeof parsed.play.schemaVersion === 'number' &&
      parsed.play.schemaVersion !== CURRENT_SCHEMA_VERSION
    ) {
      return { ok: false, message: UI_TEXT.transferErrors.unsupportedVersion };
    }
    return { ok: false, message: UI_TEXT.transferErrors.invalidDocument };
  }

  if (isSupportedPlaybook(parsed)) {
    return {
      ok: true,
      value: {
        kind: 'playbook',
        plays: parsed.plays,
        activePlayId: parsed.activePlayId,
      },
    };
  }
  if (
    (parsed.format === 'psycho-clax-playbook' || 'containerVersion' in parsed) &&
    parsed.containerVersion !== PLAYBOOK_CONTAINER_VERSION
  ) {
    return { ok: false, message: UI_TEXT.transferErrors.unsupportedVersion };
  }
  return { ok: false, message: UI_TEXT.transferErrors.invalidDocument };
}

export function sanitizeFileNameSegment(value: string): string {
  const withoutControlCharacters = Array.from(value.normalize('NFKC'))
    .map((character) => (character.charCodeAt(0) < 32 ? '-' : character))
    .join('');
  const normalized = withoutControlCharacters
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[. -]+|[. -]+$/g, '')
    .slice(0, 60);
  return normalized || 'untitled';
}

export function playJsonFileName(title: string): string {
  return `psycho-clax-play-${sanitizeFileNameSegment(title)}.json`;
}

export function playbookJsonFileName(): string {
  return 'psycho-clax-playbook-backup.json';
}

export function pngFileName(playTitle: string, stepName: string): string {
  return `psycho-clax-${sanitizeFileNameSegment(playTitle)}-${sanitizeFileNameSegment(stepName)}.png`;
}
