import { describe, expect, it } from 'vitest';
import { UI_TEXT } from '../config/uiText';
import { createDefaultPlay } from '../domain/createPlay';
import { createPlaybookDocument } from '../domain/playbook';
import {
  MAX_IMPORT_BYTES,
  parsePlaybookImport,
  playJsonFileName,
  playbookJsonFileName,
  pngFileName,
  sanitizeFileNameSegment,
  serializePlayExport,
  serializePlaybookExport,
} from './playbookTransfer';

const EXPORTED_AT = '2026-07-13T00:00:00.000Z';

describe('playbook JSON transfer', () => {
  it('round-trips a single play export', () => {
    const play = createDefaultPlay();
    const parsed = parsePlaybookImport(serializePlayExport(play, EXPORTED_AT));

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.kind).toBe('play');
      expect(parsed.value.plays).toEqual([play]);
    }
  });

  it('round-trips a playbook backup', () => {
    const playbook = createPlaybookDocument();
    const parsed = parsePlaybookImport(serializePlaybookExport(playbook, EXPORTED_AT));

    expect(parsed.ok).toBe(true);
    if (parsed.ok && parsed.value.kind === 'playbook') {
      expect(parsed.value.plays).toEqual(playbook.plays);
      expect(parsed.value.activePlayId).toBe(playbook.activePlayId);
    }
  });

  it('also accepts a raw schema version 1 play document', () => {
    const play = createDefaultPlay();

    expect(parsePlaybookImport(JSON.stringify(play))).toMatchObject({
      ok: true,
      value: { kind: 'play' },
    });
  });

  it('rejects malformed JSON', () => {
    expect(parsePlaybookImport('{broken')).toEqual({
      ok: false,
      message: UI_TEXT.transferErrors.invalidJson,
    });
  });

  it('reports unsupported play and container versions', () => {
    const play = createDefaultPlay();
    expect(parsePlaybookImport(JSON.stringify({ ...play, schemaVersion: 99 }))).toEqual({
      ok: false,
      message: UI_TEXT.transferErrors.unsupportedVersion,
    });
    expect(
      parsePlaybookImport(
        JSON.stringify({ ...createPlaybookDocument(play), containerVersion: 99 }),
      ),
    ).toEqual({
      ok: false,
      message: UI_TEXT.transferErrors.unsupportedVersion,
    });
  });

  it('rejects an oversized input before JSON parsing', () => {
    const oversized = 'x'.repeat(MAX_IMPORT_BYTES + 1);

    expect(parsePlaybookImport(oversized)).toEqual({
      ok: false,
      message: UI_TEXT.transferErrors.tooLarge,
    });
  });

  it('creates safe filenames for JSON and PNG output', () => {
    expect(sanitizeFileNameSegment('  A/B: C?  ')).toBe('A-B-C');
    expect(playJsonFileName('セット / 1')).toBe('psycho-clax-play-セット-1.json');
    expect(playbookJsonFileName()).toBe('psycho-clax-playbook-backup.json');
    expect(pngFileName('セット / 1', '初期:配置')).toBe(
      'psycho-clax-セット-1-初期-配置.png',
    );
  });
});
