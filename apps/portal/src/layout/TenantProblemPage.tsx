import { CalendarOff, MapPinOff, RotateCw, WifiOff } from "lucide-react";

import type { Tone } from "../components/look";
import type { RelicKind } from "../components/relicLook";
import { StatusPage } from "../components/StatusPage";
import m from "../i18n/en/shell";
import type { TenantProblem } from "../lib/tenant/tenantProblem";
import { tenantSlugFrom } from "../lib/tenant/tenantSlug";

const LOOK = {
  notFound: { tone: "off", icon: MapPinOff, text: m.notFound, relics: ["cone", "football"] },
  notAvailable: {
    tone: "watch",
    icon: CalendarOff,
    text: m.notAvailable,
    relics: ["stopwatch", "cone"],
  },
  failed: { tone: "bad", icon: WifiOff, text: m.failed, relics: ["football", "stopwatch"] },
} satisfies Record<
  TenantProblem,
  { tone: Tone; icon: unknown; text: unknown; relics: [RelicKind, RelicKind] }
>;

type Props = { problem: TenantProblem; onRetry: () => void; retrying: boolean };

/** POR-01, PLA-03: an unknown address, a tenant that is off, or no connection. */
export function TenantProblemPage({ problem, onRetry, retrying }: Props) {
  const { tone, icon, text, relics } = LOOK[problem];
  return (
    <StatusPage
      tone={tone}
      icon={icon}
      title={text.title}
      body={text.body}
      address={m.address(tenantSlugFrom(window.location))}
      footer={m.poweredBy}
      relics={relics}
      action={
        problem === "failed" && (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="tt-volt-button tt-volt-arrive text-lg"
            style={{ "--tt-arrive-delay": "680ms" } as React.CSSProperties}
          >
            <RotateCw size={18} aria-hidden className={retrying ? "animate-spin" : ""} />
            {m.failed.retry}
          </button>
        )
      }
    />
  );
}
