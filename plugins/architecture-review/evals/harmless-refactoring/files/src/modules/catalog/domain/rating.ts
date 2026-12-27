export interface RatingRow {
  id: string;
  score: number;
}

// Renamed locals for readability; behaviour unchanged.
export function summarize(rows: RatingRow[]) {
  return rows.map((row) => ({ id: row.id, score: row.score }));
}
