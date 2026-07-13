import { beforeEach, describe, expect, it } from 'vitest';
import {
  FIRST_USE_GUIDE_STORAGE_KEY,
  dismissFirstUseGuide,
  shouldShowFirstUseGuide,
} from './userPreferences';

describe('first-use guide preference', () => {
  beforeEach(() => window.localStorage.clear());

  it('shows the guide until the user dismisses it', () => {
    expect(shouldShowFirstUseGuide(window.localStorage)).toBe(true);
    expect(dismissFirstUseGuide(window.localStorage)).toBe(true);
    expect(window.localStorage.getItem(FIRST_USE_GUIDE_STORAGE_KEY)).toBe('dismissed');
    expect(shouldShowFirstUseGuide(window.localStorage)).toBe(false);
  });

  it('fails safely when browser storage is unavailable', () => {
    const blockedStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;

    expect(shouldShowFirstUseGuide(blockedStorage)).toBe(true);
    expect(dismissFirstUseGuide(blockedStorage)).toBe(false);
  });
});
