import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export class PgCheckoutRepository {
  async save(orderId: string, price: number): Promise<void> {
    await pool.query('insert into checkouts (order_id, price) values ($1, $2)', [orderId, price]);
  }
}
