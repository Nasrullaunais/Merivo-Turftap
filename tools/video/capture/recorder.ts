// Records a phone-sized browser as sharp video, plus a log of every tap, typed text and wait,
// so the video can draw a finger, zoom in, and cut out waiting later.
import { mkdirSync, rmSync } from "node:fs";

import { $ } from "bun";
import { chromium, type Browser, type CDPSession, type Locator, type Page } from "playwright";

export const PHONE = { width: 390, height: 844, scale: 3 };
export const OUT_DIR = `${import.meta.dir}/../out`;

const VIDEO_FPS = 60;
const JPEG_QUALITY = 92;
const FINGER_APPROACH_MS = 380;
const TAP_SETTLE_MS = 450;
const SCROLL_SETTLE_MS = 1_100;

export type Action =
  | { kind: "tap"; at: number; x: number; y: number }
  | { kind: "type"; at: number; until: number; text: string }
  | { kind: "wait"; at: number; until: number }
  | { kind: "mark"; at: number; label: string }
  /** A part of the screen worth reading, in screen points from the top. */
  | { kind: "show"; at: number; top: number; bottom: number };

/** Same seed, same "human" timing, so a re-take types at the same pace. */
function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nowSeconds = () => Date.now() / 1000;

export class Take {
  readonly actions: Action[] = [];
  private frames: { file: string; at: number }[] = [];
  private writes: Promise<unknown>[] = [];
  private random = seededRandom(7);
  private clockShiftS = 0;

  readonly page: Page;
  private browser: Browser;
  private cdp: CDPSession;
  private dir: string;

  private constructor(page: Page, browser: Browser, cdp: CDPSession, dir: string) {
    this.page = page;
    this.browser = browser;
    this.cdp = cdp;
    this.dir = dir;
  }

