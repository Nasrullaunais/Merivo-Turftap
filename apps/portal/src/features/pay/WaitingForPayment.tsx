import type { Booking } from "@turftap/contract/client";
import { formatMoney, onVenueClock } from "@turftap/ui";
import type { ReactNode } from "react";

import { Journey } from "../../components/Journey";
import { PageBand } from "../../components/PageBand";
import type { Offer } from "../../components/sportLook";
import m from "../../i18n/en/booking";
import slots from "../../i18n/en/slots";
import { Countdown } from "./Countdown";
import { PaySteps } from "./PaySteps";
import type { PaysFor } from "./useSendReceipt";

type Payable = Pick<Booking, "expiresAt" | "createdAt" | "price" | "amountDue" | "bankAccount">;

type Props = {
  offers: Offer[];
  payable: Payable;
  paysFor: PaysFor;
  leftMs: number;
  venue: { phone: string; timeZone: string };
  ticket: ReactNode;
};

/** PAY-01, PAY-02: how much and by when on the band, then the two steps, with the ticket beside them. */
export function WaitingForPayment({ offers, payable, paysFor, leftMs, venue, ticket }: Props) {
  const expiresAt = payable.expiresAt ?? payable.createdAt;
  const totalMs = Date.parse(expiresAt) - Date.parse(payable.createdAt);
  const by = m.pay.by(
    slots.clock(expiresAt, venue.timeZone),
    slots.shortDate(onVenueClock(expiresAt, venue.timeZone).date),
  );
  return (
    <>
      <PageBand offers={offers} alternate title={m.pay.title(formatMoney(payable.amountDue))}>
        <Countdown leftMs={leftMs} totalMs={totalMs} by={by} />
      </PageBand>
      <div className="tt-sheet">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-8 pb-24 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
          <div className="grid min-w-0 gap-6">
            <div
              className="tt-arrive px-1"
              style={{ "--tt-arrive-delay": "60ms" } as React.CSSProperties}
            >
              <Journey online at={1} what={"bookingId" in paysFor ? "booking" : "membership"} />
            </div>
            <PaySteps payable={payable} paysFor={paysFor} venuePhone={venue.phone} />
          </div>
          <aside className="animate-tt-card-in [animation-delay:420ms] lg:sticky lg:top-24">
            {ticket}
          </aside>
        </div>
      </div>
    </>
  );
}
