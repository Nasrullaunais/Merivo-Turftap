import {
  type HistoryAction,
  type HistoryActorType,
  type HistorySubjectType,
  phoneShown,
} from "@turftap/contract";
import type { HistoryEntry } from "@turftap/contract/client";
import {
  Ban,
  BadgeCheck,
  Banknote,
  BellRing,
  Bot,
  CalendarDays,
  CalendarOff,
  CalendarX,
  CircleCheck,
  CircleX,
  DoorOpen,
  Images,
  LayoutGrid,
  Link,
  type LucideIcon,
  MapPin,
  MessageCircle,
  MoveRight,
  Pause,
  Pencil,
  Play,
  Plus,
  ReceiptText,
  Repeat,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  TimerOff,
  Trash2,
  Undo2,
  Unlink,
  User,
  Users,
  Wallet,
} from "lucide-react";

import m from "../i18n/en/history";
import type { Hue, Tone } from "./look";

/** Each kind of record's hue and icon, as on the rest of the console (console-design.md §3.2). */
export const SUBJECT_LOOK: Record<HistorySubjectType, { hue: Hue; icon: LucideIcon }> = {
  booking: { hue: "booking", icon: CalendarDays },
  "repeat-series": { hue: "booking", icon: Repeat },
  payment: { hue: "money", icon: Wallet },
  membership: { hue: "membership", icon: BadgeCheck },
  "check-in": { hue: "membership", icon: DoorOpen },
  customer: { hue: "people", icon: Users },
  venue: { hue: "place", icon: MapPin },
  resource: { hue: "place", icon: LayoutGrid },
  "price-rule": { hue: "money", icon: Tag },
  "closed-date": { hue: "plain", icon: CalendarOff },
  "blocked-time": { hue: "plain", icon: Ban },
  photo: { hue: "place", icon: Images },
  "membership-plan": { hue: "membership", icon: BadgeCheck },
  staff: { hue: "people", icon: Users },
  tenant: { hue: "plain", icon: Store },
  "whatsapp-number": { hue: "plain", icon: MessageCircle },
};

type Verb = HistoryAction extends `${string}.${infer What}` ? What : never;

/**
 * What happened, as an icon and, where it ends somewhere, the tone of where it ended: the same
 * icons and tones as the record's states. Plain changes have no tone and take the record's hue.
 */
const VERB_LOOK: Record<Verb, { icon: LucideIcon; tone?: Tone }> = {
  created: { icon: Plus },
  updated: { icon: Pencil },
  moved: { icon: MoveRight },
  deleted: { icon: Trash2, tone: "bad" },
  "receipt-sent": { icon: ReceiptText, tone: "busy" },
  "receipt-read": { icon: ScanSearch, tone: "busy" },
  confirmed: { icon: CircleCheck, tone: "good" },
  accepted: { icon: CircleCheck, tone: "good" },
  activated: { icon: BadgeCheck, tone: "good" },
  "cash-recorded": { icon: Banknote, tone: "good" },
  "refund-recorded": { icon: Undo2, tone: "off" },
  reopened: { icon: RotateCcw, tone: "watch" },
  "ending-reminder-sent": { icon: BellRing, tone: "watch" },
  rejected: { icon: CircleX, tone: "bad" },
  cancelled: { icon: CircleX, tone: "off" },
  expired: { icon: TimerOff, tone: "off" },
  ended: { icon: CalendarX, tone: "off" },
  undone: { icon: Undo2, tone: "off" },
  "turned-off": { icon: Pause, tone: "off" },
  "turned-on": { icon: Play, tone: "good" },
  linked: { icon: Link, tone: "good" },
  unlinked: { icon: Unlink, tone: "off" },
};

export const actionLook = (action: HistoryAction) =>
  VERB_LOOK[action.slice(action.indexOf(".") + 1) as Verb];

export const ACTOR_ICONS: Record<HistoryActorType, LucideIcon> = {
  staff: User,
  customer: Smartphone,
  assistant: Bot,
  system: ShieldCheck,
  platform_admin: ShieldCheck,
  provider: Wallet,
};

/** Who made a change: their name, a staff member's phone while they have no name, or what they are. */
export const actorShown = (entry: HistoryEntry) =>
  entry.actorName ?? (entry.actorPhone ? phoneShown(entry.actorPhone) : m.actors[entry.actorType]);
