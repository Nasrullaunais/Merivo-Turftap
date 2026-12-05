import type { Booking } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { Store } from "lucide-react";
import { type ReactNode, useState } from "react";

import m from "../../i18n/en/booking";
import { BankDetails } from "./BankDetails";
import { ReceiptPicker } from "./ReceiptPicker";
import { type PaysFor, useSendReceipt } from "./useSendReceipt";

/** The parts of a booking or a membership that say what to pay and where. */
type Payable = Pick<Booking, "price" | "amountDue" | "bankAccount">;

type Props = { payable: Payable; paysFor: PaysFor; venuePhone: string };

/**
 * PAY-01, PAY-02: where to send the money, then the receipt, in that order. The transfer is in
 * focus first; once something is copied or a receipt picked, the receipt is.
 */
export function PaySteps({ payable, paysFor, venuePhone }: Props) {
  const send = useSendReceipt(paysFor);
  const [focus, setFocus] = useState<1 | 2>(1);
  const atVenue = { ...payable.price, amount: payable.price.amount - payable.amountDue.amount };

  return (
    <div className="grid gap-5">
      <Step number={1} title={m.pay.transferStep} focus={focus === 1} delayMs={140}>
        <BankDetails
          amount={payable.amountDue}
          bankAccount={payable.bankAccount}
          venuePhone={venuePhone}
          onCopied={() => setFocus(2)}
        />
        {atVenue.amount > 0 && (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Store size={16} aria-hidden className="shrink-0" />
            {m.pay.restAtVenue(formatMoney(atVenue))}
          </p>
        )}
      </Step>
      <Step number={2} title={m.pay.receiptStep} focus={focus === 2} delayMs={280}>
        <ReceiptPicker
          sending={send.isPending}
          onSend={(file) => send.mutateAsync(file)}
          onPicked={() => setFocus(2)}
        />
      </Step>
    </div>
  );
}

type StepProps = {
  number: number;
  title: string;
  focus: boolean;
  delayMs: number;
  children: ReactNode;
};

/** A numbered step. The one in focus has a solid number and stands forward; the other waits outlined. */
function Step({ number, title, focus, delayMs, children }: StepProps) {
  return (
    <section
      data-focus={focus}
      className="tt-arrive grid gap-5 rounded-[2rem] bg-[var(--tt-panel)] p-5 shadow-[var(--tt-shadow-card)] ring-1 ring-[var(--tt-line)] transition-[box-shadow] duration-500 ease-[var(--tt-ease)] data-[focus=true]:shadow-[0_0_0_2px_color-mix(in_oklab,var(--accent)_45%,transparent),var(--tt-shadow-raised)] sm:p-7"
      style={{ "--tt-arrive-delay": `${delayMs}ms` } as React.CSSProperties}
    >
      <h2 className="flex items-center gap-4">
        <span
          aria-hidden
          className={`tt-display text-7xl transition-[color,-webkit-text-stroke-color] duration-500 [-webkit-text-stroke:2px_var(--tt-cobalt)] ${focus ? "text-cobalt" : "text-transparent"}`}
        >
          {number}
        </span>
        <span className="tt-display text-[2.1rem] text-cobalt sm:text-4xl">{title}</span>
      </h2>
      {children}
    </section>
  );
}
