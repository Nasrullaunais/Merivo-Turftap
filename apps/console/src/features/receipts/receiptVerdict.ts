import type { Money } from "@turftap/contract";
import type { ReceiptReading } from "@turftap/contract/client";
import {
  CircleCheck,
  CopyX,
  FileQuestionMark,
  type LucideIcon,
  ScanSearch,
  CalendarX,
  Scale,
  TriangleAlert,
} from "lucide-react";

import type { Tone } from "../../components/look";
import type m from "../../i18n/en/receipts";

/** The one thing to know about a receipt before deciding, worst first (PAY-03, PAY-06). */
export type Verdict =
  | "reading"
  | "unreadable"
  | "usedBefore"
  | "amountDiffers"
  | "oldDate"
  | "partlyRead"
  | "checksPass";

export function verdictOf(reading: ReceiptReading | null): Verdict {
  if (!reading) return "reading";
  if (reading.unreadable) return "unreadable";
  if (reading.duplicateOf || reading.referenceNew === false) return "usedBefore";
  if (reading.amountMatches === false) return "amountDiffers";
  if (reading.dateRecent === false) return "oldDate";
  if (reading.amountMatches && reading.dateRecent && reading.referenceNew) return "checksPass";
  return "partlyRead";
}

export const VERDICT_LOOK: Record<Verdict, { tone: Tone; icon: LucideIcon }> = {
  reading: { tone: "off", icon: ScanSearch },
  unreadable: { tone: "watch", icon: FileQuestionMark },
  usedBefore: { tone: "bad", icon: CopyX },
  amountDiffers: { tone: "watch", icon: Scale },
  oldDate: { tone: "watch", icon: CalendarX },
  partlyRead: { tone: "watch", icon: TriangleAlert },
  checksPass: { tone: "good", icon: CircleCheck },
};

export type RejectReason = keyof typeof m.rejectReasons;

/** The reason staff most likely want, picked for them so a reject is two presses. */
export const SUGGESTED_REASON: Partial<Record<Verdict, RejectReason>> = {
  unreadable: "unclear",
  usedBefore: "usedBefore",
  amountDiffers: "wrongAmount",
};

/** For the filter chips: receipts to accept quickly, and those to look at closely. */
export type Lane = "checksPass" | "needsALook";

export const laneOf = (verdict: Verdict): Lane | undefined =>
  verdict === "checksPass" ? "checksPass" : verdict === "reading" ? undefined : "needsALook";

/** Read minus due: below zero the customer sent too little. */
export function differenceOf(due: Money, read: Money | null): Money | undefined {
  if (!read || read.currency !== due.currency || read.amount === due.amount) return undefined;
  return { amount: read.amount - due.amount, currency: due.currency };
}
