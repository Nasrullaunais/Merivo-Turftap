import { buttonVariants } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";
import { ApiError, LoadingButton } from "@turftap/ui";
import { ArrowRight, MapPinOff, RotateCw, ServerCrash, WifiOff } from "lucide-react";

import { EntryPage } from "../components/EntryPage";
import { ProblemCard } from "../components/ProblemCard";
import m from "../i18n/en/problems";
import { PageLayout } from "./PageLayout";

const NO_REPLY = 0;

/** What to say about an error: no reply at all, or something that broke on the way. */
function problemOf(error: unknown) {
  const unreachable = error instanceof ApiError && error.status === NO_REPLY;
  const traceId = error instanceof ApiError ? error.traceId : undefined;
  return {
    icon: unreachable ? WifiOff : ServerCrash,
    text: unreachable ? m.unreachable : m.failed,
    reference: traceId && m.reference(traceId),
  };
}

/** Clears what failed and loads the page again, so a press of Try again really tries again. */
function useTryAgain(reset: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();
  return async () => {
    queryClient.removeQueries({ predicate: (query) => query.state.status === "error" });
    await router.invalidate();
    reset();
  };
}

function TryAgain({ reset }: { reset: () => void }) {
  const tryAgain = useTryAgain(reset);
  return (
    <LoadingButton icon={RotateCw} onPress={tryAgain}>
      {m.tryAgain}
    </LoadingButton>
  );
}

function GoToToday() {
  return (
    <Link to="/" className={`${buttonVariants({ variant: "primary" })} group`}>
      {m.notFound.home}
      <ArrowRight
        aria-hidden
        size={18}
        className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/** Inside the console: an address or record that isn't there. */
export function NotFoundPage() {
  return (
    <PageLayout>
      <ProblemCard
        level={1}
        tone="watch"
        icon={MapPinOff}
        title={m.notFound.title}
        body={m.notFound.body}
        action={<GoToToday />}
      />
    </PageLayout>
  );
}

/** Inside the console: a page that didn't open. */
export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const { icon, text, reference } = problemOf(error);
  return (
    <PageLayout>
      <ProblemCard
        level={1}
        tone="bad"
        icon={icon}
        title={text.title}
        body={reference ? `${text.body} ${reference}` : text.body}
        action={<TryAgain reset={reset} />}
      />
    </PageLayout>
  );
}

/** Before the console opens (signed out, or the API didn't answer): the entry page's stage. */
export function EntryNotFoundPage() {
  return (
    <EntryPage title={m.notFound.title}>
      <p className="-mt-3 text-muted text-pretty">{m.notFound.body}</p>
      <GoToToday />
    </EntryPage>
  );
}

export function EntryErrorPage({ error, reset }: ErrorComponentProps) {
  const { text, reference } = problemOf(error);
  return (
    <EntryPage title={text.title}>
      <p className="-mt-3 text-muted text-pretty">
        {text.body} {reference}
      </p>
      <TryAgain reset={reset} />
    </EntryPage>
  );
}
