import { Redis } from "@upstash/redis";

const REDIS_URL = process.env.EXPO_PUBLIC_UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const REDIS_TOKEN = process.env.EXPO_PUBLIC_UPSTASH_REDIS_REST_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

export const isRedisConfigured = Boolean(REDIS_URL && REDIS_TOKEN);

export const redis = isRedisConfigured
  ? new Redis({
      url: REDIS_URL,
      token: REDIS_TOKEN,
    })
  : null;

/**
 * Fetch cached string or JSON object from Upstash Redis
 */
export async function getRedisCache<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    const data = await redis.get<T>(key);
    return data;
  } catch (error) {
    console.warn(`[Redis Cache Miss/Error] ${key}:`, error);
    return null;
  }
}

/**
 * Set cached value in Upstash Redis with TTL in seconds (default 3600 = 1 hour)
 */
export async function setRedisCache<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<boolean> {
  if (!redis) return false;
  try {
    await redis.set(key, value, { ex: ttlSeconds });
    return true;
  } catch (error) {
    console.warn(`[Redis Set Error] ${key}:`, error);
    return false;
  }
}

/**
 * Delete cached key from Upstash Redis
 */
export async function deleteRedisCache(key: string): Promise<boolean> {
  if (!redis) return false;
  try {
    await redis.del(key);
    return true;
  } catch {
    return false;
  }
}
