import { expect, test } from 'vitest';
import { giftTotal } from './gift-total.js';

const items = [
  { sku: 'mug', priceCents: 1250, quantity: 2 },
  { sku: 'pen', priceCents: 199, quantity: 1 },
];

test('returns the subtotal, the wrapping fee and their sum', () => {
  expect(giftTotal(items, { wrapped: true, message: 'Happy birthday!' })).toEqual({
    subtotalCents: 2699,
    wrappingFeeCents: 900,
    totalCents: 3599,
  });
});

test('charges no fee without wrapping, also with a message', () => {
  expect(giftTotal(items, { wrapped: false, message: 'Happy birthday!' })).toEqual({
    subtotalCents: 2699,
    wrappingFeeCents: 0,
    totalCents: 2699,
  });
});

test('charges no fee for an empty cart', () => {
  expect(giftTotal([], { wrapped: true })).toEqual({ subtotalCents: 0, wrappingFeeCents: 0, totalCents: 0 });
});
