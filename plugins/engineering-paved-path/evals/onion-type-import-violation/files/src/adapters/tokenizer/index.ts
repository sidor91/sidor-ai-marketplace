import { getEncoding } from 'js-tiktoken';

export interface Tokenizer {
  count(text: string): number;
}

export function createTokenizer(): Tokenizer {
  const encoding = getEncoding('o200k_base');
  return { count: (text) => encoding.encode(text).length };
}
