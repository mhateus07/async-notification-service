export const ORDER_QUEUE_NAME = 'orders';
export const ORDER_DLQ_NAME = 'orders-dlq';

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface OrderJobData {
  orderId: string;
  customerId: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  createdAt: string;
}
