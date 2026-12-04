/** The TurfTap logo's shapes and colours, shared by the mark, the wordmark and the start-up splash. */

/** The mark is drawn in a 64 by 64 box, shifted so the drawing sits in its middle. */
export const MARK_BOX = 64;
export const MARK_VIEWBOX = `1 -5.5 ${MARK_BOX} ${MARK_BOX}`;

/** The ball's centre and size once it has bounced. */
export const BALL = { x: 50.5, y: 14, r: 8.6 };

/** The bounce the ball follows: dropping, a rounded low point, then rising toward the ball. */
export const BOUNCE = {
  start: { x: 8, y: 23 },
  cornerIn: { x: 20.36, y: 39.23 },
  low: { x: 24, y: 44 },
  cornerOut: { x: 27.97, y: 39.5 },
  end: { x: 40.57, y: 25.24 },
};
const { start, cornerIn, low, cornerOut, end } = BOUNCE;
export const BOUNCE_LINE = `M${start.x} ${start.y}L${cornerIn.x} ${cornerIn.y}Q${low.x} ${low.y} ${cornerOut.x} ${cornerOut.y}L${end.x} ${end.y}`;

/** The trail left along that line, thin where it starts and thicker as the ball speeds off. */
export const TRAIL =
  "M7.2 23.61 18.74 40.4 19.34 41.21 19.82 41.76 20.33 42.26 20.87 42.7 21.4 43.06 21.96 43.37 22.55 43.61 23.17 43.79 23.74 43.89 24.4 43.93 25.05 43.88 25.69 43.76 26.31 43.57 26.97 43.3 27.61 42.95 28.21 42.55 28.85 42.05 29.72 41.24 43.12 27.49A3.4 3.4 0 0 0 38.02 22.99L38.02 22.99 25.87 38.19 25.36 38.73 24.87 39.14 24.42 39.38 24.22 39.44 24.03 39.46 23.84 39.43 23.61 39.36 23.14 39.11 22.62 38.69 22.09 38.16 8.8 22.39A1 1 0 0 0 7.2 23.61Z";

/** "turftap" in Outfit ExtraBold, as shapes, so the screens never load the font. */
export const WORDMARK_SIZE = { top: -7.5, width: 32.2, height: 9.6 };
export const WORDMARK_BOX = `0 ${WORDMARK_SIZE.top} ${WORDMARK_SIZE.width} ${WORDMARK_SIZE.height}`;
export const WORDMARK_TURF =
  "M1.18 0V-6.91H2.92V0ZM0.1 -3.44V-4.89H4V-3.44ZM6.5 0.11Q5.81 0.11 5.28 -0.17Q4.74 -0.44 4.44 -0.93Q4.13 -1.43 4.13 -2.06V-4.89H5.87V-2.06Q5.87 -1.86 5.95 -1.71Q6.03 -1.56 6.17 -1.48Q6.31 -1.4 6.5 -1.4Q6.78 -1.4 6.96 -1.58Q7.13 -1.76 7.13 -2.06V-4.89H8.87V-2.06Q8.87 -1.42 8.57 -0.93Q8.27 -0.44 7.73 -0.17Q7.2 0.11 6.5 0.11ZM9.41 0V-4.89H11.15V0ZM11.15 -2.66 10.37 -3.32Q10.66 -4.15 11.14 -4.57Q11.62 -4.99 12.39 -4.99Q12.74 -4.99 13 -4.9Q13.25 -4.81 13.43 -4.62L12.42 -3.27Q12.34 -3.36 12.2 -3.42Q12.05 -3.47 11.87 -3.47Q11.53 -3.47 11.34 -3.27Q11.15 -3.06 11.15 -2.66ZM14.09 0V-5.2Q14.09 -5.82 14.36 -6.32Q14.63 -6.81 15.14 -7.11Q15.64 -7.41 16.35 -7.41Q16.88 -7.41 17.28 -7.24Q17.68 -7.06 17.97 -6.77L16.88 -5.68Q16.8 -5.77 16.69 -5.82Q16.57 -5.86 16.42 -5.86Q16.15 -5.86 15.99 -5.7Q15.83 -5.54 15.83 -5.27V0ZM13.05 -3.44V-4.89H17.21V-3.44Z";
