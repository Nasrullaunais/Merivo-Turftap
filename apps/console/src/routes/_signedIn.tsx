import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getMeOptions } from "@turftap/contract/client/react-query";

import { rememberPerson } from "../lib/auth/knownPeople";
import { isSignedIn } from "../lib/auth/session";

export const Route = createFileRoute("/_signedIn")({
  beforeLoad: async ({ context }) => {
    if (!isSignedIn()) throw redirect({ to: "/sign-in" });
    // A failure here opens the error page, which says it, so no toast as well.
    const reply = await context.queryClient.ensureQueryData({
      ...getMeOptions(),
      meta: { silent: true },
    });
    rememberPerson(reply.data);
    return { me: reply.data };
  },
  component: Outlet,
});
