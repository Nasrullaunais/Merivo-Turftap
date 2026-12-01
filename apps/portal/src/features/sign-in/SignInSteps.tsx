import { Spinner } from "@heroui/react";
import { CloudOff, RotateCw } from "lucide-react";
import { useEffect, useEffectEvent } from "react";

import m from "../../i18n/en/signIn";
import { useSignedIn } from "../../lib/auth/useSignedIn";
import { useMyCustomer } from "../../lib/customer/useMyCustomer";
import { NameStep } from "./NameStep";
import { PhoneStep } from "./PhoneStep";
import { StepCard } from "./StepCard";
import { useMe } from "./useMe";

/**
 * POR-03: phone first, then the name only if this tenant doesn't know the phone yet. Someone who
 * booked through the Assistant already has a record, so they go straight back.
 */
export function SignInSteps({ onDone }: { onDone: () => void }) {
  const signedIn = useSignedIn();
  const mine = useMyCustomer({ enabled: signedIn });
  const me = useMe({ enabled: signedIn });
  const done = signedIn && !!mine.data;
  const finish = useEffectEvent(onDone);

  useEffect(() => {
    if (done) finish();
  }, [done]);

  if (!signedIn) return <PhoneStep key="phone" />;
  if (mine.isError || me.isError) {
    const retry = () => void Promise.all([mine.refetch(), me.refetch()]);
    const busy = mine.isFetching || me.isFetching;
    return (
      <StepCard icon={CloudOff} title={m.failed.title} body={m.failed.body}>
        <button
          type="button"
          onClick={retry}
          disabled={busy}
          className="tt-volt-button w-full text-lg"
        >
          {m.failed.retry}
          {busy ? <Spinner color="current" size="sm" /> : <RotateCw size={18} aria-hidden />}
        </button>
      </StepCard>
    );
  }
  if (mine.data === null && me.data) {
    return <NameStep key="name" phone={me.data.phone} knownName={me.data.name} />;
  }
  return (
    <p
      role="status"
      className="flex min-h-64 animate-tt-fade flex-col items-center justify-center gap-4 text-white/85"
    >
      <Spinner size="lg" color="current" className="text-volt" />
      <span className="font-semibold">{m.checking}</span>
    </p>
  );
}
