export default {
  title: "Resources",
  loading: "Loading resources",
  loadingOne: "Loading the resource",
  backToVenue: "Back to the venue",
  none: "No resources yet.",
  count: (count: number) => (count === 1 ? "1 resource" : `${count} resources`),
  turnedOff: "Turned off",
  types: {
    FUTSAL_COURT: "Futsal court",
    TABLE_TENNIS_TABLE: "Table tennis table",
    POOL_TABLE: "Pool table",
  },
  /** "2 futsal courts", for a type's count. */
  typeCount: (type: "FUTSAL_COURT" | "TABLE_TENNIS_TABLE" | "POOL_TABLE", count: number) => {
    const one = {
      FUTSAL_COURT: "futsal court",
      TABLE_TENNIS_TABLE: "table tennis table",
      POOL_TABLE: "pool table",
    }[type];
    return `${count} ${count === 1 ? one : `${one}s`}`;
  },
  slotLength: (minutes: number) => `${minutes} min slots`,
  startsEvery: (minutes: number) => `Starts every ${minutes} min`,
  priceLabel: "Price per slot (LKR)",
  addTitle: "Add a resource",
  nameLabel: "Name",
  typeLabel: "Type",
  slotLabel: "Slot length",
  intervalLabel: "Bookings start every",
  intervalHint: "On the clock: every 30 minutes means 17:00, 17:30, 18:00 …",
  minutes: (minutes: number) => `${minutes} minutes`,
  submit: "Add resource",
  /** What a new resource of each type is called when nothing is there to follow. */
  baseNames: {
    FUTSAL_COURT: "Court",
    TABLE_TENNIS_TABLE: "Table",
    POOL_TABLE: "Pool Table",
  },
  flow: {
    answers: "Resource so far",
    change: "Change",
    steps: { type: "What is it?", details: "Check and add" },
    here: (count: number) => `${count} here`,
    copyLabel: "Copy the settings of another resource",
    like: (name: string) => `Like ${name}`,
  },
  turnOff: "Turn off",
  turnOffFor: (name: string) => `Turn off ${name}`,
  turnOffTitle: (name: string) => `Turn off ${name}?`,
  turnOffHint: "Customers can no longer book it. Its past bookings stay.",
  keep: "Keep it",
};
