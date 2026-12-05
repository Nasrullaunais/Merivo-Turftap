const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** "4 min", "2 h", "3 days": how long a receipt has waited. */
const waited = (since: string, now: Date) => {
  const minutes = Math.max(0, Math.floor((now.getTime() - Date.parse(since)) / MINUTE_MS));
  if (minutes < MINUTES_PER_HOUR) return `${minutes} min`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  if (hours < HOURS_PER_DAY) return `${hours} h`;
  const days = Math.floor(hours / HOURS_PER_DAY);
  return days === 1 ? "1 day" : `${days} days`;
};

const longDate = (localDate: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${localDate}T00:00:00Z`));

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export default {
  title: "Receipt checks",
  waiting: "Waiting for a check",
  /** The header's big line: "4 receipts to check". */
  toCheck: (count: number) => plural(count, "receipt to check", "receipts to check"),
  oldestWaited: (since: string, now: Date) => `Oldest waiting ${waited(since, now)}`,
  /** The header's bar: how far through the queue this visit has got. */
  progress: (checked: number, total: number) => `${checked} of ${total} checked`,
  progressLabel: "Checked so far",
  accepted: (count: number) => `${count} accepted`,
  rejected: (count: number) => `${count} rejected`,
  byLane: "Receipts by what the AI found",
  lanes: { all: "All", checksPass: "Checks pass", needsALook: "Needs a look" },
  noneInLane: "None here right now.",
  showAll: "Show all",
  /** "2 of 5": where the open receipt sits in the list. */
  position: (place: number, total: number) => `${place} of ${total}`,
  previous: "Previous receipt",
  next: "Next receipt",
  keys: { accept: "A", reject: "R", previous: "←", next: "→", back: "Esc" },
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  allDone: "All caught up",
  /** Read as "Couldn't load the receipts". */
  theReceipts: "the receipts",
  checkedThisVisit: (count: number) =>
    `You checked ${count} ${plural(count, "receipt", "receipts")}`,
  checkNext: "Check next",
  today: "Today",
  earlier: "Earlier",
  backToList: "Back to the list",
  backToBooking: "Back to booking",
  /** The AI's reading in two words, so a row says which receipts need a closer look. */
  hints: {
    reading: "AI still reading",
    unreadable: "Couldn't read",
    usedBefore: "Used before",
    amountDiffers: "Amount differs",
    oldDate: "Date isn't recent",
    partlyRead: "Partly read",
    checksPass: "Checks pass",
  },
  decided: { ACCEPTED: "Accepted", REJECTED: "Rejected" },
  /** Someone else decided the receipt this person has open; the name may not be known. */
  decidedElsewhere: {
    ACCEPTED: (by: string | null) => (by ? `Already accepted by ${by}` : "Already accepted"),
    REJECTED: (by: string | null) => (by ? `Already rejected by ${by}` : "Already rejected"),
  },
  rejectReason: "Reason for rejecting",
  loading: "Loading receipts",
  empty: "No receipts waiting.",
  waited: (since: string, now: Date) => `Waiting ${waited(since, now)}`,
  receipt: "Transfer Receipt",
  openReceipt: "Open full size",
  noReceipt: "The receipt file is missing.",
  pdfReceipt: "PDF receipt",
  receiptNotLoaded: "The receipt didn't load",
  reading: "What the AI read",
  /** The one line at the top of a check that says what to look at. */
  verdicts: {
    reading: "The AI is still reading this receipt",
    unreadable: "Couldn't read this receipt",
    usedBefore: "This receipt was used before",
    amountDiffers: "The amount doesn't match",
    oldDate: "The date isn't recent",
    partlyRead: "Only partly read",
    checksPass: "Everything matches",
  },
  short: (money: string) => `${money} short`,
  over: (money: string) => `${money} over`,
  amountDue: "Amount due",
  amountAccepted: "Amount accepted",
  amountRead: "Amount read",
  paidOn: "Paid on",
  bank: "Bank",
  reference: "Reference",
  notRead: "—",
  date: longDate,
  flags: {
    amountMatches: { yes: "Matches the amount due", no: "Doesn't match the amount due" },
    dateRecent: { yes: "Recent date", no: "Date isn't recent" },
    referenceNew: { yes: "New reference", no: "Reference used before" },
  },
  openEarlier: "Open the earlier booking",
  earlierBooking: "Earlier booking",
  accept: "Accept",
  reject: "Reject",
  rejectReceipt: "Reject receipt",
  back: "Back",
  whyReject: "Why reject it?",
  pickReason: "Pick a reason.",
  /** The customer is sent the picked one, word for word. */
  rejectReasons: {
    notReceipt: "This isn't a transfer receipt",
    wrongAmount: "The amount is wrong",
    notReceived: "The payment isn't in our account",
    unclear: "The receipt is unclear",
    usedBefore: "This receipt was already used",
    other: "Other reason",
  },
  suggested: "Suggested",
  reasonLabel: "Reason",
  /** Until a picked reason shows as the message the customer gets. */
  customerTold: "The customer gets the reason on WhatsApp.",
  /** Over the preview of what the customer is sent. */
  whatsAppTo: (name: string) => `WhatsApp to ${name.split(/\s+/)[0]}`,
  decisions: "Decision",
  howMuchReceived: "How much was received?",
  /** After an amount on its choice: "LKR 2,000 as read". */
  asRead: "as read",
  due: "due",
  fullPrice: "full price",
  otherAmount: "Other amount",
  amountReceived: "Amount received (LKR)",
  atMost: (money: string) => `At most ${money}, what's left of the price`,
  leftToPay: (money: string) => `${money} left to pay at the venue`,
  fullyPaid: "Fully paid",
};
