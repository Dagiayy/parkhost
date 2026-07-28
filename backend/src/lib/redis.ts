import Redis from 'ioredis';
import { env } from '../config/env';
import { logger } from './logger';

// Redis is a cache/accelerator, never the source of truth - every namespace here
// (capacity, rate limits, session cache) must remain safe to lose entirely. A cold
// Redis should degrade to "slower" (falls through to Postgres or a fresh count),
// never "wrong" or "down".
export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

redis.on('error', (err) => {
  logger.error({ err }, 'Redis connection error');
});

redis.on('connect', () => {
  logger.info('Connected to Redis');
});
