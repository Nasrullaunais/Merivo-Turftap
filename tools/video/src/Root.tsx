import { AbsoluteFill, Composition, Sequence, staticFile } from "remotion";

import type { LineTiming } from "../voice/lines";
import { Backdrop } from "./Backdrop";
import { BookingScene, bookingPlan } from "./BookingScene";
import { closingLength, ClosingCard } from "./ClosingCard";
import "./font";
import { MeetScene, meetLength } from "./MeetScene";
import { languagesPlan, portalPlan, problemsPlan, todayPlan } from "./onePhoneScenes";
import { ProblemScene, problemLength } from "./ProblemScene";
import { ReceiptScene, receiptPlan } from "./ReceiptScene";
import { Scene } from "./Scene";
import { Sfx } from "./Sfx";
import { TakeScene, type TakePlan } from "./TakeScene";
import { VIDEO } from "./theme";
import type { TakeLog } from "./timeline";

const OVERLAP_S = 0.35;
const CONTACT = "070 212 9862";
const SCENE_WHOOSH_VOLUME = 0.1;

const TAKES = [
  "whatsapp-booking",
  "sinhala",
  "receipt-chat",
  "receipt-console",
  "receipt-problems",
  "today",
  "portal",
] as const;
const VOICES = [
  "problem",
  "meet",
  "booking",
  "languages",
  "receipt",
  "problems",
  "today",
  "portal",
  "close",
] as const;

type TeaserProps = {
  takes: Record<(typeof TAKES)[number], TakeLog>;
  voices: Record<(typeof VOICES)[number], LineTiming>;
};

function oneTake(take: TakeLog, name: string, voice: string, timing: LineTiming, plan: TakePlan) {
  return {
    length: plan.length,
    body: <TakeScene take={take} name={name} voiceId={voice} voice={timing} plan={plan} />,
  };
}

/** The nine scenes in order, each as long as its voice and pictures need. */
function scenesOf({ takes, voices }: TeaserProps) {
  const fps = VIDEO.fps;
  const take = takes["whatsapp-booking"];
  return [
    { length: problemLength(voices.problem), body: <ProblemScene voice={voices.problem} /> },
    { length: meetLength(voices.meet), body: <MeetScene voice={voices.meet} /> },
    {
      length: bookingPlan(take, voices.booking, VIDEO.fps).length,
      body: <BookingScene take={take} voice={voices.booking} fps={VIDEO.fps} />,
    },
    oneTake(
      takes.sinhala,
      "sinhala",
      "languages",
      voices.languages,
      languagesPlan(takes.sinhala, voices.languages, fps),
    ),
    {
      length: receiptPlan(takes["receipt-chat"], takes["receipt-console"], voices.receipt, fps)
        .length,
      body: (
        <ReceiptScene
          chat={takes["receipt-chat"]}
          staff={takes["receipt-console"]}
          voice={voices.receipt}
          fps={fps}
        />
      ),
    },
    oneTake(
      takes["receipt-problems"],
      "receipt-problems",
      "problems",
      voices.problems,
      problemsPlan(takes["receipt-problems"], voices.problems, fps),
    ),
    oneTake(takes.today, "today", "today", voices.today, todayPlan(takes.today, voices.today, fps)),
    oneTake(
      takes.portal,
      "portal",
      "portal",
      voices.portal,
      portalPlan(takes.portal, voices.portal, fps),
    ),
    {
      length: closingLength(voices.close),
      body: <ClosingCard voice={voices.close} contact={CONTACT} />,
    },
  ];
}

const startsOf = (lengths: number[]) =>
  lengths.map((_, i) => lengths.slice(0, i).reduce((sum, l) => sum + l - OVERLAP_S, 0));

function Teaser(props: TeaserProps) {
  const scenes = scenesOf(props);
  const starts = startsOf(scenes.map((s) => s.length));
  return (
    <AbsoluteFill>
      <Backdrop />
      {scenes.map((s, i) => (
        <Sequence
          key={i}
          from={Math.round(starts[i]! * VIDEO.fps)}
          durationInFrames={Math.round(s.length * VIDEO.fps)}
        >
          <Scene length={s.length}>{s.body}</Scene>
        </Sequence>
      ))}
      <Sfx
        cues={starts
          .slice(1)
          .map((at) => ({ name: "whoosh", at: at - 0.3, volume: SCENE_WHOOSH_VOLUME }))}
      />
    </AbsoluteFill>
  );
}

const fetchJson = <T,>(file: string): Promise<T> => fetch(staticFile(file)).then((r) => r.json());

export function Root() {
  return (
    <Composition
      id="Teaser"
      component={Teaser}
      {...VIDEO}
      durationInFrames={1}
      defaultProps={{} as TeaserProps}
      calculateMetadata={async () => {
        const load = async <T,>(names: readonly string[], file: (name: string) => string) =>
          Object.fromEntries(
            await Promise.all(names.map(async (n) => [n, await fetchJson<T>(file(n))] as const)),
          );
        const props = {
          takes: await load<TakeLog>(TAKES, (n) => `${n}/actions.json`),
          voices: await load<LineTiming>(VOICES, (n) => `voice/${n}.json`),
        } as TeaserProps;
        const lengths = scenesOf(props).map((s) => s.length);
        const total = startsOf(lengths).at(-1)! + lengths.at(-1)!;
        return { durationInFrames: Math.round(total * VIDEO.fps), props };
      }}
    />
  );
}
