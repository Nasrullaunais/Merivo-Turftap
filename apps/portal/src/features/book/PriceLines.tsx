import type { Money } from "@turftap/contract";
import { formatMoney } from "@turftap/ui";
import { Store, Wallet } from "lucide-react";

import m from "../../i18n/en/booking";

type Props = { price: Money; due: Money; advancePercent: number };

/** BKG-02: the price as one bar on cobalt, split into what is paid now and what at the venue. */
export function PriceLines({ price, due, advancePercent }: Props) {
  const atVenue = { amount: price.amount - due.amount, currency: price.currency };
  const nowShare = price.amount ? (due.amount / price.amount) * 100 : 0;
  const percent = due.amount === price.amount ? 100 : advancePercent;
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">
          {m.confirm.price}
        </span>
        <span className="tt-display animate-tt-fade text-5xl sm:text-6xl">
          {formatMoney(price)}
        </span>
      </div>

      <div
        role="img"
        aria-label={m.confirm.split(formatMoney(due), formatMoney(atVenue))}
        className="flex h-8 gap-1.5"
      >
        {due.amount > 0 && (
          <span
            className="grid origin-left animate-tt-grow place-items-center rounded-full bg-volt text-xs font-bold text-cobalt [animation-delay:200ms]"
            style={{ width: `${nowShare}%` }}
          >
            {m.confirm.share(percent)}
          </span>
        )}
        {atVenue.amount > 0 && (
          <span
            className={`grid flex-1 origin-right animate-tt-grow place-items-center rounded-full [animation-delay:320ms] ${due.amount ? "bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.1)_0_6px,rgb(255_255_255/0.2)_6px_12px)]" : "bg-[var(--tt-tone-good)] text-white"}`}
          >
            {!due.amount && <Store size={16} aria-hidden />}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3">
        {due.amount > 0 && (
          <Part
            icon={<Wallet size={15} aria-hidden />}
            label={m.confirm.payNow}
            amount={formatMoney(due)}
            strong
          />
        )}
        {atVenue.amount > 0 && (
          <Part
            icon={<Store size={15} aria-hidden />}
            label={m.confirm.atVenueLater}
            amount={formatMoney(atVenue)}
            strong={due.amount === 0}
            end={due.amount > 0}
          />
        )}
      </dl>
    </div>
  );
}

type PartProps = {
  icon: React.ReactNode;
  label: string;
  amount: string;
  /** The part the customer acts on stands out; the other stays quiet. */
  strong: boolean;
  end?: boolean;
};

function Part({ icon, label, amount, strong, end = false }: PartProps) {
  return (
    <div className={`grid gap-1 ${end ? "justify-items-end text-right" : ""}`}>
      <dt
        className={`flex items-center gap-1.5 text-xs font-semibold ${strong ? "text-volt" : "text-white/70"}`}
      >
        {icon}
        {label}
      </dt>
      <dd className={`tt-display ${strong ? "text-3xl text-white" : "text-2xl text-white/70"}`}>
        {amount}
      </dd>
    </div>
  );
}
