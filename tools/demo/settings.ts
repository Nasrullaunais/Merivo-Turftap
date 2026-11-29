// The demo runs on the usual dev ports: n8n reaches the API on 3000 (compose.yaml).
export const API_PORT = 3000;
export const PORTAL_PORT = 5173;
export const CONSOLE_PORT = 5174;
export const EMULATOR_PORT = 5175;

export const API_URL = `http://localhost:${API_PORT}`;

export const TENANT_SLUG = "riders";
export const BUSINESS_NAME = "Riders";
export const OWNER_PHONE = "+94770000001";
export const FRONT_DESK_PHONE = "+94770000003";
/** The business number linked in apps/api/scripts/demo-seed.ts. */
export const WHATSAPP_PHONE_NUMBER_ID = "100000000000001";
/** A new customer, so the Assistant asks their name. */
export const CUSTOMER_PHONE = "+94771234567";

export const RECEIPTS_DIR = `${import.meta.dir}/receipts`;
export const LOGS_DIR = `${import.meta.dir}/logs`;

const VENUE_TIME_ZONE = "Asia/Colombo";
const COLOMBO_UTC_OFFSET = "+05:30";

/** A time on the venues' clock, some days from today: `venueTime(1, "18:00")` is tomorrow at 6 pm. */
export function venueTime(daysFromToday: number, time: string): Date {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: VENUE_TIME_ZONE });
  const day = new Date(`${today}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + daysFromToday);
  return new Date(`${day.toISOString().slice(0, 10)}T${time}:00${COLOMBO_UTC_OFFSET}`);
}
