const BYOK_STORAGE_KEY = 'querylens_byok_key';

export function readByokKey(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(BYOK_STORAGE_KEY);
    return val && val.trim().length >= 10 ? val.trim() : null;
  } catch {
    return null;
  }
}

export function saveByokKey(key: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim();
  if (!trimmed) {
    clearByokKey();
    return;
  }
  window.sessionStorage.setItem(BYOK_STORAGE_KEY, trimmed);
}

export function clearByokKey(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(BYOK_STORAGE_KEY);
}
