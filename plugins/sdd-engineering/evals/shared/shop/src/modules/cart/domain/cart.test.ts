import { expect, test } from 'vitest';
import { subtotalCents } from './cart.js';

test('adds price times quantity of every item', () => {
  const items = [
    { sku: 'mug', priceCents: 1250, quantity: 2 },
    { sku: 'pen', priceCents: 199, quantity: 1 },
  ];
  // 2 * 12.50 + 1.99
  expect(subtotalCents(items)).toBe(2699);
});
