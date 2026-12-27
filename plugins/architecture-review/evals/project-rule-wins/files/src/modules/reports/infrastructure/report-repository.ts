import { Pool } from 'pg';
import type { Report } from '../domain/report.js';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export class ReportRepository {
  async save(report: Report): Promise<void> {
    await pool.query('insert into reports (month, total_cents) values ($1, $2)', [report.month, report.totalCents]);
  }
}
