import 'dotenv/config';
import app from './app';
import { env } from './config/env.config';
import { logger } from './utils/logger';

const server = app.listen(env.port, () => {
  logger.info(`[API] Server running on http://localhost:${env.port}`);
  logger.info(`[API] Bull Board at http://localhost:${env.port}/admin/queues`);
});

process.on('SIGTERM', () => {
  logger.info('[API] SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});
