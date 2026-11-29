import { z } from "zod";

/** HIS-01: what can happen to each kind of record. An action is written `<subject>.<what>`. */
export const HISTORY_ACTIONS = {
  booking: ["created", "receipt-sent", "confirmed", "reopened", "cancelled", "expired"],
  "repeat-series": ["created", "cancelled"],
  payment: [
    "receipt-sent",
    "receipt-read",
    "cash-recorded",
    "refund-recorded",
    "accepted",
    "rejected",
  ],
  membership: [
    "created",
    "receipt-sent",
    "activated",
    "reopened",
    "cancelled",
    "expired",
    "ended",
    "ending-reminder-sent",
  ],
  "check-in": ["created", "undone"],
  customer: ["created", "updated"],
  venue: ["created", "updated", "deleted"],
  resource: ["created", "updated", "deleted"],
  "price-rule": ["created", "updated", "deleted"],
  "closed-date": ["created", "updated", "deleted"],
  "blocked-time": ["created", "updated", "deleted"],
  photo: ["created", "moved", "deleted"],
  "membership-plan": ["created", "updated", "deleted"],
  staff: ["created", "updated", "deleted"],
  tenant: ["created", "turned-off", "turned-on"],
  "whatsapp-number": ["linked", "unlinked"],
} as const;

type Actions = typeof HISTORY_ACTIONS;
export type HistorySubjectType = keyof Actions;
export type HistoryAction = {
  [Subject in HistorySubjectType]: `${Subject}.${Actions[Subject][number]}`;
}[HistorySubjectType];

export const subjectTypeOf = (action: HistoryAction) =>
  action.slice(0, action.indexOf(".")) as HistorySubjectType;

/** `provider` is kept for online payment providers (HIS-01); nothing records it yet. */
export const HISTORY_ACTOR_TYPES = [
  "staff",
  "customer",
  "assistant",
  "system",
  "platform_admin",
  "provider",
] as const;

export type HistoryActorType = (typeof HISTORY_ACTOR_TYPES)[number];

/** Stands in for both values of a personal field, such as a customer's phone (D-64). */
export const PERSONAL_CHANGE = "changed";

/** Each changed field with its value before and after; `null` before a create or after a delete. */
export const HistoryChanges = z.record(
  z.string(),
  z.union([z.tuple([z.unknown(), z.unknown()]), z.literal(PERSONAL_CHANGE)]),
);

export type HistoryChanges = z.output<typeof HistoryChanges>;
