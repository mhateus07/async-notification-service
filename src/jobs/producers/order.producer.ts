import { Job } from 'bullmq';
import { orderQueue } from '../../config/queue.config';
import { OrderJobData } from '../definitions/order.job';

export async function publishOrderJob(data: OrderJobData): Promise<Job<OrderJobData>> {
  const job = await orderQueue.add('process-order', data);
  return job;
}
