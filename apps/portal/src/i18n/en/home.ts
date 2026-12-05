const list = (items: readonly string[]) =>
  new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(items);

export default {
  headline: ["Book now.", "Play tonight."],
  /** "Futsal & cricket, pool and the gym at Demo Sports, in Colombo and Kandy." */
  intro: (offers: readonly string[], tenant: string, cities: readonly string[]) =>
    `${list(offers)} at ${tenant}${cities.length ? `, in ${list(cities)}` : ""}.`,
  findTime: "Find a time",
  free: {
    title: "Free today",
    /** "7:30 PM", then "+15 more" under it. */
    more: (count: number) => (count > 0 ? `+${count} more today` : "Last one today"),
    loading: "Loading what's free today",
  },
  sports: {
    title: "What are you up for?",
    venues: (count: number) => (count === 1 ? "1 venue" : `${count} venues`),
    from: "From",
  },
  venues: {
    title: "Where to play",
    call: "Call",
  },
  steps: {
    title: "Booked in three steps",
    pick: { title: "Pick a time", body: "See what's free and tap the time you want." },
    transfer: {
      title: "Pay by bank transfer",
      body: "Send the advance and a photo of the receipt.",
    },
    atVenue: { title: "Pay at the venue", body: "Your time is held; pay when you arrive." },
    play: { title: "Play", body: "The venue confirms it and the time is yours." },
  },
  gym: {
    title: "Join the gym",
    body: "Pick a plan and a start day. Renew any time from My bookings.",
    from: (price: string) => `Plans from ${price}`,
    open: "See the plans",
  },
  closing: {
    title: ["Your next game", "is a tap away."],
  },
};
