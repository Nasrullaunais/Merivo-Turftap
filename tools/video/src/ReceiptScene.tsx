// Scene 5: the customer's chat and the owner's console, recorded at the same time. The phone where
// the action is fills the frame; the other floats small in the corner, and they swap as it moves.
import type { ReactNode } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";

import type { LineTiming } from "../voice/lines";
import { FONT } from "./font";
import { framesOf, PhoneTake } from "./PhoneTake";
import { Sfx, type SoundCue } from "./Sfx";
import { CaptionShade, CaptionSpot, PHONE_WIDTH } from "./TakeScene";
import { takeSounds } from "./takeSounds";
import { COLORS } from "./theme";
import { shownAt, speedUp, type TakeLog } from "./timeline";
import { placeVoice, VoiceOver } from "./VoiceOver";

const SMALL = { scale: 0.3, x: 150, y: 290 };
// Moments where nothing moves on screen play faster, so the voice never waits on the pictures.
const WAITING_SPEED_UP = 3;
const LOOKING_SPEED_UP = 2.2;
const READ_CHECKS_S = 2.4;
const SWAP_LEAD_S = 0.2;
const END_AFTER_VOICE_S = 0.8;

type Side = "chat" | "console";
interface Shot {
  side: Side;
  from: number;
  to: number;
}

const marksOf = (take: TakeLog, label: string) =>
  take.actions.flatMap((a) => (a.kind === "mark" && a.label === label ? [a.at] : []));
const tapsOf = (take: TakeLog) => take.actions.flatMap((a) => (a.kind === "tap" ? [a.at] : []));

/** Every timing in the scene. Shots are in the chat's seconds; the console's are moved to match. */
export function receiptPlan(chat: TakeLog, staff: TakeLog, voice: LineTiming, fps: number) {
  // The console started recording `lag` seconds after the chat did.
  const lag = staff.startedAt! - chat.startedAt!;
  const fromStaff = (t: number) => t + lag;
  const [sendReceipt] = marksOf(chat, "send-receipt");
  const [isThisIt = 0, , confirmed = 0] = marksOf(chat, "reply");
  const paperclip = tapsOf(chat).find((t) => t >= sendReceipt!)!;
  const yes = tapsOf(chat).find((t) => t > isThisIt)!;
  const receiptIn = fromStaff(marksOf(staff, "receipt-in")[0]!);
  const checksDone = fromStaff(marksOf(staff, "checks-done")[0]!);
  const [open, accept] = tapsOf(staff).map(fromStaff);

  const wanted: Shot[] = [
    { side: "chat", from: sendReceipt! - 0.2, to: paperclip + 1.3 },
    { side: "chat", from: isThisIt - 0.4, to: yes + 0.8 },
    { side: "console", from: receiptIn - 0.5, to: receiptIn + 1.6 },
    { side: "console", from: checksDone - 0.6, to: checksDone + 1.4 },
    { side: "console", from: open! - 0.7, to: accept! + 1.6 },
    { side: "chat", from: confirmed - 0.6, to: confirmed + 3.0 },
  ];
  // Shots may overlap in time; each starts where the one before it ends.
  const shots: Shot[] = [];
  for (const shot of wanted) {
    const from = Math.max(shot.from, shots.at(-1)?.to ?? 0);
    if (shot.to > from) shots.push({ ...shot, from });
  }
  const segments = speedUp(
    shots.map((s) => ({ from: s.from, to: s.to, rate: 1 })),
    [
      { from: isThisIt + 0.6, to: yes - 0.5, rate: WAITING_SPEED_UP },
      { from: open! + READ_CHECKS_S, to: accept! - 1.0, rate: LOOKING_SPEED_UP },
    ],
  );
  const shown = (t: number) => shownAt(segments, t);
  const staffSegments = segments.map((s) => ({
    ...s,
    from: Math.max(0, s.from - lag),
    to: s.to - lag,
  }));

  const voiceCues = [
    { part: 0, at: 0.5 },
    { part: 1, at: shown(receiptIn) - 0.3 },
    { part: 2, at: shown(accept!) - 1.5 },
    { part: 3, at: shown(confirmed) - 0.3 },
  ];
  const swaps = shots.flatMap((s, i) =>
    i > 0 && s.side !== shots[i - 1]!.side ? [{ at: shown(s.from), side: s.side }] : [],
  );
  const sounds: SoundCue[] = [
    ...takeSounds(chat, segments),
    ...takeSounds(staff, staffSegments, false),
    ...swaps.map((s) => ({ name: "whoosh" as const, at: s.at - 0.25, volume: 0.07 })),
    { name: "pop", at: shown(receiptIn), volume: 0.5 },
    { name: "tick", at: shown(checksDone), volume: 0.45 },
    { name: "chime", at: shown(accept!) + 0.1, volume: 0.4 },
  ];

  const recorded = segments.reduce((sum, s) => sum + framesOf(s, fps), 0) / fps;
  const voiceEnd = placeVoice(voice, voiceCues).duration;
  const holdS = Math.max(0, voiceEnd + END_AFTER_VOICE_S - recorded);
  return {
    segments,
    staffSegments,
    firstSide: shots[0]!.side,
    swaps,
    voiceCues,
    sounds,
    holdS,
    length: recorded + holdS,
  };
}

