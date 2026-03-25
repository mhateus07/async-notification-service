import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 3000,
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT) || 6379,
  },
  database: {
    url: process.env.DATABASE_URL || 'file:./dev.db',
  },
  simulation: {
    enabled: process.env.SIMULATE_FAILURES === 'true',
    failureRate: Number(process.env.FAILURE_RATE) || 0.4,
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Async Notifications <no-reply@example.com>',
  },
};
