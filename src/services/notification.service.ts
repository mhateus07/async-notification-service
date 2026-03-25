import nodemailer from 'nodemailer';
import { env } from '../config/env.config';
import { logger } from '../utils/logger';
import { OrderItem } from '../jobs/definitions/order.job';

interface NotificationPayload {
  orderId: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
}

class NotificationService {
  private transporter: nodemailer.Transporter | null = null;

  private getTransporter(): nodemailer.Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        auth: env.smtp.user
          ? { user: env.smtp.user, pass: env.smtp.pass }
          : undefined,
      });
    }
    return this.transporter;
  }

  async sendOrderConfirmation(payload: NotificationPayload): Promise<void> {
    const { orderId, customerEmail, items, total } = payload;

    const itemsList = items
      .map((i) => `  - ${i.name} (x${i.quantity}) — R$ ${i.price.toFixed(2)}`)
      .join('\n');

    const emailBody = `
Order Confirmation — #${orderId}

Hello! Your order has been received and is being processed.

Items:
${itemsList}

Total: R$ ${total.toFixed(2)}

Thank you for your order!
    `.trim();

    if (env.smtp.host && env.smtp.user) {
      try {
        const info = await this.getTransporter().sendMail({
          from: env.smtp.from,
          to: customerEmail,
          subject: `Order Confirmation #${orderId}`,
          text: emailBody,
        });
        logger.info({ event: 'EMAIL_SENT', orderId, messageId: info.messageId });
      } catch (err) {
        logger.warn({ event: 'EMAIL_FAILED_FALLBACK_TO_LOG', orderId, error: (err as Error).message });
        this.logNotification(orderId, customerEmail, emailBody);
      }
    } else {
      this.logNotification(orderId, customerEmail, emailBody);
    }
  }

  private logNotification(orderId: string, to: string, body: string): void {
    logger.info({
      event: 'NOTIFICATION_LOGGED',
      orderId,
      to,
      message: body,
    });
  }
}

export const notificationService = new NotificationService();
