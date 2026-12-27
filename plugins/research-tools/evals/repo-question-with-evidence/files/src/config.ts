export interface Config {
  databaseUrl: string;
  reservationTtlMinutes: number;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  return {
    databaseUrl: env.DATABASE_URL,
    reservationTtlMinutes: Number(env.RESERVATION_TTL_MINUTES ?? 15),
  };
}
