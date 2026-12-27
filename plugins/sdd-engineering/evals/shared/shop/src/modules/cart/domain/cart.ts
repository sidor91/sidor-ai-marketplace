export interface CartItem {
  sku: string;
  priceCents: number;
  quantity: number;
}

export function subtotalCents(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
}
