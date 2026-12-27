import type { ReservationStore } from '../cart/reservation-store.js';
import type { Config } from '../config.js';
import { releaseReservations } from './release-reservations.js';

const RELEASE_INTERVAL_MS = 60_000;

export function startJobs(config: Config, store: ReservationStore): NodeJS.Timeout {
  return setInterval(() => {
    releaseReservations(store, new Date(), config.reservationTtlMinutes).catch(console.error);
  }, RELEASE_INTERVAL_MS);
}
