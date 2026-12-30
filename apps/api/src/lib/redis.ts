import { Redis } from 'ioredis';
import { env } from '../config/env.js';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

/**
 * Distributed cache & rate-limit store backed by Redis (Upstash / Docker Redis)
 * with an automatic in-memory fallback when Redis is unavailable or omitted in local dev.
 */
class CacheStore {
  private client: Redis | null = null;
  private isRedisReady = false;
  private memory = new Map<string, MemoryEntry>();

  constructor() {
    if (env.REDIS_URL && env.NODE_ENV !== 'test') {
      try {
        this.client = new Redis(env.REDIS_URL, {
          maxRetriesPerRequest: 2,
          connectTimeout: 3000,
          lazyConnect: true,
          retryStrategy: (times) => (times > 3 ? null : Math.min(times * 250, 1500)),
        });
        this.client.on('ready', () => {
          this.isRedisReady = true;
        });
        this.client.on('error', () => {
          this.isRedisReady = false;
        });
        this.client.connect().catch(() => {
          this.isRedisReady = false;
        });
      } catch {
        this.client = null;
        this.isRedisReady = false;
      }
    }
  }

  private pruneMemory(key: string) {
    const entry = this.memory.get(key);
    if (entry && entry.expiresAt <= Date.now()) {
      this.memory.delete(key);
      return null;
    }
    return entry ?? null;
  }

  async get(key: string): Promise<string | null> {
    if (this.client && this.isRedisReady) {
      try {
        return await this.client.get(key);
      } catch {
        this.isRedisReady = false;
      }
    }
    return this.pruneMemory(key)?.value ?? null;
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (this.client && this.isRedisReady) {
      try {
        await this.client.set(key, value, 'EX', ttlSeconds);
        return;
      } catch {
        this.isRedisReady = false;
      }
    }
    this.memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<{ count: number; ttl: number }> {
    if (this.client && this.isRedisReady) {
      try {
        const count = await this.client.incr(key);
        if (count === 1) {
          await this.client.expire(key, ttlSeconds);
        }
        const ttl = await this.client.ttl(key);
        return { count, ttl: ttl > 0 ? ttl : ttlSeconds };
      } catch {
        this.isRedisReady = false;
      }
    }

    const existing = this.pruneMemory(key);
    const now = Date.now();
    if (!existing) {
      this.memory.set(key, { value: '1', expiresAt: now + ttlSeconds * 1000 });
      return { count: 1, ttl: ttlSeconds };
    }
    const next = Number.parseInt(existing.value, 10) + 1;
    existing.value = String(next);
    this.memory.set(key, existing);
    return { count: next, ttl: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)) };
  }

  async del(key: string): Promise<void> {
    if (this.client && this.isRedisReady) {
      try {
        await this.client.del(key);
      } catch {
        this.isRedisReady = false;
      }
    }
    this.memory.delete(key);
  }

  get mode(): 'redis' | 'memory-fallback' {
    return this.isRedisReady ? 'redis' : 'memory-fallback';
  }
}

export const cache = new CacheStore();
