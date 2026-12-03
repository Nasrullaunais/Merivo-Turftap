import { createFileRoute, notFound } from "@tanstack/react-router";

/** Any address no page has: not found, inside the console so the sidebar still leads on. */
export const Route = createFileRoute("/_signedIn/_tenant/$")({
  beforeLoad: () => {
    throw notFound();
  },
});
