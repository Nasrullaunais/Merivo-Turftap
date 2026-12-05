export default {
  loading: "Loading",
  address: (slug: string) => `${slug}.turftap.lk`,
  poweredBy: "Bookings by TurfTap",
  nav: { label: "Main", home: "Home", myBookings: "My bookings" },
  notFound: {
    title: "We couldn't find this venue",
    body: "Check the address and try again.",
  },
  pageNotFound: {
    title: "Nothing here",
    body: "This link doesn't go anywhere. Start again from the front page.",
    home: "See all venues",
  },
  notAvailable: {
    title: "Not available right now",
    body: "This venue isn't taking bookings at the moment. Please check back later.",
  },
  pageFailed: {
    title: "Something went wrong",
    body: "This page didn't open. Try again in a moment.",
  },
  failed: {
    title: "We couldn't connect",
    body: "Check your internet connection and try again.",
    retry: "Try again",
  },
};
