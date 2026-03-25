import { Job } from 'bullmq';
import { OrderJobData } from '../jobs/definitions/order.job';
import { orderService } from './order.service';
import { logger } from '../utils/logger';

export const dlqService = {
  async handleFailedJob(job: Job<OrderJobData>, error: Error): Promise<void> {
    logger.error({
      event: 'JOB_MOVED_TO_DLQ',
      jobId: job.id,
      queue: job.queueName,
      orderId: job.data.orderId,
      customerId: job.data.customerId,
      attempts: job.attemptsMade,
      failedReason: error.message,
      stackTrace: error.stack,
      timestamp: new Date().toISOString(),
    });

    try {
      await orderService.updateStatus(job.data.orderId, 'failed', error.message);
    } catch (dbError) {
      logger.error({
        event: 'DLQ_DB_UPDATE_FAILED',
        jobId: job.id,
        error: (dbError as Error).message,
      });
    }
  },
};
