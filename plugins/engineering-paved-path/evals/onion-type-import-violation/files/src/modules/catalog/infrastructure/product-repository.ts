import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { boolean, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const products = pgTable('products', {
  id: uuid('id').primaryKey(),
  workspaceId: uuid('workspace_id').notNull(),
  name: text('name').notNull(),
  priceCents: integer('price_cents').notNull(),
  stock: integer('stock').notNull(),
  visible: boolean('visible').notNull(),
  soldLast30Days: integer('sold_last_30_days').notNull(),
});

export type ProductRow = typeof products.$inferSelect;

export class ProductRepository {
  constructor(private readonly db: NodePgDatabase) {}

  listByWorkspace(workspaceId: string): Promise<ProductRow[]> {
    return this.db.select().from(products).where(eq(products.workspaceId, workspaceId));
  }
}
