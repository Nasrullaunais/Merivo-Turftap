import { z } from "zod";

import { Id, PhoneNumber, Timestamp } from "./common";

/** HIS-01: what can happen to each kind of record. An action is written `<subject>.<what>`. */
export const HISTORY_ACTIONS = {
  booking: ["created", "receipt-sent", "confirmed", "reopened", "cancelled", "expired", "moved"],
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

export const HISTORY_SUBJECT_TYPES = Object.keys(HISTORY_ACTIONS) as [
  HistorySubjectType,
  ...HistorySubjectType[],
];

const ALL_HISTORY_ACTIONS = Object.entries(HISTORY_ACTIONS).flatMap(([subject, actions]) =>
  actions.map((what) => `${subject}.${what}` as HistoryAction),
) as [HistoryAction, ...HistoryAction[]];

/** HIS-02: the records whose own page shows their History; others are in the tenant's list only. */
export const SUBJECTS_WITH_HISTORY = ["booking", "payment", "membership"] as const;

export const HistoryEntry = z
  .object({
    id: Id,
    subjectType: z.enum(HISTORY_SUBJECT_TYPES),
    subjectId: Id,
    /** Null for records that belong to the whole tenant, such as staff. */
    venueId: Id.nullable(),
    action: z.enum(ALL_HISTORY_ACTIONS),
    changes: HistoryChanges,
    reason: z.string().nullable(),
    actorType: z.enum(HISTORY_ACTOR_TYPES),
    /** The staff member's or customer's name when known; null for the Assistant and TurfTap. */
    actorName: z.string().nullable(),
    /** Staff with no name yet are shown by their phone; null whenever `actorName` is set. */
    actorPhone: PhoneNumber.nullable(),
    createdAt: Timestamp,
  })
  .meta({ id: "HistoryEntry" });

/** `subjectId` needs `subjectType`; together they ask for one record's History (HIS-02). */
export const HistoryFilters = z.object({
  subjectType: z.enum(HISTORY_SUBJECT_TYPES).optional(),
  subjectId: z.coerce.number().pipe(Id).optional(),
  venueId: z.coerce.number().pipe(Id).optional(),
  /** The staff member or portal customer who made the change. */
  userId: z.coerce.number().pipe(Id).optional(),
  action: z.enum(ALL_HISTORY_ACTIONS).optional(),
  /** Only changes made at or after this instant. */
  from: Timestamp.optional(),
  /** Only changes made before this instant. */
  to: Timestamp.optional(),
});

export const HISTORY_SORT_FIELDS = ["createdAt"] as const;

export type HistoryEntry = z.output<typeof HistoryEntry>;
export type HistoryFilters = z.output<typeof HistoryFilters>;
