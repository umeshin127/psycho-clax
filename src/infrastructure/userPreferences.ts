export const FIRST_USE_GUIDE_STORAGE_KEY = 'psycho-clax.first-use-guide.v1';

const DISMISSED_VALUE = 'dismissed';

export function shouldShowFirstUseGuide(storage: Storage): boolean {
  try {
    return storage.getItem(FIRST_USE_GUIDE_STORAGE_KEY) !== DISMISSED_VALUE;
  } catch {
    return true;
  }
}

export function dismissFirstUseGuide(storage: Storage): boolean {
  try {
    storage.setItem(FIRST_USE_GUIDE_STORAGE_KEY, DISMISSED_VALUE);
    return true;
  } catch {
    return false;
  }
}
