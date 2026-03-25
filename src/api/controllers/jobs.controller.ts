import { Request, Response, NextFunction } from 'express';
import { orderQueue } from '../../config/queue.config';

export async function getJobStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const job = await orderQueue.getJob(id);

    if (!job) {
      res.status(404).json({ error: `Job ${id} not found` });
      return;
    }

    const state = await job.getState();

    res.json({
      jobId: job.id,
      state,
      orderId: job.data.orderId,
      attempts: job.attemptsMade,
      maxAttempts: job.opts.attempts,
      failedReason: job.failedReason ?? null,
      processedOn: job.processedOn ?? null,
      finishedOn: job.finishedOn ?? null,
    });
  } catch (err) {
    next(err);
  }
}
