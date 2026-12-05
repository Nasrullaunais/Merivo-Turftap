import { Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, History, RotateCw, WifiOff } from "lucide-react";

import { PHOTOS } from "../../components/photos";
import { Relic } from "../../components/Relic";
import type { RelicKind } from "../../components/relicLook";
import m from "../../i18n/en/myBookings";

/** Shaped like what is coming: a cobalt ticket or pass first, then white tickets. */
export function CardsLoading({ passes = false }: { passes?: boolean }) {
  return (
    <div role="status" aria-label={m.loading} className="grid gap-5 md:grid-cols-2">
      <div className={`tt-mine-ghost-card md:col-span-2 ${passes ? "h-64" : "h-60 md:h-52"}`} />
      {[0, 1].map((index) => (
        <div key={index} className="tt-mine-ticket flex items-start gap-4 p-5">
          <Skeleton className="h-[5.25rem] w-[4.25rem] rounded-[1.125rem]" />
          <div className="grid flex-1 gap-2.5 pt-1">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-3 w-24 rounded-md" />
            <Skeleton className="h-7 w-44 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

type Invite = { title: string; body: string; action?: string };

/** An empty list as an invitation: a small cobalt scene with relics and one volt button. */
export function Empty({
  text,
  relics,
  to,
}: {
  text: Invite;
  relics: [RelicKind, RelicKind];
  to?: { search?: { offer: string }; hash: string };
}) {
  return (
    <section className="tt-mine-invite tt-grain animate-tt-card-in md:col-span-2">
      <img src={PHOTOS.pitchNight} alt="" className="tt-band-photo tt-photo-settle" />
      <div className="tt-band-shade" />
      <Relic
        kind={relics[0]}
        className="tt-relic-float absolute top-6 right-5 w-20 drop-shadow-[0_18px_22px_rgb(3_10_40/0.5)] sm:top-8 sm:right-12 sm:w-32"
      />
      <Relic
        kind={relics[1]}
        className="tt-relic-float absolute right-28 bottom-8 w-10 opacity-80 blur-[1px] [--tt-float-for:1.7s] [--tt-float-swings:3] max-sm:hidden sm:right-56 sm:w-14"
      />
      <div className="relative z-10 grid max-w-md justify-items-start gap-4 px-6 pt-28 pb-8 sm:px-10 sm:py-14">
        <h2 className="tt-display text-5xl text-balance uppercase sm:text-6xl">{text.title}</h2>
        <p className="text-pretty text-white/80">{text.body}</p>
        {text.action && to && (
          <Link
            to="/"
            search={to.search}
            hash={to.hash}
            className="tt-volt-button tt-volt-arrive mt-2"
            style={{ "--tt-arrive-delay": "500ms" } as React.CSSProperties}
          >
            {text.action}
            <ArrowRight size={19} aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}

/** Nothing has ended yet: a quiet panel, since there is nothing to do about it. */
export function NothingPast() {
  return (
    <section className="tt-mine-ticket grid animate-tt-card-in justify-items-center gap-2 px-6 py-12 text-center md:col-span-2">
      <span className="mb-2 grid size-16 animate-tt-pop place-items-center rounded-[1.25rem] bg-[color-mix(in_oklab,var(--tt-cobalt)_7%,white)] text-cobalt">
        <History size={28} aria-hidden />
      </span>
      <h2 className="tt-display text-4xl text-cobalt">{m.empty.past.title}</h2>
      <p className="max-w-xs text-sm text-pretty text-muted">{m.empty.past.body}</p>
    </section>
  );
}

export function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="tt-tone-bad tt-mine-ticket grid animate-tt-card-in justify-items-center gap-3 px-6 py-12 text-center md:col-span-2">
      <span className="tt-status-badge mb-1 !size-16 !rounded-[1.25rem]">
        <WifiOff size={28} strokeWidth={1.75} aria-hidden />
      </span>
      <h2 className="tt-display text-4xl text-cobalt">{m.failed}</h2>
      <button type="button" onClick={onRetry} className="tt-mine-sky mt-1">
        <RotateCw size={16} aria-hidden />
        {m.retry}
      </button>
    </section>
  );
}
