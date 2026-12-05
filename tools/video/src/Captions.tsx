// The voice-over on screen: one sentence at a time, each word lighting up as it is spoken.
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

import type { PartTiming } from "../voice/lines";
import { FONT } from "./font";
import { COLORS } from "./theme";

const MAX_WORDS = 8;
const LIGHT_S = 0.16;
const CARD_IN_S = 0.3;
const HOLD_AFTER_S = 0.7;
const DIM = 0.3;
const RISE_PX = 18;

interface Word {
  text: string;
  at: number;
}

interface Card {
  words: Word[];
  from: number;
  to: number;
}

/** Shows the words while the voice speaks them; `highlight` words show in lime. */
export function Captions({
  timing,
  highlight = [],
  size = 58,
}: {
  timing: PartTiming;
  highlight?: string[];
  size?: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const card = cardsOf(timing).find((c) => t >= c.from - CARD_IN_S && t < c.to + CARD_IN_S);
  if (!card) return null;

  const enter = interpolate(t, [card.from - CARD_IN_S, card.from], [0, 1], {
    extrapolateRight: "clamp",
  });
  const leave = interpolate(t, [card.to, card.to + CARD_IN_S], [0, 1], {
    extrapolateLeft: "clamp",
  });
  const marked = new Set(highlight.map((w) => w.toLowerCase()));

  return (
    <div
      style={{
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.18,
        letterSpacing: "-0.01em",
        textAlign: "center",
        textWrap: "balance",
        color: COLORS.white,
        textShadow: "0 3px 18px rgba(0,0,0,0.45)",
        opacity: enter * (1 - leave),
        transform: `translateY(${(1 - enter) * RISE_PX - leave * RISE_PX}px)`,
      }}
    >
      {card.words.map((w, i) => {
        const lit = interpolate(t, [w.at, w.at + LIGHT_S], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const bare = w.text.replace(/[^\p{L}\p{N}'-]/gu, "").toLowerCase();
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: "0.26em",
              opacity: DIM + (1 - DIM) * lit,
              color: marked.has(bare) ? COLORS.lime : undefined,
              transform: `translateY(${(1 - lit) * 4}px)`,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
}

/** Groups the phrases into cards that end at a sentence's end or before they grow too long. */
function cardsOf(timing: PartTiming): Card[] {
  const cards: Card[] = [];
  let open: Word[] = [];
  timing.phrases.forEach((phrase, i) => {
    const words = wordsOf(phrase.text, phrase.start, phrase.end);
    if (open.length && open.length + words.length > MAX_WORDS) {
      cards.push({ words: open, from: open[0]!.at, to: phrase.start });
      open = [];
    }
    open.push(...words);
    const next = timing.phrases[i + 1];
    if (/[.?!]$/.test(phrase.text) || !next) {
      const to = phrase.end + HOLD_AFTER_S;
      cards.push({ words: open, from: open[0]!.at, to: next ? Math.min(next.start, to) : to });
      open = [];
    }
  });
  return cards;
}

/** Spreads a phrase's words over its spoken time, longer words taking longer. */
function wordsOf(text: string, start: number, end: number): Word[] {
  const words = text.split(/\s+/);
  const total = words.reduce((sum, w) => sum + w.length + 1, 0);
  let chars = 0;
  return words.map((w) => {
    const at = start + (chars / total) * (end - start);
    chars += w.length + 1;
    return { text: w, at };
  });
}