  static async open(name: string): Promise<Take> {
    const dir = `${OUT_DIR}/${name}`;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(`${dir}/frames`, { recursive: true });
    // Without the scale flag frames arrive at 1x; without the GPU they arrive at ~20 a second.
    const browser = await chromium.launch({
      args: [
        `--force-device-scale-factor=${PHONE.scale}`,
        "--enable-gpu",
        "--ignore-gpu-blocklist",
        "--use-angle=vulkan",
        "--enable-features=Vulkan",
      ],
    });
    const context = await browser.newContext({
      viewport: { width: PHONE.width, height: PHONE.height },
      deviceScaleFactor: PHONE.scale,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    return new Take(page, browser, cdp, dir);
  }

  async start() {
    this.cdp.on("Page.screencastFrame", (frame) => {
      const file = `frames/${String(this.frames.length).padStart(6, "0")}.jpg`;
      this.frames.push({ file, at: frame.metadata.timestamp ?? nowSeconds() });
      this.writes.push(Bun.write(`${this.dir}/${file}`, Buffer.from(frame.data, "base64")));
      void this.cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId });
    });
    await this.cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: JPEG_QUALITY,
      maxWidth: PHONE.width * PHONE.scale,
      maxHeight: PHONE.height * PHONE.scale,
      everyNthFrame: 1,
    });
  }

  /** Sets the page's clock to `time` before it loads, for scenes that must happen at a set hour. */
  async setClock(time: Date) {
    await this.page.clock.install({ time });
    this.clockShiftS = time.getTime() / 1000 - nowSeconds();
  }

  pause(ms: number) {
    return this.page.waitForTimeout(ms);
  }

  mark(label: string) {
    this.actions.push({ kind: "mark", at: nowSeconds(), label });
  }

  /** Notes where the elements from `from` onward are on screen now, so the camera can show them. */
  async show(elements: Locator, from = 0) {
    const boxes = await elements.evaluateAll(
      (all, start) => all.slice(start).map((e) => e.getBoundingClientRect().toJSON() as DOMRect),
      from,
    );
    if (boxes.length === 0) return;
    const top = Math.min(...boxes.map((b) => b.top));
    const bottom = Math.max(...boxes.map((b) => b.bottom));
    this.actions.push({ kind: "show", at: nowSeconds(), top, bottom });
  }

  /** Glides the page until `target` is in the middle of the screen, as a thumb swipe would. */
  async scrollTo(target: Locator) {
    const at = nowSeconds();
    await target.evaluate((e) => e.scrollIntoView({ behavior: "smooth", block: "center" }));
    await this.pause(SCROLL_SETTLE_MS);
    this.actions.push({ kind: "wait", at, until: nowSeconds() });
  }

  async tap(target: Locator) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    if (!box) throw new Error(`Nothing to tap: ${target}`);
    const jitter = (size: number) => (this.random() - 0.5) * Math.min(size * 0.2, 8);
    const x = box.x + box.width / 2 + jitter(box.width);
    const y = box.y + box.height / 2 + jitter(box.height);
    await this.pause(FINGER_APPROACH_MS);
    this.actions.push({ kind: "tap", at: nowSeconds(), x, y });
    await this.page.touchscreen.tap(x, y);
    await this.pause(TAP_SETTLE_MS);
  }

  /** Types one character at a time, slower after spaces and punctuation, like a thumb would. */
  async type(field: Locator, text: string) {
    await this.tap(field);
    const at = nowSeconds();
    for (const char of text) {
      await this.page.keyboard.type(char);
      let delay = 45 + this.random() * 85;
      if (char === " ") delay += this.random() * 90;
      if (/[,.!?]/.test(char)) delay += 180;
      await this.pause(delay);
    }
    this.actions.push({ kind: "type", at, until: nowSeconds(), text });
  }

  /** Runs `until` and logs the time spent, so the video can shorten it. */
  async wait<T>(until: () => Promise<T>): Promise<T> {
    const at = nowSeconds();
    const result = await until();
    this.actions.push({ kind: "wait", at, until: nowSeconds() });
    return result;
  }

  /** Stops recording and writes `<name>/video.mp4` and `<name>/actions.json`. */
  async finish() {
    const stoppedAt = nowSeconds();
    await this.cdp.send("Page.stopScreencast");
    await Promise.all(this.writes);
    await this.browser.close();
    if (this.frames.length === 0) throw new Error("No frames were recorded");

    const origin = this.frames[0]!.at;
    const lines = this.frames.map((frame, i) => {
      const next = this.frames[i + 1]?.at ?? stoppedAt;
      return `file '${frame.file}'\nduration ${Math.max(next - frame.at, 0.001).toFixed(4)}`;
    });
    lines.push(`file '${this.frames.at(-1)!.file}'`);
    await Bun.write(`${this.dir}/frames.txt`, lines.join("\n"));
    await $`ffmpeg -y -loglevel error -f concat -safe 0 -i frames.txt -fps_mode cfr -r ${VIDEO_FPS} -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p video.mp4`.cwd(
      this.dir,
    );

    const shift = (t: number) => Number((t - origin).toFixed(3));
    // Steps done before recording started (signing in, setting up a chat) aren't in the video.
    const recorded = this.actions.filter((a) => a.at >= origin);
    const actions = recorded.map((a) => ({
      ...a,
      at: shift(a.at),
      ...("until" in a ? { until: shift(a.until) } : {}),
    }));
    const log = {
      fps: VIDEO_FPS,
      /** Seconds since 1970 of the first frame, to line up takes recorded side by side. */
      startedAt: origin,
      /** Seconds since 1970 that the page's clock showed at the first frame. */
      clockAt: origin + this.clockShiftS,
      viewport: { width: PHONE.width, height: PHONE.height },
      duration: shift(stoppedAt),
      actions,
    };
    await Bun.write(`${this.dir}/actions.json`, JSON.stringify(log, null, 2));
    rmSync(`${this.dir}/frames`, { recursive: true, force: true });
    return log;
  }
}