/** How much `side` fills the frame at `t`: 1 when it's the big phone, 0 when it's the small one. */
function bigness(
  side: Side,
  t: number,
  fps: number,
  firstSide: Side,
  swaps: { at: number; side: Side }[],
) {
  let value = side === firstSide ? 1 : 0;
  for (const swap of swaps) {
    const target = swap.side === side ? 1 : 0;
    const p = spring({
      frame: (t - swap.at + SWAP_LEAD_S) * fps,
      fps,
      config: { damping: 18, stiffness: 120 },
    });
    value += (target - value) * p;
  }
  return value;
}

function Placed({ big, label, children }: { big: number; label: string; children: ReactNode }) {
  const { width, height } = useVideoConfig();
  const scale = SMALL.scale + (1 - SMALL.scale) * big;
  const x = (SMALL.x - width / 2) * (1 - big);
  const y = (SMALL.y - height / 2) * (1 - big);
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${x}px, ${y}px) scale(${scale})`,
        filter: big < 0.5 ? `brightness(${0.75 + big * 0.5})` : undefined,
        zIndex: big < 0.5 ? 2 : 1,
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 20,
          transform: `translateX(-50%) scale(${1 / scale})`,
          transformOrigin: "50% 100%",
          opacity: 1 - big,
          padding: "8px 18px",
          borderRadius: 999,
          background: COLORS.lime,
          color: COLORS.night,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 26,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </div>
    </AbsoluteFill>
  );
}

export function ReceiptScene({
  chat,
  staff,
  voice,
  fps,
}: {
  chat: TakeLog;
  staff: TakeLog;
  voice: LineTiming;
  fps: number;
}) {
  const frame = useCurrentFrame();
  const plan = receiptPlan(chat, staff, voice, fps);
  const t = frame / fps;
  const big = (side: Side) => bigness(side, t, fps, plan.firstSide, plan.swaps);
  // The big phone keeps to the right all scene, so it never slides under the small one.
  const wholeScene = [{ from: -1, to: plan.length + 1 }];
  return (
    <AbsoluteFill>
      <Placed big={big("console")} label="You">
        <PhoneTake
          take={staff}
          name="receipt-console"
          width={PHONE_WIDTH}
          segments={plan.staffSegments}
          holdS={plan.holdS}
          room={wholeScene}
        />
      </Placed>
      <Placed big={big("chat")} label="Your customer">
        <PhoneTake
          take={chat}
          name="receipt-chat"
          width={PHONE_WIDTH}
          segments={plan.segments}
          holdS={plan.holdS}
          room={wholeScene}
        />
      </Placed>
      <CaptionShade />
      <CaptionSpot>
        <VoiceOver id="receipt" timing={voice} cues={plan.voiceCues} highlight={["AI", "Accept"]} />
      </CaptionSpot>
      <Sfx cues={plan.sounds} />
    </AbsoluteFill>
  );
}
