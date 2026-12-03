export default {
  notFound: {
    title: "This page isn't here",
    body: "The link may be old, or what it showed was removed.",
    home: "Go to Today",
  },
  unreachable: {
    title: "We couldn't reach TurfTap",
    body: "Check the internet connection, then try again.",
  },
  failed: {
    title: "Something went wrong",
    body: "This page didn't open. Try again in a moment.",
  },
  /** A part of a page whose list didn't load, such as "Couldn't load the receipts". */
  partFailed: (what: string) => `Couldn't load ${what}`,
  partFailedBody: "It may be the connection. Your data is safe.",
  tryAgain: "Try again",
  reference: (traceId: string) => `Reference: ${traceId}`,
};
