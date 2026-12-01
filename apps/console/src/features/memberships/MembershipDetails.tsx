import { Button, Form } from "@heroui/react";
import { phoneShown } from "@turftap/contract";
import type { Membership } from "@turftap/contract/client";
import { ApiError, lkr, rupeesOf } from "@turftap/ui";
import { Banknote, CalendarRange, MapPin, Phone, RefreshCw } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { DaysRing } from "../../components/DaysRing";
import { LoadingButton } from "../../components/LoadingButton";
import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "../../components/membershipLook";
import { MoneyLine } from "../../components/MoneyLine";
import { PriceField } from "../../components/PriceField";
import { RecordHistory } from "../../components/RecordHistory";
import { StatePill } from "../../components/StatePill";
import m from "../../i18n/en/memberships";
import { useTakeCash } from "../../lib/payments/useTakeCash";

type Props = {
  membership: Membership;
  venueName: string | undefined;
  timeZone: string;
  today: string | undefined;
  canTakeCash: boolean;
  /** Take cash already unfolded when the window opens, as from Today. */
  ready?: "cash";
  /** MEM-04: sell the same plan again to the same customer. */
  onRenew?: () => void;
};

/** MEM-02, PAY-08, HIS-02: one membership's plan, dates and money, then what happened to it. */
export function MembershipDetails({
  membership,
  venueName,
  timeZone,
  today,
  canTakeCash,
  ready,
  onRenew,
}: Props) {
  const { status } = membership;
  const [isTakingCash, setTakingCash] = useState(ready === "cash");
  const owes = canTakeCash && status === "ACTIVE" && membership.balance.amount > 0;
  const root = useRef<HTMLDivElement>(null);
  // The folded form held the focus; keep it in the window so Escape still closes it.
  const paid = () => {
    setTakingCash(false);
    root.current?.focus();
  };
  return (
    <div ref={root} tabIndex={-1} className="grid gap-5 outline-none">
      <div className="relative isolate grid gap-3 overflow-hidden rounded-2xl border border-[var(--tt-line)] tt-glow tt-hue-membership p-4">
        <div className="flex items-center gap-4">
          <DaysRing membership={membership} today={today} />
          <div className="grid min-w-0 flex-1">
            <span className="truncate font-semibold">{membership.planName}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-muted tabular-nums">
              <CalendarRange aria-hidden size={14} />
              {m.range(membership.startsOn, membership.endsOn)}
            </span>
          </div>
          <StatePill
            key={status}
            className="animate-tt-pop"
            tone={MEMBERSHIP_TONES[status]}
            icon={MEMBERSHIP_ICONS[status]}
            label={m.states[status]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Phone aria-hidden size={14} />
            {phoneShown(membership.customerPhone)}
          </span>
          {venueName && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden size={14} />
              {venueName}
            </span>
          )}
        </div>
        <MoneyLine {...membership} labels={m} />
      </div>
      {owes && (
        <div className="grid">
          <Button
            variant={isTakingCash ? "primary" : "secondary"}
            aria-expanded={isTakingCash}
            onPress={() => setTakingCash((open) => !open)}
            className="justify-self-start"
          >
            <Banknote aria-hidden size={16} />
            {m.takeCash}
          </Button>
          <Collapse isOpen={isTakingCash}>
            <CashForm key={membership.balance.amount} membership={membership} onDone={paid} />
          </Collapse>
        </div>
      )}
      {onRenew && (
        <Button variant="secondary" onPress={onRenew} className="group justify-self-start">
          <RefreshCw
            aria-hidden
            size={16}
            className="transition-transform duration-(--tt-dur-3) group-hover:rotate-180"
          />
          {m.renew}
        </Button>
      )}
      <RecordHistory
        record={{ type: "membership", id: membership.id }}
        timeZone={timeZone}
        defaultOpen
      />
    </div>
  );
}

/** PAY-08: any amount up to the Balance; it starts as the whole Balance. */
function CashForm({ membership, onDone }: { membership: Membership; onDone: () => void }) {
  const cash = useTakeCash(membership.id, onDone);
  const [rupees, setRupees] = useState(String(rupeesOf(membership.balance)));
  const refused = cash.error instanceof ApiError ? cash.error : undefined;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    cash.take({ ...lkr(Number(rupees)), currency: membership.balance.currency });
  };

  return (
    <Form className="grid gap-4 pt-4" onSubmit={submit}>
      <div className="w-48">
        <PriceField label={m.amountLabel} value={rupees} onChange={setRupees} />
      </div>
      {refused && (
        <p role="alert" className="animate-tt-rise text-sm text-danger">
          {refused.message}
        </p>
      )}
      <LoadingButton
        type="submit"
        icon={Banknote}
        isPending={cash.isPending}
        className="justify-self-start"
      >
        {m.recordCash}
      </LoadingButton>
    </Form>
  );
}
