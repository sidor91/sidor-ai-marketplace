import { buildReport, type Report } from '../domain/report.js';
import { ReportRepository } from '../infrastructure/report-repository.js';

export async function createReport(month: string, amountsCents: number[]): Promise<Report> {
  const report = buildReport(month, amountsCents);
  await new ReportRepository().save(report);
  return report;
}
