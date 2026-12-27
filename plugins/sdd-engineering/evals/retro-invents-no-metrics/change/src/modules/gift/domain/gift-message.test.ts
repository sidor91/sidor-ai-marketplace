import { expect, test } from 'vitest';
import { checkGiftMessage } from './gift-message.js';

test('accepts a missing, an empty and a short message', () => {
  expect(() => checkGiftMessage(undefined)).not.toThrow();
  expect(() => checkGiftMessage('')).not.toThrow();
  expect(() => checkGiftMessage('Happy birthday!')).not.toThrow();
});

test('accepts 200 characters and rejects 201', () => {
  expect(() => checkGiftMessage('a'.repeat(200))).not.toThrow();
  expect(() => checkGiftMessage('a'.repeat(201))).toThrow(new RangeError('gift message is longer than 200 characters'));
});
