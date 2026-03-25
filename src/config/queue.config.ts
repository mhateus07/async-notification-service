import { Queue, QueueEvents } from 'bullmq';
import { redisConnection } from './redis.config';
import { ORDER_QUEUE_NAME } from '../jobs/definitions/order.job';

export const orderQueue = new Queue(ORDER_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: {
      age: 3600,
      count: 100,
    },
    removeOnFail: false,
  },
});

export const orderQueueEvents = new QueueEvents(ORDER_QUEUE_NAME, {
  connection: redisConnection,
});