export const WORDMARK_TAP =
  "M18.05 0V-6.91H19.79V0ZM16.97 -3.44V-4.89H20.87V-3.44ZM23.09 0.1Q22.41 0.1 21.88 -0.23Q21.35 -0.56 21.05 -1.14Q20.75 -1.71 20.75 -2.44Q20.75 -3.18 21.05 -3.76Q21.35 -4.34 21.88 -4.67Q22.41 -4.99 23.09 -4.99Q23.55 -4.99 23.93 -4.83Q24.31 -4.66 24.55 -4.36Q24.8 -4.06 24.85 -3.68V-1.22Q24.8 -0.83 24.55 -0.54Q24.31 -0.24 23.93 -0.07Q23.55 0.1 23.09 0.1ZM23.46 -1.45Q23.89 -1.45 24.16 -1.73Q24.42 -2.01 24.42 -2.45Q24.42 -2.74 24.3 -2.96Q24.18 -3.18 23.96 -3.31Q23.75 -3.44 23.47 -3.44Q23.19 -3.44 22.97 -3.31Q22.76 -3.18 22.63 -2.96Q22.51 -2.73 22.51 -2.45Q22.51 -2.16 22.63 -1.94Q22.75 -1.71 22.97 -1.58Q23.19 -1.45 23.46 -1.45ZM24.35 0V-1.31L24.6 -2.51L24.35 -3.69V-4.89H26.06V0ZM29.64 0.1Q29.17 0.1 28.77 -0.07Q28.37 -0.24 28.11 -0.54Q27.85 -0.83 27.79 -1.22V-3.6Q27.85 -3.99 28.11 -4.3Q28.38 -4.62 28.77 -4.8Q29.17 -4.99 29.64 -4.99Q30.35 -4.99 30.89 -4.67Q31.43 -4.34 31.73 -3.76Q32.04 -3.18 32.04 -2.44Q32.04 -1.71 31.73 -1.14Q31.43 -0.56 30.89 -0.23Q30.35 0.1 29.64 0.1ZM26.73 2.07V-4.89H28.47V-3.66L28.18 -2.48L28.43 -1.29V2.07ZM29.31 -1.45Q29.6 -1.45 29.82 -1.58Q30.04 -1.71 30.16 -1.94Q30.28 -2.16 30.28 -2.45Q30.28 -2.74 30.16 -2.96Q30.04 -3.18 29.82 -3.31Q29.6 -3.44 29.32 -3.44Q29.05 -3.44 28.83 -3.31Q28.61 -3.19 28.49 -2.96Q28.37 -2.74 28.37 -2.45Q28.37 -2.16 28.49 -1.94Q28.61 -1.71 28.82 -1.58Q29.04 -1.45 29.31 -1.45Z";

/** Brand colours: raw values, because the favicon and the splash show before any CSS loads. */
export const BRAND = {
  teal: "#00756c",
  lime: "#c6f23c",
  mint: "#8fe3cf",
  trailTeal: "#19a79d",
} as const;

/** Each look's trail fades between two colours; the ball takes the second word's colour. */
export const BRAND_LOOKS = {
  light: { trailFrom: BRAND.lime, trailTo: BRAND.trailTeal, ball: BRAND.teal },
  dark: { trailFrom: BRAND.mint, trailTo: BRAND.lime, ball: BRAND.lime },
} as const;

export type BrandLook = keyof typeof BRAND_LOOKS;

/** The wordmark's height and its gap from the mark, as parts of the mark's size. */
export const LOCKUP = { wordHeight: 0.72, gap: 0.2 };

/** Where the trail's colour fade starts and ends, in the mark's box. */
export const TRAIL_FADE = { x1: 8, y1: 40, x2: 44, y2: 20 };
