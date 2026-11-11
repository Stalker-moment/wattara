// Bounded process cache. Only successful results are retained; concurrent requests share work.
const values = new Map<string, { value: unknown; expires: number }>();
const pending = new Map<string, Promise<unknown>>();
export async function cachedHistory<T>(
  key: string,
  ttlMs: number,
  read: () => Promise<T>,
  refresh = false,
): Promise<T> {
  const hit = values.get(key);
  if (!refresh && hit && hit.expires > Date.now()) return hit.value as T;
  const existing = pending.get(key);
  if (existing) return existing as Promise<T>;
  const work = read().then((value) => {
    if (values.size >= 64) values.delete(values.keys().next().value!);
    values.set(key, { value, expires: Date.now() + ttlMs });
    return value;
  });
  pending.set(key, work);
  try {
    return await work;
  } finally {
    pending.delete(key);
  }
}
