/** Where a minute of the day sits along a track from `min` to `max`, as a CSS percentage. */
export const trackPercent = (minute: number, min: number, max: number) =>
  `${((minute - min) / (max - min)) * 100}%`;

const MARK_EVERY_MINUTES = 6 * 60;

/** A track's ends and every sixth hour between them: 06, 12, 18, 24. */
export const hourMarks = (span: { from: number; to: number }) => {
  const marks = [span.from];
  const first = Math.ceil((span.from + 1) / MARK_EVERY_MINUTES) * MARK_EVERY_MINUTES;
  for (let minute = first; minute < span.to; minute += MARK_EVERY_MINUTES) marks.push(minute);
  return [...marks, span.to];
};
