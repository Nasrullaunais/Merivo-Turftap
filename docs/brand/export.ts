// Rebuilds the logo files in docs/brand/ and the console's tab icon from the logo's shapes.
import { brandSplashPlugin, LOOP_MS } from "../../packages/ui/src/brand/splash";
import {
  BALL,
  BOUNCE_LINE,
  BRAND_LOOKS,
  type BrandLook,
  LOCKUP,
  MARK_BOX,
  MARK_VIEWBOX,
  TRAIL,
  TRAIL_FADE,
  WORDMARK_SIZE,
  WORDMARK_TAP,
  WORDMARK_TURF,
} from "../../packages/ui/src/brand/brandShape";

const HERE = import.meta.dir;
const CONSOLE_PUBLIC = `${HERE}/../../apps/console/public`;
const INK = "#0d2b29";
const TEXT = { light: "#181818", dark: "#ffffff" };
const ICON_MARGIN_SCALE = 0.82;
const PREVIEW_SCALE = 2;

const [boxX, boxY] = MARK_VIEWBOX.split(" ").map(Number) as [number, number];

const loopKeyframes = brandSplashPlugin({ label: "" })
  .transformIndexHtml("<head></head><body>")
  .match(/@keyframes tt-splash-(ball|reveal)\{(?:[^{}]*\{[^}]*\})*\}/g)!
  .join("\n");

const loopStyle = `<style>.ball{transform-box:fill-box;transform-origin:center;animation:tt-splash-ball ${LOOP_MS}ms linear infinite}.reveal{stroke-dasharray:1 1;animation:tt-splash-reveal ${LOOP_MS}ms linear infinite}
${loopKeyframes}
@media (prefers-reduced-motion: reduce){.ball,.reveal{animation:none}}</style>`;

function mark(look: BrandLook, moving: boolean) {
  const c = BRAND_LOOKS[look];
  const fade = Object.entries(TRAIL_FADE)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
  const reveal = moving
    ? `<mask id="m"><path class="reveal" d="${BOUNCE_LINE}" pathLength="1" fill="none" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></mask>`
    : "";
  return `<linearGradient id="f" gradientUnits="userSpaceOnUse" ${fade}><stop stop-color="${c.trailFrom}"/><stop offset="1" stop-color="${c.trailTo}"/></linearGradient>${reveal}
<path d="${TRAIL}" fill="url(#f)"${moving ? ' mask="url(#m)"' : ""}/><circle${moving ? ' class="ball"' : ""} cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}" fill="${c.ball}"/>`;
}

function svg(viewBox: string, body: string) {
  const [, , w, h] = viewBox.split(" ").map(Number) as [number, number, number, number];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w * PREVIEW_SCALE}" height="${h * PREVIEW_SCALE}">${body}</svg>\n`;
}

/** The mark with the wordmark beside it, sized as `BrandLogo` does. */
function withName(look: BrandLook, moving: boolean) {
  const height = MARK_BOX * LOCKUP.wordHeight;
  const scale = height / WORDMARK_SIZE.height;
  const left = boxX + MARK_BOX + MARK_BOX * LOCKUP.gap;
  // Moves the wordmark's middle, not its baseline, onto the mark's middle.
  const top = boxY + MARK_BOX / 2 - (WORDMARK_SIZE.top + WORDMARK_SIZE.height / 2) * scale;
  const word = `<g transform="translate(${left} ${top}) scale(${scale})"><path d="${WORDMARK_TURF}" fill="${TEXT[look]}"/><path d="${WORDMARK_TAP}" fill="${BRAND_LOOKS[look].ball}"/></g>`;
  const width = left - boxX + WORDMARK_SIZE.width * scale;
  return svg(
    `${boxX} ${boxY} ${width} ${MARK_BOX}`,
    (moving ? loopStyle : "") + mark(look, moving) + word,
  );
}

function appIcon() {
  const shift = (1 - ICON_MARGIN_SCALE) * (boxX + MARK_BOX / 2);
  const shiftY = (1 - ICON_MARGIN_SCALE) * (boxY + MARK_BOX / 2);
  return svg(
    MARK_VIEWBOX,
    `<rect x="${boxX}" y="${boxY}" width="${MARK_BOX}" height="${MARK_BOX}" fill="${INK}"/><g transform="translate(${shift} ${shiftY}) scale(${ICON_MARGIN_SCALE})">${mark("dark", false)}</g>`,
  );
}

const files: Record<string, string> = {
  "mark.svg": svg(MARK_VIEWBOX, mark("light", false)),
  "mark-on-dark.svg": svg(MARK_VIEWBOX, mark("dark", false)),
  "logo.svg": withName("light", false),
  "logo-on-dark.svg": withName("dark", false),
  "loader.svg": svg(MARK_VIEWBOX, loopStyle + mark("light", true)),
  "loader-with-name.svg": withName("light", true),
  "app-icon.svg": appIcon(),
};
for (const [name, content] of Object.entries(files)) await Bun.write(`${HERE}/${name}`, content);
await Bun.write(`${CONSOLE_PUBLIC}/favicon.svg`, files["mark.svg"]!);
