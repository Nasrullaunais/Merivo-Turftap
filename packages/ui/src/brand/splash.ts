import {
  BALL,
  BOUNCE,
  BOUNCE_LINE,
  BRAND_LOOKS,
  LOCKUP,
  MARK_VIEWBOX,
  TRAIL,
  TRAIL_FADE,
  WORDMARK_BOX,
  WORDMARK_SIZE,
  WORDMARK_TAP,
  WORDMARK_TURF,
} from "./brandShape";

/* The start-up splash: the logo loops its bounce while the app loads, then glides into the
   page's own logo. It is plain HTML and CSS so it shows before any script runs. */

const SPLASH_ID = "tt-splash";
const LOGO_SIZE = 56;
const SHOW_AFTER_MS = 300;
export const LOOP_MS = 1500;
const KEYFRAME_STEPS = 60;
const BRAND_VIEW_NAME = "tt-brand";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

// One loop, as parts of LOOP_MS: the ball lobs back to the start while the trail wipes away,
// then drops and flies home as the trail draws behind it. It never stops along the way.
const LOB_END = 0.44;
const ERASE_END = 0.38;
const SQUASH_SPAN = 0.07;

const LOB_HEIGHT = 7;
/** The ball's speed leaving the start and reaching home, as a part of its average speed. */
const END_SPEED = 0.7;
const START_SCALE = 0.55;
const SQUASH_WIDEN = 0.3;
const SQUASH_FLATTEN = 0.25;

type Point = { x: number; y: number };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoint = (a: Point, b: Point, t: number) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });
const part = (f: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (f - from) / (to - from)));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The bounce line, carried on to the ball's centre, as points with their distance from the start. */
export function bouncePath() {
  const { start, cornerIn, low, cornerOut, end } = BOUNCE;
  const corner = Array.from({ length: 41 }, (_, i) =>
    mixPoint(mixPoint(cornerIn, low, i / 40), mixPoint(low, cornerOut, i / 40), i / 40),
  );
  const points = [start, ...corner, end, { x: BALL.x, y: BALL.y }];
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(
      distances[i - 1]! +
        Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y),
    );
  }
  const at = (distance: number): Point => {
    const i = Math.max(
      1,
      distances.findIndex((d) => d >= distance),
    );
    return mixPoint(points[i - 1]!, points[i]!, part(distance, distances[i - 1]!, distances[i]!));
  };
  const lowest = distances[1 + 20]!;
  const full = distances.at(-1)!;
  // Split so the ball leaves the low point exactly as fast as it arrived.
  const lowAt = LOB_END + (1 - LOB_END) * (lowest / full);
  return { at, lowest, lowAt, trailEnd: distances[points.length - 2]!, full };
}
type BouncePath = ReturnType<typeof bouncePath>;

/** How far along the bounce line the ball is: speeding up as it drops, slowing as it flies home,
 * but never to a stop, so it carries on into the next lob. */
function travelled(f: number, path: BouncePath) {
  const k = END_SPEED;
  if (f <= path.lowAt) {
    const u = part(f, LOB_END, path.lowAt);
    return path.lowest * (k * u + (1 - k) * u * u);
  }
  const v = part(f, path.lowAt, 1);
  return mix(path.lowest, path.full, (2 - k) * v - (1 - k) * v * v);
}

/** Where the ball is and how it is squashed, `f` of the way through one loop. */
function ballAt(f: number, path: BouncePath) {
  if (f <= LOB_END) {
    // Sideways it turns around at each end; up and down it keeps going, like a tossed ball.
    const t = part(f, 0, LOB_END);
    const y = mix(BALL.y, BOUNCE.start.y, t) - LOB_HEIGHT * 4 * t * (1 - t);
    const s = mix(1, START_SCALE, smooth(t));
    return { x: mix(BALL.x, BOUNCE.start.x, smooth(t)), y, sx: s, sy: s };
  }
  const distance = travelled(f, path);
  const at = path.at(distance);
  const s = mix(START_SCALE, 1, distance / path.full);
  const fromLow = Math.abs(f - path.lowAt) / (SQUASH_SPAN / 2);
  const squash = fromLow < 1 ? (1 + Math.cos(Math.PI * fromLow)) / 2 : 0;
  return { ...at, sx: s * (1 + SQUASH_WIDEN * squash), sy: s * (1 - SQUASH_FLATTEN * squash) };
}

/** How much of the trail shows, as a dash offset on a "1 1" dash: 0 all, -1 none, -2 all again. */
function revealAt(f: number, path: BouncePath) {
  if (f <= LOB_END) return -smooth(part(f, 0, ERASE_END));
  return -1 - Math.min(1, travelled(f, path) / path.trailEnd);
}

function keyframes() {
  const path = bouncePath();
  const round = (n: number) => Number(n.toFixed(3));
  let ball = "";
  let reveal = "";
  for (let i = 0; i <= KEYFRAME_STEPS; i++) {
    const f = i / KEYFRAME_STEPS;
    const at = `${round(f * 100)}%`;
    const b = ballAt(f, path);
    ball += `${at}{transform:translate(${round(b.x - BALL.x)}px,${round(b.y - BALL.y)}px) scale(${round(b.sx)},${round(b.sy)})}`;
    reveal += `${at}{stroke-dashoffset:${round(revealAt(f, path))}}`;
  }
  return `@keyframes tt-splash-ball{${ball}}@keyframes tt-splash-reveal{${reveal}}`;
}

