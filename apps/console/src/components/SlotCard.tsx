import type { Money, Resource } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { TYPE_ICONS } from "../../components/resourceLook";
import { SkeletonLine } from "../../components/SkeletonRows";
import { TopicTile } from "../../components/TopicTile";
import m from "../../i18n/en/walkIns";

type Props = {
  resource: Resource;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  /** Missing while the quote loads. */
  price: Money | undefined;
};

/** What is being booked: the resource, its time on the venue's clock and the price. */
export function SlotCard({ resource, startsAt, endsAt, timeZone, price }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[var(--tt-line)] p-3">
      <TopicTile hue="place" icon={TYPE_ICONS[resource.type]} size={40} className="rounded-xl" />
      <div className="grid min-w-0 flex-1">
        <span className="truncate font-semibold">{resource.name}</span>
        <span className="text-sm text-muted tabular-nums">
          {m.when(startsAt, endsAt, timeZone)}
        </span>
      </div>
      <div className="grid justify-items-end">
        <span className="text-xs text-muted">{m.price}</span>
        {price ? (
          <span key={price.amount} className="animate-tt-pop text-lg font-semibold tabular-nums">
            {formatMoney(price)}
          </span>
        ) : (
          <SkeletonLine label={m.loading} className="h-6 w-24" />
        )}
      </div>
    </div>
  );
}
