import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { entryTransition } from "../motion/entryTransition";
import { signOut } from "./session";

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return () => {
    signOut();
    // Cleared once the shell has gone, so its live queries don't refetch without a sign-in.
    void navigate({ to: "/sign-in", viewTransition: entryTransition("tt-leave") }).then(() =>
      queryClient.clear(),
    );
  };
}