function css() {
  const loop = `${LOOP_MS}ms linear ${SHOW_AFTER_MS}ms infinite`;
  return `#${SPLASH_ID}{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#f7f7f7;color:#181818}
#${SPLASH_ID} .tt-splash-logo{view-transition-name:${BRAND_VIEW_NAME};display:inline-flex;align-items:center;gap:${LOGO_SIZE * LOCKUP.gap}px;animation:tt-splash-in 500ms cubic-bezier(.2,.8,.2,1) ${SHOW_AFTER_MS}ms both}
#${SPLASH_ID} .tt-splash-ball{transform-box:fill-box;transform-origin:center;animation:tt-splash-ball ${loop}}
#${SPLASH_ID} .tt-splash-reveal{stroke-dasharray:1 1;animation:tt-splash-reveal ${loop}}
@keyframes tt-splash-in{from{opacity:0;transform:scale(.94)}}
${keyframes()}
@media ${REDUCED_MOTION}{#${SPLASH_ID} *{animation:none!important}}
html:has(#${SPLASH_ID}) #root *{view-transition-name:none!important}
html:active-view-transition-type(tt-splash)::view-transition-group(${BRAND_VIEW_NAME}){animation-duration:700ms;animation-timing-function:cubic-bezier(.2,.8,.2,1);z-index:1}
html:active-view-transition-type(tt-splash)::view-transition-old(root),html:active-view-transition-type(tt-splash)::view-transition-new(root){animation-duration:450ms}`;
}

function markup(label: string) {
  const look = BRAND_LOOKS.light;
  const wordHeight = LOGO_SIZE * LOCKUP.wordHeight;
  const fade = Object.entries(TRAIL_FADE)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
  return `<div id="${SPLASH_ID}" role="status" aria-label="${label}"><div class="tt-splash-logo" aria-hidden="true">
<svg viewBox="${MARK_VIEWBOX}" width="${LOGO_SIZE}" height="${LOGO_SIZE}">
<linearGradient id="tt-splash-fade" gradientUnits="userSpaceOnUse" ${fade}><stop stop-color="${look.trailFrom}"/><stop offset="1" stop-color="${look.trailTo}"/></linearGradient>
<mask id="tt-splash-mask"><path class="tt-splash-reveal" d="${BOUNCE_LINE}" pathLength="1" fill="none" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></mask>
<path d="${TRAIL}" fill="url(#tt-splash-fade)" mask="url(#tt-splash-mask)"/>
<circle class="tt-splash-ball" cx="${BALL.x}" cy="${BALL.y}" r="${BALL.r}" fill="${look.ball}"/>
</svg>
<svg viewBox="${WORDMARK_BOX}" height="${wordHeight}" width="${(wordHeight * WORDMARK_SIZE.width) / WORDMARK_SIZE.height}"><path d="${WORDMARK_TURF}" fill="currentColor"/><path d="${WORDMARK_TAP}" fill="${look.ball}"/></svg>
</div></div>`;
}

/** A Vite plugin that puts the splash into index.html. */
export function brandSplashPlugin({ label }: { label: string }) {
  return {
    name: "turftap-brand-splash",
    transformIndexHtml: (html: string) =>
      html
        .replace("</head>", `<style>${css()}</style></head>`)
        .replace(/<body>/, `<body>${markup(label)}`),
  };
}

/** Ends the splash once the app's first page is ready underneath it: the logo finishes this
 * bounce, then glides into the page's own logo. Before the splash shows, it just goes. */
export async function dismissBrandSplash(): Promise<void> {
  const splash = document.getElementById(SPLASH_ID);
  const logo = splash?.querySelector<HTMLElement>(".tt-splash-logo");
  if (!splash || !logo) return;
  const shownFor = Number(logo.getAnimations()[0]?.currentTime ?? 0);
  if (shownFor < SHOW_AFTER_MS || window.matchMedia(REDUCED_MOTION).matches) {
    splash.remove();
    return;
  }
  await settle(splash);
  const update = () => splash.remove();
  if (!document.startViewTransition) return update();
  try {
    await document.startViewTransition({ update, types: ["tt-splash"] }).finished;
  } catch {
    if (splash.isConnected) update();
  }
}

/** Waits for the logo to fade all the way in and the ball to land home at the end of this loop. */
async function settle(splash: HTMLElement) {
  const animations = splash.getAnimations({ subtree: true });
  const loops = animations.filter((a) => a.effect?.getComputedTiming().iterations === Infinity);
  const lastLoop = (loops[0]?.effect?.getComputedTiming().currentIteration ?? 0) + 1;
  loops.forEach((a) => a.effect?.updateTiming({ iterations: lastLoop }));
  await Promise.all(animations.map((a) => a.finished.catch(() => undefined)));
}
