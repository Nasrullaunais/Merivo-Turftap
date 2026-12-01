/** Where a minute of the day sits along a track from `min` to `max`, as a CSS percentage. */
export const trackPercent = (minute: number, min: number, max: number) =>
  `${((minute - min) / (max - min)) * 100}%`;
