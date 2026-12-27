export interface Report {
  month: string;
  totalCents: number;
}

export function buildReport(month: string, amountsCents: number[]): Report {
  return { month, totalCents: amountsCents.reduce((sum, amount) => sum + amount, 0) };
}
