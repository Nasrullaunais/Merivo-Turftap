/** A price in scoreboard numerals, volt on cobalt: "From LKR 3,500 / hour". */
export function ScorePrice({
  lead,
  amount,
  per,
  big,
}: {
  lead?: string;
  amount: string;
  per?: string;
  /** On a band, beside the page's title. */
  big?: boolean;
}) {
  return (
    <p className="flex animate-tt-fade flex-wrap items-baseline gap-x-1.5 text-sm text-white/75">
      {lead && <span>{lead}</span>}{" "}
      <span className={`tt-display text-volt ${big ? "text-[2.25rem] sm:text-5xl" : "text-3xl"}`}>
        {amount}
      </span>{" "}
      {per && <span>{per}</span>}
    </p>
  );
}
