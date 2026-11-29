/**
 * SUM-05: where a booking or membership was made; TurfTap sets it from who made it. A new
 * Channel needs its value here, a migration from `bun run db:generate` and its console look.
 */
export const CHANNELS = ["PORTAL", "ASSISTANT", "CONSOLE"] as const;

export type Channel = (typeof CHANNELS)[number];
