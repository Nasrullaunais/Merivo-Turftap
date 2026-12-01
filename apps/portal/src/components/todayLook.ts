import m from "../i18n/en/sports";
import slots from "../i18n/en/slots";
import type { Tone } from "./look";
import type { FreeToday } from "./useFreeToday";

/** Few enough that a customer should hurry. */
const FEW_LEFT = 3;

/** How today reads at a glance: "Free from 4:30 PM" in green, "Only 2 left today" in amber… */
export function todayLook(today: FreeToday, timeZone: string) {
  if (today.kind === "over") return { tone: "off" as Tone, live: false, text: m.today.over };
  if (today.kind === "full") return { tone: "bad" as Tone, live: false, text: m.today.full };
  if (today.count <= FEW_LEFT) {
    return { tone: "watch" as Tone, live: true, text: m.today.fewLeft(today.count) };
  }
  return {
    tone: "good" as Tone,
    live: true,
    text: m.today.freeFrom(slots.clock(today.from, timeZone)),
  };
}
