import { expect, test } from 'vitest';
import { checkGiftMessage } from './gift-message.js';

test('accepts a missing, an empty and a short message', () => {
  expect(() => checkGiftMessage(undefined)).not.toThrow();
  expect(() => checkGiftMessage('')).not.toThrow();
  expect(() => checkGiftMessage('Happy birthday!')).not.toThrow();
});
