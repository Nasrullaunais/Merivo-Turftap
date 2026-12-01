import { createFileRoute, redirect } from "@tanstack/react-router";

import { EntryPage } from "../components/EntryPage";
import { SignIn } from "../features/sign-in/SignIn";
import { isSignedIn } from "../lib/auth/session";
import m from "../i18n/en/signIn";

export const Route = createFileRoute("/sign-in")({
  beforeLoad: () => {
    if (isSignedIn()) throw redirect({ to: "/" });
  },
  component: SignInPage,
});

function SignInPage() {
  return (
    <EntryPage title={m.title}>
      <SignIn />
    </EntryPage>
  );
}
