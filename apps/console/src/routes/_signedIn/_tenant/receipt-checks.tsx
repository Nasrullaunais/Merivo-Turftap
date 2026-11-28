import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";

import { BackLink } from "../../../components/BackLink";
import { FormModal } from "../../../components/FormModal";
import { SIDE_BY_SIDE, useMediaQuery } from "../../../components/useMediaQuery";
import { canOpen } from "../../../config/routePermissions";
import { BookingById } from "../../../features/bookings/BookingById";
import { ReceiptQueue } from "../../../features/receipts/ReceiptQueue";
import m from "../../../i18n/en/receipts";
import { PageLayout } from "../../../layout/PageLayout";

type Search = { receipt?: number };

export const Route = createFileRoute("/_signedIn/_tenant/receipt-checks")({
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/receipt-checks")) throw redirect({ to: "/" });
  },
  validateSearch: (search: Record<string, unknown>): Search => {
    const receipt = Number(search.receipt);
    return Number.isInteger(receipt) && receipt > 0 ? { receipt } : {};
  },
  component: ReceiptChecksPage,
});

function ReceiptChecksPage() {
  const { tenant } = Route.useRouteContext();
  const { receipt: openId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const sideBySide = useMediaQuery(SIDE_BY_SIDE);
  const pushedFromList = useRef(false);
  const [earlierId, setEarlierId] = useState<number>();
  const [isOpen, setOpen] = useState(false);
  const openEarlier = (bookingId: number) => {
    setEarlierId(bookingId);
    setOpen(true);
  };

  // On a phone a receipt is a step forward, so the phone's own back gesture returns to the list.
  const openReceipt = (id: number) => {
    pushedFromList.current = !sideBySide;
    void navigate({ search: { receipt: id }, replace: sideBySide });
  };
  const closeReceipt = () => {
    if (pushedFromList.current) router.history.back();
    else void navigate({ search: {}, replace: true });
    pushedFromList.current = false;
  };

  return (
    <PageLayout
      title={m.title}
      back={
        !sideBySide &&
        openId !== undefined && (
          <BackLink
            label={m.backToList}
            to="."
            search={{}}
            onClick={(event) => {
              event.preventDefault();
              closeReceipt();
            }}
          />
        )
      }
    >
      <ReceiptQueue
        tenant={tenant}
        openId={openId}
        sideBySide={sideBySide}
        onOpen={openReceipt}
        onClose={closeReceipt}
        onOpenBooking={openEarlier}
      />
      <FormModal
        isOpen={isOpen}
        onOpenChange={setOpen}
        hue="booking"
        icon={CalendarDays}
        title={m.earlierBooking}
        size="lg"
      >
        {earlierId !== undefined && (
          <BookingById key={earlierId} bookingId={earlierId} tenant={tenant} />
        )}
      </FormModal>
    </PageLayout>
  );
}
