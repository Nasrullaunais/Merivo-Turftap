// Builds the video's sound effects from tones and filtered noise, so none are borrowed or licensed.
// Usage: bun sfx/make.ts   (writes out/sfx/<name>.wav)
import { mkdir } from "node:fs/promises";

const RATE = 48_000;
const PEAK = 0.89;
// A sound decaying with time constant `ring` is below -90 dB after this many of them.
const RING_TO_SILENCE = 10;

type Sound = Float32Array;

let seed = 7;
const random = () => {
  seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
  return seed / 2_147_483_648;
};
const noise = () => random() * 2 - 1;

const silence = (seconds: number): Sound => new Float32Array(Math.round(seconds * RATE));
const decay = (t: number, tau: number) => Math.exp(-t / tau);
const attack = (t: number, rise: number) => Math.min(1, t / rise);

/** A sine whose pitch glides from `from` to `to` hertz along `curve`. */
function tone(
  seconds: number,
  from: number,
  to: number,
  envelope: (t: number) => number,
  curve = 1,
): Sound {
  const out = silence(seconds);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const f = from + (to - from) * (t / seconds) ** curve;
    phase += (2 * Math.PI * f) / RATE;
    out[i] = Math.sin(phase) * envelope(t);
  }
  return out;
}

/** Noise through a resonant band-pass filter whose centre follows `centre(t)`. */
function band(
  seconds: number,
  centre: (t: number) => number,
  q: number,
  envelope: (t: number) => number,
): Sound {
  const out = silence(seconds);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const w = (2 * Math.PI * centre(t)) / RATE;
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    const x = noise();
    const y = (alpha * x - alpha * x2 + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / a0;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y * envelope(t);
  }
  return out;
}

/** A struck wooden bar, like a marimba: a pure note plus its bright overtones dying away fast. */
function pluck(pitch: number, ring: number): Sound {
  const seconds = ring * RING_TO_SILENCE;
  const struck = (t: number) => attack(t, 0.0015);
  return mix(
    [tone(seconds, pitch, pitch, (t) => struck(t) * decay(t, ring)), 1],
    [tone(seconds, pitch * 4, pitch * 4, (t) => struck(t) * decay(t, ring / 5)), 0.22],
    [tone(seconds, pitch * 2.76, pitch * 2.76, (t) => struck(t) * decay(t, ring / 8)), 0.08],
  );
}

const after = (seconds: number, sound: Sound): Sound => {
  const out = silence(seconds + sound.length / RATE);
  out.set(sound, Math.round(seconds * RATE));
  return out;
};

function mix(...layers: [Sound, number][]): Sound {
  const out = silence(Math.max(...layers.map(([s]) => s.length)) / RATE);
  for (const [sound, gain] of layers) sound.forEach((v, i) => (out[i]! += v * gain));
  return out;
}

