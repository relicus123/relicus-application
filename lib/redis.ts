// Server-only Upstash Redis configuration (never read EXPO_PUBLIC_* so tokens are never embedded in client bundles)
const REDIS_URL = typeof process !== "undefined" ? (process.env.UPSTASH_REDIS_REST_URL || "") : "";
const REDIS_TOKEN = typeof process !== "undefined" ? (process.env.UPSTASH_REDIS_REST_TOKEN || "") : "";

export const isRedisConfigured = Boolean(REDIS_URL && REDIS_TOKEN);

async function execRedisCommand(command: any[]): Promise<any> {
  if (!isRedisConfigured) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(REDIS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      signal: controller.signal,
    });
    const json = await res.json();
    return json?.result ?? null;
  } catch (err) {
    console.warn("[Redis REST Error]:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch cached string or JSON object from Upstash Redis
 */
export async function getRedisCache<T>(key: string): Promise<T | null> {
  const result = await execRedisCommand(["GET", key]);
  if (!result) return null;
  try {
    return typeof result === "string" ? JSON.parse(result) : result;
  } catch {
    return result as T;
  }
}

/**
 * Set cached value in Upstash Redis with TTL in seconds (default 3600 = 1 hour)
 */
export async function setRedisCache<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<boolean> {
  const payload = typeof value === "string" ? value : JSON.stringify(value);
  const result = await execRedisCommand(["SET", key, payload, "EX", ttlSeconds]);
  return result === "OK";
}

/**
 * Delete cached key from Upstash Redis
 */
export async function deleteRedisCache(key: string): Promise<boolean> {
  const result = await execRedisCommand(["DEL", key]);
  return result > 0;
}

