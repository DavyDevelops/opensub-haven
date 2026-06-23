import { Redis } from "ioredis";

let redis: Redis | null = null;

export interface RedisConnectionOptions {
  host: string;
  port: number;
  password?: string;
  maxRetriesPerRequest: null;
}

export function getRedisConnection(): RedisConnectionOptions {
  const url = new URL(process.env.REDIS_URL ?? "redis://localhost:6379");
  return {
    host: url.hostname,
    port: Number(url.port) || 6379,
    password: url.password || undefined,
    maxRetriesPerRequest: null,
  };
}

export function getRedis(): Redis {
  if (!redis) {
    const conn = getRedisConnection();
    redis = new Redis({
      host: conn.host,
      port: conn.port,
      password: conn.password,
      maxRetriesPerRequest: null,
    });
  }
  return redis;
}

export async function disconnectRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}
