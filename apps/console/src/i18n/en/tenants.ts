import type { StaffRole } from "@turftap/contract";

export default {
  pickTitle: "Choose a tenant",
  pickLabel: "Your tenants",
  /** The tenant this tab is already working in, when switching from the sidebar. */
  openNow: "Open now",
  paused: "Paused",
  noAccessTitle: "You don't have access to any venue yet",
  noAccessHint: "Ask the Owner of your venue to add your phone number as staff.",
  /** SIG-04: an Owner removed them while the console was open. */
  lostAccessTitle: (tenant: string) => `You no longer have access to ${tenant}`,
  lostAccessHint: "If you still need it, ask an Owner there to add you again.",
  signedInAs: "Signed in as",
  checkAgain: "Check again",
  stillNoAccess: (time: string) => `Still no access at ${time}`,
  /** This device's clock: no venue, so no venue time zone, is known here. */
  time: (at: Date) =>
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(at),
  anotherNumber: "Use another number",
  roles: {
    OWNER: "Owner",
    MANAGER: "Manager",
    FRONT_DESK: "Front Desk",
  } satisfies Record<StaffRole, string>,
};
