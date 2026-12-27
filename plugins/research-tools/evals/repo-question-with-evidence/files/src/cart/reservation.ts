export interface Reservation {
  id: string;
  productId: string;
  quantity: number;
  reservedAt: Date;
}

/** A reservation expires when its whole time to live has passed. */
export function isExpired(reservation: Reservation, now: Date, ttlMinutes: number): boolean {
  return now.getTime() - reservation.reservedAt.getTime() >= ttlMinutes * 60_000;
}
