import IORedis from 'ioredis';
import { env } from '../../config/env';

// BullMQ requires its own connection semantics (no per-command retry cap, ready-check
// off, since it relies on long-lived blocking commands) - sharing the app's cache
// connection (lib/redis.ts) would silently break it. QUEUE_REDIS_URL lets production
// point workers at a dedicated Redis/Redis Cluster instance without any code change;
// it defaults to REDIS_URL so local dev needs nothing extra.
export const queueConnection = new IORedis(env.QUEUE_REDIS_URL ?? env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});
