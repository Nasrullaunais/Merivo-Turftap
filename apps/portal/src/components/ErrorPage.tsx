import { useQueryClient } from "@tanstack/react-query";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { ApiError, PlainLoadingButton } from "@turftap/ui";
import { RotateCw } from "lucide-react";

import m from "../i18n/en/shell";
import { PageBand } from "./PageBand";

const NO_REPLY = 0;
const delay = (ms: number) => ({ "--tt-arrive-delay": `${ms}ms` }) as React.CSSProperties;

/** A page that didn't open: what happened, and Try again in volt. Never the raw error. */
export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const text = error instanceof ApiError && error.status === NO_REPLY ? m.failed : m.pageFailed;
  const tryAgain = async () => {
    queryClient.removeQueries({ predicate: (query) => query.state.status === "error" });
    await router.invalidate();
    reset();
  };
  return (
    <>
      <PageBand offers={[]} title={<span className="uppercase">{text.title}</span>}>
        <p className="w-full max-w-md text-lg text-pretty">{text.body}</p>
        <PlainLoadingButton
          icon={RotateCw}
          onPress={tryAgain}
          className="tt-volt-button tt-volt-arrive mt-3"
          style={delay(520)}
        >
          {m.failed.retry}
        </PlainLoadingButton>
      </PageBand>
      <div className="tt-sheet h-20" />
    </>
  );
}
