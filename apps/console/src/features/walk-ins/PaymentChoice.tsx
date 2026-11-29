import { WALK_IN_PAYMENTS, type WalkInPayment } from "@turftap/contract";
import type { Money } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { Banknote, Clock } from "lucide-react";

import { ChoicePills } from "../../components/Pills";
import m from "../../i18n/en/walkIns";

const PAYMENT_ICONS = { CASH: Banknote, PAY_LATER: Clock };

type Props = {
  payment: WalkInPayment;
  onChange: (payment: WalkInPayment) => void;
  price: Money | undefined;
  className?: string;
  /** For a step whose heading already says "Payment". */
  hideLabel?: boolean;
};

/** BKG-04: Paid in cash leaves nothing to pay; Pay later leaves the full price as the Balance. */
export function PaymentChoice({ payment, onChange, price, className = "", hideLabel }: Props) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <ChoicePills
        name="payment"
        label={m.paymentLabel}
        hideLabel={hideLabel}
        value={payment}
        onChange={onChange}
        choices={WALK_IN_PAYMENTS.map((value) => ({
          value,
          label: m.payments[value],
          icon: PAYMENT_ICONS[value],
        }))}
      />
      {price && (
        <p className="grid sm:justify-items-end">
          <span className="text-xs text-muted">{m.balance}</span>
          <span
            key={`${payment}-${price.amount}`}
            className="animate-tt-pop font-semibold tabular-nums"
          >
            {formatMoney(payment === "CASH" ? { ...price, amount: 0 } : price)}
          </span>
        </p>
      )}
    </div>
  );
}
