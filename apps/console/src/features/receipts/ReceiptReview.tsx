import { Alert, Button } from "@heroui/react";
import type { MyTenant, PaymentStatus } from "@turftap/contract";
import { ApiError } from "@turftap/ui";
import { ArrowLeft, CircleCheck, CircleX } from "lucide-react";

import { SkeletonRows } from "../../components/SkeletonRows";
import { StatePill } from "../../components/StatePill";
import m from "../../i18n/en/receipts";
import { can } from "../../lib/tenant/activeTenant";
import { ReceiptCheck } from "./ReceiptCheck";
import { useCheckReceipt, useReceipt } from "./useReceiptChecks";

type Props = {
  paymentId: number;
  tenant: MyTenant | undefined;
  onBack: () => void;
  /** After an accept or reject, so whoever opened it can show the result. */
  onDecided: () => void;
};

/**
 * PAY-04, PAY-05: one receipt opened from where it was found, such as a booking on the calendar.
 * A waiting one can be decided; a decided one shows what was decided.
 */
export function ReceiptReview({ paymentId, tenant, onBack, onDecided }: Props) {
  const { data: payment } = useReceipt(paymentId);
  const check = useCheckReceipt();
  const isWaiting = payment?.status === "PENDING_CHECK";

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="tertiary" size="sm" className="-ms-2" onPress={onBack}>
          <ArrowLeft aria-hidden size={16} />
          {m.backToBooking}
        </Button>
        {payment && payment.status !== "PENDING_CHECK" && <DecidedPill status={payment.status} />}
      </div>
      {check.error instanceof ApiError && (
        <Alert status="danger" role="alert" className="animate-tt-rise">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{check.error.message}</Alert.Title>
          </Alert.Content>
        </Alert>
      )}
      {payment?.status === "REJECTED" && payment.rejectReason && (
        <p className="grid animate-tt-rise gap-0.5 text-sm">
          <span className="text-xs text-muted">{m.rejectReason}</span>
          {payment.rejectReason}
        </p>
      )}
      {payment ? (
        <ReceiptCheck
          payment={payment}
          deciding={check.isPending ? decidingOf(check.variables.body.status) : undefined}
          onDecide={
            isWaiting && can(tenant, "payments:update")
              ? (status, rejectReason) =>
                  check.mutate(
                    { path: { id: payment.id }, body: { status, rejectReason } },
                    { onSuccess: onDecided },
                  )
              : undefined
          }
        />
      ) : (
        <SkeletonRows label={m.loading} rows={3} />
      )}
    </div>
  );
}

const decidingOf = (status: PaymentStatus) => (status === "PENDING_CHECK" ? undefined : status);

/** Someone already decided it, here or elsewhere, so there is nothing left to choose. */
function DecidedPill({ status }: { status: Exclude<PaymentStatus, "PENDING_CHECK"> }) {
  const accepted = status === "ACCEPTED";
  return (
    <StatePill
      className="animate-tt-pop"
      tone={accepted ? "good" : "bad"}
      icon={accepted ? CircleCheck : CircleX}
      label={m.decided[status]}
    />
  );
}
