import { Job } from 'bullmq';
import { OrderJobData } from '../../jobs/definitions/order.job';
import { simulateRandomFailure } from '../../utils/random-failure';
import { notificationService } from '../../services/notification.service';
import { orderService } from '../../services/order.service';
import { logger } from '../../utils/logger';

export async function processOrderJob(job: Job<OrderJobData>): Promise<void> {
  const { orderId, customerEmail, items, total } = job.data;

  logger.info({
    event: 'JOB_STARTED',
    jobId: job.id,
    orderId,
    attempt: job.attemptsMade + 1,
  });

  await orderService.updateStatus(orderId, 'processing');

  // Simulate potential failure (demonstrates retry mechanism)
  simulateRandomFailure();

  // Send order confirmation notification
  await notificationService.sendOrderConfirmation({ orderId, customerEmail, items, total });

  await orderService.updateStatus(orderId, 'completed');

  logger.info({ event: 'JOB_PROCESSED', jobId: job.id, orderId });
}
