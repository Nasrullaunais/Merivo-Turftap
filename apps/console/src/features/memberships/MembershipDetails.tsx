import type { Membership } from "@turftap/contract/client";
import { BadgeCheck, CalendarRange, MapPin, Phone } from "lucide-react";

import { MembershipDaysBar } from "../../components/MembershipDaysBar";
import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "../../components/membershipLook";
import { MoneyLine } from "../../components/MoneyLine";
import { RecordHistory } from "../../components/RecordHistory";
import { StatePill } from "../../components/StatePill";
import { TopicTile } from "../../components/TopicTile";
import m from "../../i18n/en/memberships";

type Props = {
  membership: Membership;
  venueName: string | undefined;
  timeZone: string;
  today: string | undefined;
};

/** MEM-02, HIS-02: one membership's plan, dates and money, then what happened to it. */
export function MembershipDetails({ membership, venueName, timeZone, today }: Props) {
  const { status } = membership;
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-2xl border border-[var(--tt-line)] p-3">
        <div className="flex items-center gap-3">
          <TopicTile hue="membership" icon={BadgeCheck} size={40} className="rounded-xl" />
          <div className="grid min-w-0 flex-1">
            <span className="truncate font-semibold">{membership.planName}</span>
            <span className="inline-flex items-center gap-1.5 text-sm text-muted tabular-nums">
              <CalendarRange aria-hidden size={14} />
              {m.range(membership.startsOn, membership.endsOn)}
            </span>
          </div>
          <StatePill
            key={status}
            className="animate-tt-pop"
            tone={MEMBERSHIP_TONES[status]}
            icon={MEMBERSHIP_ICONS[status]}
            label={m.states[status]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Phone aria-hidden size={14} />
            {membership.customerPhone}
          </span>
          {venueName && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden size={14} />
              {venueName}
            </span>
          )}
        </div>
        {status === "ACTIVE" && today && (
          <MembershipDaysBar
            startsOn={membership.startsOn}
            endsOn={membership.endsOn}
            today={today}
            index={0}
          />
        )}
        <MoneyLine {...membership} labels={m} />
      </div>
      <RecordHistory
        record={{ type: "membership", id: membership.id }}
        timeZone={timeZone}
        defaultOpen
      />
    </div>
  );
}
