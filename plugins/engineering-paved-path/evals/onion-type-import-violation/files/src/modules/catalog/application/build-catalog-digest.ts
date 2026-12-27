import { isListed } from '../domain/product.js';
import type { ProductRow } from '../infrastructure/product-repository.js';
import type { Tokenizer } from '../../../adapters/tokenizer/index.js';

export interface CatalogDigest {
  text: string;
  tokens: number;
  omitted: number;
}

/** Packs the best-selling listed products into a text that fits the token budget. */
export function buildCatalogDigest(
  rows: ProductRow[],
  tokenizer: Tokenizer,
  budget: number,
): CatalogDigest {
  const listed = rows.filter((row) => isListed(row)).sort((a, b) => b.soldLast30Days - a.soldLast30Days);
  const lines: string[] = [];
  let tokens = 0;
  for (const row of listed) {
    const line = `${row.name}: ${(row.priceCents / 100).toFixed(2)}`;
    const cost = tokenizer.count(line);
    if (tokens + cost > budget) break;
    lines.push(line);
    tokens += cost;
  }
  return { text: lines.join('\n'), tokens, omitted: listed.length - lines.length };
}
