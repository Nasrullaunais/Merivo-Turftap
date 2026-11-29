import type { Money } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { TONE_CLASS } from "./look";

type Amounts = { price: Money; paid: Money; balance: Money };
type Props = Amounts & { labels: Record<keyof Amounts, string> };

/** Price, Paid and Balance side by side; a Balance still owed is amber, and changes pop. */
export function MoneyLine({ price, paid, balance, labels }: Props) {
  const balanceTone = balance.amount > 0 ? `${TONE_CLASS.watch} tt-tone-text` : "";
  const amounts = [
    [labels.price, price, ""],
    [labels.paid, paid, ""],
    [labels.balance, balance, balanceTone],
  ] as const;
  return (
    <dl className="grid grid-cols-3 gap-2 border-t border-[var(--tt-line)] pt-3">
      {amounts.map(([label, money, tone]) => (
        <div key={label} className="grid gap-0.5">
          <dt className="text-xs text-muted">{label}</dt>
          <dd
            key={money.amount}
            className={`animate-tt-pop text-lg font-semibold tabular-nums ${tone}`}
          >
            {formatMoney(money)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
