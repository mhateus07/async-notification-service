import { prisma } from '../database/prisma.client';
import { OrderItem } from '../jobs/definitions/order.job';

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'failed';

interface CreateOrderInput {
  id: string;
  customerId: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  jobId: string;
}

export const orderService = {
  async create(input: CreateOrderInput) {
    return prisma.order.create({
      data: {
        id: input.id,
        customerId: input.customerId,
        customerEmail: input.customerEmail,
        items: JSON.stringify(input.items),
        total: input.total,
        jobId: input.jobId,
        status: 'pending',
      },
    });
  },

  async updateStatus(orderId: string, status: OrderStatus, errorMessage?: string) {
    return prisma.order.update({
      where: { id: orderId },
      data: { status, errorMessage: errorMessage ?? null },
    });
  },

  async findAll() {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
    return orders.map((o) => ({ ...o, items: JSON.parse(o.items) as OrderItem[] }));
  },

  async findById(id: string) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return null;
    return { ...order, items: JSON.parse(order.items) as OrderItem[] };
  },
};
