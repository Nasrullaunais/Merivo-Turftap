import { Spinner } from "@heroui/react";
import type { MyTenant } from "@turftap/contract";
import { ArrowRight, Pause } from "lucide-react";

import { HUE_CLASS, sweepIndex } from "../../components/look";
import { ROLE_ICONS } from "../../components/roleLook";
import { TenantMark } from "../../components/TenantMark";
import m from "../../i18n/en/tenants";
import { TENANT_MARK_NAME } from "../../lib/motion/entryTransition";
import { useOpenTenant } from "../../lib/tenant/useOpenTenant";

const MARK_SIZE = 52;

type Props = {
  tenants: MyTenant[];
  /** The tenant this tab already works in, when the person came to switch. */
  openNowId?: number;
};

/** SIG-02: each tenant as a card with its own mark; one press opens it. */
export function TenantPicker({ tenants, openNowId }: Props) {
  const { open, opening } = useOpenTenant();

  return (
    <ul aria-label={m.pickLabel} className="grid grid-cols-2 gap-3">
      {tenants.map((tenant, index) => {
        const RoleIcon = ROLE_ICONS[tenant.role];
        const isOpening = opening === tenant.id;
        return (
          <li
            key={tenant.id}
            style={sweepIndex(index)}
            className="animate-tt-card-in [animation-delay:calc(240ms+var(--i)*60ms)]"
          >
            <button
              type="button"
              onClick={() => open(tenant.id)}
              disabled={opening !== undefined}
              className={`group relative flex h-full w-full cursor-pointer flex-col items-start gap-3 rounded-2xl border bg-[var(--tt-panel)] p-4 text-start shadow-[var(--tt-shadow-card)] outline-none select-none transition-[translate,scale,box-shadow,border-color,background-color,opacity] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:border-[var(--tt-line-strong)] hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.98] disabled:cursor-default disabled:hover:translate-y-0 ${isOpening ? "border-accent bg-accent-soft" : "border-[var(--tt-line)]"} ${opening !== undefined && !isOpening ? "opacity-50" : ""}`}
            >
              <span className="flex w-full items-start justify-between gap-2">
                <TenantMark
                  name={tenant.name}
                  size={MARK_SIZE}
                  className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-105 group-hover:-rotate-3"
                  style={isOpening ? { viewTransitionName: TENANT_MARK_NAME } : undefined}
                />
                <span
                  aria-hidden
                  className={`grid size-8 shrink-0 place-items-center rounded-full tt-t1 ${isOpening ? "bg-accent text-accent-foreground" : "bg-[var(--tt-field)] text-muted group-hover:bg-accent group-hover:text-accent-foreground"}`}
                >
                  {isOpening ? (
                    <Spinner color="current" size="sm" />
                  ) : (
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
                    />
                  )}
                </span>
              </span>
              <span className="line-clamp-2 font-semibold break-words">{tenant.name}</span>
              <span className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-sm text-muted">
                  <RoleIcon
                    aria-hidden
                    size={14}
                    className={`${HUE_CLASS.people} text-[var(--tt-hue)]`}
                  />
                  {m.roles[tenant.role]}
                </span>
                {tenant.id === openNowId && (
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-accent-soft px-2 text-xs font-medium text-accent-soft-foreground">
                    <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                    {m.openNow}
                  </span>
                )}
                {!tenant.active && (
                  <span className="tt-pill h-6 px-2 text-xs tt-tone-watch">
                    <Pause aria-hidden size={12} />
                    {m.paused}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
