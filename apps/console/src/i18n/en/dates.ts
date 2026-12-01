const onDate = (options: Intl.DateTimeFormatOptions) => (date: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${date}T00:00:00Z`),
  );

const MINUTES_PER_HOUR = 60;
const HALF_HOUR = 30;

export default {
  /** "2026-12-25" as the pieces of a tear-off calendar page: "Fri", "25", "Dec". */
  weekday: onDate({ weekday: "short" }),
  day: onDate({ day: "numeric" }),
  month: onDate({ month: "short" }),
  /** How long something lasts: "45 min", "1 hour", "1½ hours", "2 hours". */
  length: (minutes: number) => {
    if (minutes < MINUTES_PER_HOUR) return `${minutes} min`;
    if (minutes === MINUTES_PER_HOUR) return "1 hour";
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    const rest = minutes % MINUTES_PER_HOUR;
    if (rest === 0) return `${hours} hours`;
    return rest === HALF_HOUR ? `${hours}½ hours` : `${hours} h ${rest} min`;
  },
};
