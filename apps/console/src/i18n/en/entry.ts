import { partOfDay } from "./today";

const MINUTES_PER_HOUR = 60;

/** The pages outside the shell: sign in, choose a tenant, no access. */
export default {
  staffConsole: "Staff Console",
  /** "Good morning" or "Good evening, Saman", on this device's clock: no venue is known yet. */
  greeting: (now: Date, name?: string | null) => {
    const part = partOfDay(now.getHours() * MINUTES_PER_HOUR + now.getMinutes());
    const first = name?.trim().split(/\s+/)[0];
    return first ? `Good ${part}, ${first}` : `Good ${part}`;
  },
  date: (now: Date) =>
    new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(
      now,
    ),
};
