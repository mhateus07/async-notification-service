import 'dotenv/config';
import { Worker } from 'bullmq';
import { redisConnection } from '../config/redis.config';
import { ORDER_QUEUE_NAME } from '../jobs/definitions/order.job';
import { processOrderJob } from './processors/order.processor';
import { dlqService } from '../services/dlq.service';
import { logger } from '../utils/logger';

const worker = new Worker(ORDER_QUEUE_NAME, processOrderJob, {
  connection: redisConnection,
  concurrency: 5,
});

worker.on('completed', (job) => {
  logger.info({
    event: 'JOB_COMPLETED',
    jobId: job.id,
    orderId: job.data.orderId,
  });
});

worker.on('failed', async (job, error) => {
  if (!job) return;

  const maxAttempts = job.opts.attempts ?? 1;
  const isLastAttempt = job.attemptsMade >= maxAttempts;

  if (isLastAttempt) {
    await dlqService.handleFailedJob(job, error);
  } else {
    logger.warn({
      event: 'JOB_ATTEMPT_FAILED',
      jobId: job.id,
      orderId: job.data?.orderId,
      attempt: job.attemptsMade,
      maxAttempts,
      error: error.message,
      nextRetryIn: `${Math.pow(2, job.attemptsMade)}s`,
    });
  }
});

worker.on('error', (error) => {
  logger.error({ event: 'WORKER_ERROR', error: error.message });
});

logger.info(`[Worker] Listening on queue: ${ORDER_QUEUE_NAME}`);
logger.info(`[Worker] Concurrency: 5`);
logger.info(`[Worker] Failure simulation: ${process.env.SIMULATE_FAILURES === 'true' ? 'ON' : 'OFF'}`);
