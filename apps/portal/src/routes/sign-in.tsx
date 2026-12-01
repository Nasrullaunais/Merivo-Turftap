import { createFileRoute } from "@tanstack/react-router";
import { Id } from "@turftap/contract";

import type { Offer } from "../components/sportLook";
import { SignInScene } from "../features/sign-in/SignInScene";
import { SignInSteps } from "../features/sign-in/SignInSteps";
import { useResource } from "../features/resources/useResource";

type SignInSearch = { back?: string };

// Only a page of this portal: "//x" and "/\x" would leave the site.
const OWN_PAGE = /^\/(?![/\\])/;

export const Route = createFileRoute("/sign-in")({
  // The router keeps keys left out of the reply, so a refused address is set to undefined.
  validateSearch: (search): SignInSearch => ({
    back: typeof search.back === "string" && OWN_PAGE.test(search.back) ? search.back : undefined,
  }),
  staticData: { fullBleed: true },
  component: SignInPage,
});

/** The court or table being booked, read from the page the customer will go back to. */
const resourceIn = (back?: string) =>
  back?.startsWith("/book")
    ? Id.safeParse(Number(new URL(back, "http://portal").searchParams.get("resourceId"))).data
    : undefined;

function SignInPage() {
  const { back } = Route.useSearch();
  const navigate = Route.useNavigate();
  const resourceId = resourceIn(back);
  const resource = useResource(resourceId);
  const offers: Offer[] | undefined = back?.startsWith("/plans/")
    ? ["GYM"]
    : resource.data
      ? [resource.data.type]
      : resourceId !== undefined && resource.isPending
        ? undefined
        : [];
  return (
    <SignInScene offers={offers}>
      <SignInSteps onDone={() => void navigate({ href: back ?? "/", replace: true })} />
    </SignInScene>
  );
}
