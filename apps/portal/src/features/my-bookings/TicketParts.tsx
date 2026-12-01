import slots from "../../i18n/en/slots";

type LeafLook = "solid" | "quiet" | "glass";

/** The day as a calendar leaf in scoreboard letters: weekday, the date big, the month. */
export function Leaf({ date, look = "solid" }: { date: string; look?: LeafLook }) {
  return (
    <div className="tt-mine-leaf" data-look={look}>
      <span className="sr-only">{slots.shortDate(date)}</span>
      <span
        aria-hidden
        className="text-[0.6875rem] font-bold tracking-[0.14em] uppercase opacity-70"
      >
        {slots.weekday(date)}
      </span>
      <span aria-hidden className="tt-display text-[2.6rem] leading-[0.85]">
        {slots.dayOfMonth(date)}
      </span>
      <span
        aria-hidden
        className="text-[0.6875rem] font-extrabold tracking-[0.14em] text-[var(--tt-leaf-month)] uppercase"
      >
        {slots.month(date)}
      </span>
    </div>
  );
}

/** "7:00 PM → 9:00 PM" in scoreboard numerals, the PM small, on the venue's clock. */
export function Times({
  startsAt,
  endsAt,
  timeZone,
  big = false,
}: {
  startsAt: string;
  endsAt: string;
  timeZone: string;
  big?: boolean;
}) {
  return (
    <p
      aria-hidden
      className={`tt-display flex items-baseline gap-2 whitespace-nowrap ${big ? "text-[2.6rem] sm:text-5xl" : "text-[2rem]"}`}
    >
      <Clock instant={startsAt} timeZone={timeZone} />
      <span
        className={`self-center text-[0.5em] font-semibold ${big ? "text-volt" : "text-accent"}`}
      >
        →
      </span>
      <Clock instant={endsAt} timeZone={timeZone} />
    </p>
  );
}

function Clock({ instant, timeZone }: { instant: string; timeZone: string }) {
  const [time, half] = slots.clock(instant, timeZone).split(" ");
  return (
    <span>
      {time}
      <span className="ml-0.5 text-[0.45em] tracking-wide">{half}</span>
    </span>
  );
}