const SOUNDS: Record<string, () => Sound> = {
  // A fingertip on glass.
  tap: () =>
    mix(
      [tone(0.05, 2100, 1500, (t) => decay(t, 0.004)), 0.5],
      [
        band(
          0.05,
          () => 2200,
          1.2,
          (t) => decay(t, 0.003),
        ),
        0.8,
      ],
      [tone(0.06, 220, 140, (t) => decay(t, 0.012)), 0.35],
    ),
  // Soft phone-keyboard clicks, a few slightly different ones.
  ...Object.fromEntries(
    [1500, 1800, 1300].map((centre, i) => [
      `key${i + 1}`,
      () =>
        mix(
          [
            band(
              0.04,
              () => centre,
              2,
              (t) => decay(t, 0.005),
            ),
            0.9,
          ],
          [tone(0.04, 260 + i * 30, 180, (t) => decay(t, 0.008)), 0.3],
        ),
    ]),
  ),
  // A message leaving: a short rising swish.
  send: () =>
    mix(
      [
        band(
          0.22,
          (t) => 500 + (t / 0.22) * 900,
          1.4,
          (t) => attack(t, 0.03) * decay(t, 0.06),
        ),
        0.7,
      ],
      [tone(0.16, 500, 950, (t) => attack(t, 0.005) * decay(t, 0.04), 0.6), 0.35],
    ),
  // A message arriving: a rounded "bloop".
  pop: () =>
    mix(
      [tone(0.18, 480, 820, (t) => attack(t, 0.004) * decay(t, 0.045), 0.35), 0.8],
      [tone(0.18, 960, 1640, (t) => attack(t, 0.004) * decay(t, 0.025), 0.35), 0.18],
    ),
  // Air moving past, for scenes changing and things flying.
  whoosh: () =>
    band(
      0.7,
      (t) => 200 + Math.sin((t / 0.7) * Math.PI) * 700,
      0.9,
      (t) => Math.sin((t / 0.7) * Math.PI) ** 2,
    ),
  // The ball dropping in.
  fall: () =>
    mix(
      [
        band(
          0.45,
          (t) => 900 - (t / 0.45) * 600,
          3,
          (t) => attack(t, 0.25) * (1 - t / 0.45),
        ),
        0.6,
      ],
      [tone(0.45, 1100, 500, (t) => attack(t, 0.3) * (1 - t / 0.45)), 0.08],
    ),
  // The ball hitting the ground: a soft, rubbery thump.
  bounce: () =>
    mix(
      [tone(0.3, 170, 75, (t) => attack(t, 0.002) * decay(t, 0.07), 0.5), 1],
      [tone(0.3, 340, 150, (t) => attack(t, 0.002) * decay(t, 0.03), 0.5), 0.3],
      [
        band(
          0.05,
          () => 1800,
          1,
          (t) => decay(t, 0.006),
        ),
        0.3,
      ],
    ),
  // The ball landing home: a clean two-note chime.
  chime: () =>
    mix(
      [tone(1.4, 1046.5, 1046.5, (t) => attack(t, 0.003) * decay(t, 0.38)), 0.5],
      [tone(1.4, 1568, 1568, (t) => attack(t, 0.003) * decay(t, 0.28)), 0.32],
      [tone(1.4, 2093, 2093, (t) => attack(t, 0.003) * decay(t, 0.12)), 0.12],
    ),
  // A tick mark drawing itself: short and bright.
  tick: () =>
    mix(
      [tone(0.35, 1318.5, 1318.5, (t) => attack(t, 0.002) * decay(t, 0.07)), 0.6],
      [tone(0.35, 1975.5, 1975.5, (t) => attack(t, 0.002) * decay(t, 0.05)), 0.3],
      [
        band(
          0.03,
          () => 4000,
          1,
          (t) => decay(t, 0.003),
        ),
        0.2,
      ],
    ),
  // A notebook dropped on a desk: low and papery.
  thud: () =>
    mix(
      [tone(0.4, 95, 55, (t) => attack(t, 0.003) * decay(t, 0.09), 0.6), 1],
      [
        band(
          0.25,
          () => 900,
          0.7,
          (t) => attack(t, 0.002) * decay(t, 0.035),
        ),
        0.45,
      ],
    ),
  // A message landing on a locked phone: a quick, glassy rising pair of notes.
  notify: () =>
    mix(
      [pluck(1318.5, 0.11), 0.75],
      [after(0.085, pluck(1975.5, 0.2)), 0.7],
      [
        band(
          0.02,
          () => 5000,
          1,
          (t) => decay(t, 0.002),
        ),
        0.08,
      ],
    ),
  // A phone vibrating on a table.
  buzz: () =>
    tone(
      0.5,
      165,
      165,
      (t) =>
        attack(t, 0.01) *
        Math.min(1, (0.5 - t) / 0.03) *
        (0.6 + 0.4 * Math.sign(Math.sin(t * 2 * Math.PI * 24))),
    ),
};

/** Scales a sound so its loudest point sits at PEAK, then writes it as 16-bit mono WAV. */
async function writeWav(file: string, sound: Sound) {
  const loudest = sound.reduce((max, v) => Math.max(max, Math.abs(v)), 0) || 1;
  const data = Buffer.alloc(sound.length * 2);
  sound.forEach((v, i) => data.writeInt16LE(Math.round((v / loudest) * PEAK * 32_767), i * 2));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  await Bun.write(file, Buffer.concat([header, data]));
}

await mkdir("out/sfx", { recursive: true });
for (const [name, make] of Object.entries(SOUNDS)) {
  await writeWav(`out/sfx/${name}.wav`, make());
  console.log(`out/sfx/${name}.wav`);
}
