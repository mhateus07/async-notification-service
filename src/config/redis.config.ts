import IORedis from 'ioredis';
import { env } from './env.config';

// Connection options for BullMQ (uses its own bundled ioredis internally)
// maxRetriesPerRequest must be null — BullMQ uses blocking Redis commands (BLPOP)
export const redisConnection = {
  host: env.redis.host,
  port: env.redis.port,
  maxRetriesPerRequest: null as null,
};

// Separate IORedis instance for health/event logging only
const redisClient = new IORedis({ host: env.redis.host, port: env.redis.port });

redisClient.on('connect', () => {
  console.log(`[Redis] Connected to ${env.redis.host}:${env.redis.port}`);
});

redisClient.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});
