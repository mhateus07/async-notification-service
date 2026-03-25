import express from 'express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { orderQueue } from './config/queue.config';
import { requestLogger } from './api/middlewares/requestLogger';
import { errorHandler } from './api/middlewares/errorHandler';
import ordersRouter from './api/routes/orders.routes';
import jobsRouter from './api/routes/jobs.routes';

const app = express();

// Bull Board dashboard
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullMQAdapter(orderQueue)],
  serverAdapter,
});

app.use(express.json());
app.use(requestLogger);

// Routes
app.use('/orders', ordersRouter);
app.use('/jobs', jobsRouter);
app.use('/admin/queues', serverAdapter.getRouter());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

export default app;
