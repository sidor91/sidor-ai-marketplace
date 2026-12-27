import { type CartItem, subtotalCents } from '../../cart/domain/cart.js';
import { checkGiftMessage } from '../domain/gift-message.js';
import { wrappingFeeCents } from '../domain/wrapping-fee.js';

export interface GiftOptions {
  wrapped: boolean;
  message?: string;
}

export interface GiftTotal {
  subtotalCents: number;
  wrappingFeeCents: number;
  totalCents: number;
}

export function giftTotal(items: CartItem[], options: GiftOptions): GiftTotal {
  checkGiftMessage(options.message);
  const subtotal = subtotalCents(items);
  const units = items.reduce((sum, item) => sum + item.quantity, 0);
  const fee = wrappingFeeCents(units, options.wrapped);
  return { subtotalCents: subtotal, wrappingFeeCents: fee, totalCents: subtotal + fee };
}
