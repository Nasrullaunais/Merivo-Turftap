import type { PlanLengthUnit } from "@turftap/contract";

export default {
  loading: "Loading plans",
  turnedOff: "Turned off",
  /** "1 month", "10 days". */
  length: (count: number, unit: PlanLengthUnit) =>
    `${count} ${unit === "DAYS" ? (count === 1 ? "day" : "days") : count === 1 ? "month" : "months"}`,
  addTitle: "Add a plan",
  venueLabel: "Venue",
  nameLabel: "Name",
  lengthLabel: "Length",
  unitLabel: "Days or months",
  lengthInvalid: (max: number, unit: PlanLengthUnit) =>
    `Must be a whole number from 1 to ${max} ${unit === "DAYS" ? "days" : "months"}`,
  units: { DAYS: "Days", MONTHS: "Months" } satisfies Record<PlanLengthUnit, string>,
  priceLabel: "Price (LKR)",
  submit: "Add plan",
  turnOff: "Turn off",
  turnOffFor: (name: string) => `Turn off ${name}`,
  turnOffTitle: (name: string) => `Turn off ${name}?`,
  turnOffHint: "Customers can no longer buy it. Memberships already sold on it keep working.",
  keep: "Keep it",
  plans: "Plans",
  /** Read before a plan's name on its card: pressing the card sells it. */
  sellPrefix: "Sell",
  /** "18 active" under a plan. */
  activeCount: (count: number) => `${count} active`,
  turnedOffCount: (count: number) => `${count} turned off`,
  noneOnSale: "No plans on sale yet.",
  /** Ready-made lengths; Other opens a number box. */
  otherLength: "Other",
  /** The name suggested for a length until one is typed. */
  suggestedName: (count: number, unit: PlanLengthUnit) =>
    unit === "MONTHS"
      ? count === 1
        ? "Monthly"
        : count === 12
          ? "Yearly"
          : `${count} months`
      : count === 1
        ? "Day pass"
        : `${count}-day pass`,
};
