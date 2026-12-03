import type { Money } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { TONE_CLASS } from "./look";

type Amounts = { price: Money; paid: Money; balance: Money };
type Props = Amounts & { labels: Record<keyof Amounts, string> & { overpaid?: string } };

/**
 * Price, Paid and Balance side by side; a Balance still owed is amber, and changes pop. Below
 * zero, after a move to a cheaper time, it reads as what was paid too much (BKG-11).
 */
export function MoneyLine({ price, paid, balance, labels }: Props) {
  const balanceTone = balance.amount !== 0 ? `${TONE_CLASS.watch} tt-tone-text` : "";
  const last: [string, Money] =
    balance.amount < 0 && labels.overpaid
      ? [labels.overpaid, { ...balance, amount: -balance.amount }]
      : [labels.balance, balance];
  const amounts = [
    [labels.price, price, ""],
    [labels.paid, paid, ""],
    [...last, balanceTone],
  ] as const;
  return (
    <dl className="grid grid-cols-3 gap-2 border-t border-[var(--tt-line)] pt-3">
      {amounts.map(([label, money, tone]) => (
        <div key={label} className="grid gap-0.5">
          <dt className="text-xs text-muted">{label}</dt>
          <dd
            key={money.amount}
            className={`animate-tt-pop text-base font-semibold tabular-nums sm:text-lg ${tone}`}
          >
            {formatMoney(money)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
