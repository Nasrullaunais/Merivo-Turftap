import { type Money, phoneShown } from "@turftap/contract";
import type { BankAccount } from "@turftap/contract/client";
import { formatMoney, rupeesOf } from "@turftap/ui";
import { Copy, Nfc, Phone } from "lucide-react";

import m from "../../i18n/en/booking";
import { CopyRow } from "./CopyRow";

type Props = {
  amount: Money;
  bankAccount: BankAccount | null;
  venuePhone: string;
  onCopied: () => void;
};

/** PAY-01: how much, then where to, drawn as a cobalt bank card. Every line copies with one tap. */
export function BankDetails({ amount, bankAccount, venuePhone, onCopied }: Props) {
  if (!bankAccount) {
    return (
      <p className="tt-tone-watch flex items-start gap-3 rounded-2xl bg-[color-mix(in_oklab,var(--tt-tone)_12%,var(--tt-panel))] p-4 text-sm text-pretty">
        <Phone size={18} aria-hidden className="tt-tone-text mt-0.5 shrink-0" />
        {m.pay.noBankAccount(phoneShown(venuePhone))}
      </p>
    );
  }
  return (
    <div className="grid gap-3">
      <p className="flex items-center gap-1.5 text-sm font-medium text-muted">
        <Copy size={14} aria-hidden />
        {m.pay.tapToCopy}
      </p>
      <CopyRow
        label={m.pay.amount}
        value={formatMoney(amount)}
        copyText={String(rupeesOf(amount))}
        onCopied={onCopied}
        className="bg-[color-mix(in_oklab,var(--accent)_8%,var(--tt-panel))] !px-4 !py-3"
        valueClassName="tt-display text-4xl text-cobalt"
      />
      <div className="tt-bank-card grid animate-tt-card-in gap-2 p-3 [animation-delay:260ms] sm:p-4">
        <div className="flex items-center justify-between px-3 pt-2" aria-hidden>
          <span className="tt-chip" />
          <Nfc size={26} className="text-white/50" />
        </div>
        <CopyRow
          onCard
          label={m.pay.bank}
          value={bankAccount.bankName}
          onCopied={onCopied}
          valueClassName="tt-display text-[1.75rem]"
        />
        <CopyRow
          onCard
          label={m.pay.accountNumber}
          value={bankAccount.accountNumber}
          copyText={bankAccount.accountNumber.replace(/[\s-]/g, "")}
          onCopied={onCopied}
          valueClassName="tt-display text-[2rem] tracking-[0.1em] sm:text-4xl"
          className="py-3"
        />
        <div className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto]">
          <CopyRow
            onCard
            label={m.pay.accountName}
            value={bankAccount.accountName}
            onCopied={onCopied}
          />
          {bankAccount.branch && (
            <CopyRow onCard label={m.pay.branch} value={bankAccount.branch} onCopied={onCopied} />
          )}
        </div>
      </div>
    </div>
  );
}
