export default {
  title: "TurfTap Staff Console",
  brand: "TurfTap",
  loading: "Loading TurfTap",
  switchTenant: "Switch tenant",
  signOut: "Sign out",
  platformAdmin: "Platform Admin",
  /** The name of the button at the bottom of the sidebar. */
  whoSeparator: "·",
  mainNav: "Main",
  menu: "Menu",
  closeMenu: "Close menu",
  back: "Back",
  /** A step-by-step form moves on to its next question. */
  next: "Next",
  nav: {
    today: "Today",
    calendar: "Calendar",
    receiptChecks: "Receipt checks",
    checkIns: "Check-ins",
    gym: "Gym",
    staff: "Staff",
    venues: "Venues",
    history: "History",
  },
  /** A count badge read aloud, such as "3 waiting". */
  waitingCount: (count: number) => `${count} waiting`,
  /** PLA-03: the tenant was turned off by TurfTap. */
  paused: {
    title: "This business is paused",
    detail: "You can look around, but changes can't be saved. Contact TurfTap to turn it back on.",
  },
};
