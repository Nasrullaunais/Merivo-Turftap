import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { getMeOptions } from "@turftap/contract/client/react-query";
import { ApiError } from "@turftap/ui";
import { useState } from "react";

import { signInForTesting } from "../../lib/auth/session";
import { entryTransition } from "../../lib/motion/entryTransition";
import { startPath } from "../../lib/tenant/activeTenant";

const UNAUTHORIZED = 401;

/** Why the last try didn't get in. Other API errors are already shown as a toast. */
export type SignInProblem = "refused" | "unreachable";

/**
 * Signs in with a number and goes straight to where that person starts, so the move animates.
 * `signingIn` is that number while the console is on its way.
 */
export function useTestSignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [signingIn, setSigningIn] = useState<string>();
  const [problem, setProblem] = useState<SignInProblem>();

  const signIn = async (phone: string) => {
    setSigningIn(phone);
    setProblem(undefined);
    signInForTesting(phone);
    try {
      const me = (await queryClient.fetchQuery(getMeOptions())).data;
      const to = startPath(me);
      await navigate({ to, viewTransition: entryTransition(to === "/" ? "tt-arrive" : "tt-step") });
    } catch (error) {
      if (!(error instanceof ApiError)) setProblem("unreachable");
      else if (error.status === UNAUTHORIZED) setProblem("refused");
    } finally {
      setSigningIn(undefined);
    }
  };
  return { signIn, signingIn, problem };
}
