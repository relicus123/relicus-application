/**
 * Upstash Redis REST Client Utility
 * Provides fast (<15ms) key-value caching over Upstash REST API.
 * Free Tier: Supports up to 10,000 requests/day.
 */

const REDIS_URL = process.env.EXPO_PUBLIC_UPSTASH_REDIS_REST_URL || "";
const REDIS_TOKEN = process.env.EXPO_PUBLIC_UPSTASH_REDIS_REST_TOKEN || "";

export const isRedisConfigured = Boolean(REDIS_URL && REDIS_TOKEN);

/**
 * Fetch cached string or JSON object from Upstash Redis
 */
export async function getRedisCache<T>(key: string): Promise<T | null> {
  if (!isRedisConfigured) return null;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200); // 1.2s strict timeout

    const response = await fetch(`${REDIS_URL}/get/${encodeURIComponent(key)}`, {
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) return null;

    const data = await response.json();
    if (!data.result) return null;

    try {
      return JSON.parse(data.result) as T;
    } catch {
      return data.result as unknown as T;
    }
  } catch (error) {
    console.warn(`[Redis Cache Miss/Error] ${key}:`, error);
    return null;
  }
}

/**
 * Set cached value in Upstash Redis with TTL in seconds (default 3600 = 1 hour)
 */
export async function setRedisCache<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<boolean> {
  if (!isRedisConfigured) return false;

  try {
    const stringValue = typeof value === "string" ? value : JSON.stringify(value);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);

    const response = await fetch(`${REDIS_URL}/set/${encodeURIComponent(key)}/${encodeURIComponent(stringValue)}?EX=${ttlSeconds}`, {
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    return response.ok;
  } catch (error) {
    console.warn(`[Redis Set Error] ${key}:`, error);
    return false;
  }
}

/**
 * Delete cached key from Upstash Redis
 */
export async function deleteRedisCache(key: string): Promise<boolean> {
  if (!isRedisConfigured) return false;

  try {
    const response = await fetch(`${REDIS_URL}/del/${encodeURIComponent(key)}`, {
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
      },
    });
    return response.ok;
  } catch {
    return false;
  }
}
