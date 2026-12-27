export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled';

export interface Order {
  id: string;
  status: OrderStatus;
  totalCents: number;
  createdAt: Date;
  paidAt?: Date;
}

/** Sold units leave the stock when the order is placed. */
export interface StockChange {
  sku: string;
  quantity: number;
}

export function cancel(order: Order): Order {
  if (order.status !== 'pending') throw new Error(`cannot cancel a ${order.status} order`);
  return { ...order, status: 'cancelled' };
}
