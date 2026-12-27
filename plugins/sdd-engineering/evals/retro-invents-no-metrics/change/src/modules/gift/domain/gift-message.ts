const MAX_LENGTH = 200;

/** Checks the message that the customer adds to a gift. */
export function checkGiftMessage(message: string | undefined): void {
  if (message === undefined || message === '') return;
  if (message.length > MAX_LENGTH) throw new RangeError('gift message is longer than 200 characters');
}
