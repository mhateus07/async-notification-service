import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { publishOrderJob } from '../../jobs/producers/order.producer';
import { orderService } from '../../services/order.service';
import { logger } from '../../utils/logger';

const OrderItemSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(1),
  quantity: z.number().int().positive(),
  price: z.number().positive(),
});

const CreateOrderSchema = z.object({
  customerId: z.string().min(1),
  customerEmail: z.string().email(),
  items: z.array(OrderItemSchema).min(1),
  total: z.number().positive(),
});

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = CreateOrderSchema.parse(req.body);

    const orderId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const job = await publishOrderJob({
      orderId,
      customerId: body.customerId,
      customerEmail: body.customerEmail,
      items: body.items,
      total: body.total,
      createdAt,
    });

    await orderService.create({
      id: orderId,
      customerId: body.customerId,
      customerEmail: body.customerEmail,
      items: body.items,
      total: body.total,
      jobId: String(job.id),
    });

    logger.info({ event: 'ORDER_CREATED', orderId, jobId: job.id });

    res.status(202).json({
      orderId,
      jobId: job.id,
      status: 'pending',
      message: 'Order received and queued for processing',
    });
  } catch (err) {
    next(err);
  }
}

export async function listOrders(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orders = await orderService.findAll();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

export async function getOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await orderService.findById(req.params.id);
    if (!order) {
      res.status(404).json({ error: `Order ${req.params.id} not found` });
      return;
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
}
