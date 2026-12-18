// src/lib/client-cache.ts
const memoryCache = new Map<string, { value: unknown; expiresAt: number }>();

export const DAILY_DATASET_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
export const FEED_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function getClientCache<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem) {
    if (mem.expiresAt > now) {
      return mem.value as T;
    }
    memoryCache.delete(key);
  }

  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { value: T; expiresAt: number };
    if (parsed.expiresAt > now) {
      memoryCache.set(key, parsed);
      return parsed.value;
    }
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access or JSON parse errors
  }

  return null;
}

export function setClientCache<T>(key: string, value: T, ttlMs: number): void {
  const entry = { value, expiresAt: Date.now() + ttlMs };
  memoryCache.set(key, entry);

  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore quota exceeded or private mode storage restrictions
  }
}
