import { describe, expect, it } from 'vitest';
import { PNG_EXPORT_CONFIG } from './pngExport';

describe('PNG export configuration', () => {
  it('uses a high-resolution PNG and excludes temporary editing UI', () => {
    expect(PNG_EXPORT_CONFIG).toEqual({
      mimeType: 'image/png',
      pixelRatio: 2,
      temporaryNodeSelector: '.temporary-ui',
    });
  });
});
