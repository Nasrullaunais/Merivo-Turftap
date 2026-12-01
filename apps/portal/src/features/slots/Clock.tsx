import m from "../../i18n/en/slots";

type Props = { at: string; timeZone: string; className?: string };

/** A time in scoreboard numerals: "6:30" big, "PM" small beside it. */
export function Clock({ at, timeZone, className = "" }: Props) {
  const { time, period } = m.clockParts(at, timeZone);
  return (
    <time dateTime={at} className={`tt-display whitespace-nowrap ${className}`}>
      {time}
      <span className="inline-block font-sans text-[0.34em] font-bold tracking-wide">
        {" "}
        {period}
      </span>
    </time>
  );
}
