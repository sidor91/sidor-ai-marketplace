import { expect, test } from 'vitest';
import { wrappingFeeCents } from './wrapping-fee.js';

test('charges 300 cents for each unit', () => {
  expect(wrappingFeeCents(2, true)).toBe(600);
});

test('charges at most 1500 cents', () => {
  expect(wrappingFeeCents(5, true)).toBe(1500);
  expect(wrappingFeeCents(6, true)).toBe(1500);
});

test('charges nothing without wrapping', () => {
  expect(wrappingFeeCents(3, false)).toBe(0);
});
