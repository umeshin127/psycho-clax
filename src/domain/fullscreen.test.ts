import { describe, expect, it } from 'vitest';
import { isFullscreenActive } from './fullscreen';

describe('fullscreen state', () => {
  it('tracks whether the browser exposes a fullscreen element', () => {
    expect(isFullscreenActive(null)).toBe(false);
    expect(isFullscreenActive(undefined)).toBe(false);
    expect(isFullscreenActive(document.documentElement)).toBe(true);
  });
});
