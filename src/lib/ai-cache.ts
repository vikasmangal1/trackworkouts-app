/**
 * Simple in-memory cache for AI responses.
 * Lives for the duration of the Node.js process (dev: until restart, prod: until redeploy).
 */

interface CacheEntry {
  value: string;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

export function getCached(key: string): string | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

export function setCached(key: string, value: string, ttlMs: number): void {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

/** Returns yyyy-MM-dd for use in cache keys */
export function todayCacheKey(): string {
  return new Date().toISOString().slice(0, 10);
}
