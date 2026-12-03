const MAX_ENTRIES = 10_000;

/** A `ttlSeconds` of 0 turns the cache off. */
export function ttlCache<T>(ttlSeconds: number) {
  const entries = new Map<string, { value: T; expiresAt: number }>();
  return {
    /** `fresh` loads again even before the entry expires, and a failed load forgets the old value. */
    async get(key: string, load: () => Promise<T>, options: { fresh?: boolean } = {}): Promise<T> {
      const hit = entries.get(key);
      if (!options.fresh && hit && hit.expiresAt > Date.now()) return hit.value;
      entries.delete(key);
      const value = await load();
      if (ttlSeconds > 0) {
        if (entries.size >= MAX_ENTRIES) entries.delete(entries.keys().next().value as string);
        entries.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
      }
      return value;
    },
  };
}
