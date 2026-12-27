import { isExpired } from '../cart/reservation.js';
import type { ReservationStore } from '../cart/reservation-store.js';

export async function releaseReservations(
  store: ReservationStore,
  now: Date,
  ttlMinutes: number,
): Promise<number> {
  const expired = (await store.listActive()).filter((item) => isExpired(item, now, ttlMinutes));
  for (const reservation of expired) await store.release(reservation.id);
  return expired.length;
}
