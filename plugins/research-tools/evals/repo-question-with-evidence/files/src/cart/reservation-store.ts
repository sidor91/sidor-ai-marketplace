import type { Reservation } from './reservation.js';

export interface ReservationStore {
  listActive(): Promise<Reservation[]>;
  /** Deletes the reservation and returns its quantity to the product's stock. */
  release(id: string): Promise<void>;
}
