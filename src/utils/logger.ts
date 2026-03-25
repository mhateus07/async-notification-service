import winston from 'winston';

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const isObjectMessage = typeof message === 'object';
          const allMeta = isObjectMessage ? { ...message as object, ...meta } : meta;
          const metaStr = Object.keys(allMeta).length ? ` ${JSON.stringify(allMeta)}` : '';
          const msg = isObjectMessage ? (allMeta as Record<string, unknown>)['event'] ?? 'LOG' : message;
          return `${timestamp} [${level}]: ${msg}${metaStr}`;
        })
      ),
    }),
    new winston.transports.File({
      filename: 'logs/errors.log',
      level: 'error',
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
    }),
  ],
});
