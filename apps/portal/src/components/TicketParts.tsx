import { MapPin } from "lucide-react";
import type { ReactNode } from "react";

import { PhotoFill } from "./PhotoFill";

type HeaderProps = {
  photoOf?: { resourceId: number } | { venueId: number };
  stock: string;
  alt: string;
  /** A small mark above the name, such as the sport. */
  kicker: ReactNode;
  title: string;
  place: string;
  /** Top right, such as where the booking stands. */
  stamp?: ReactNode;
};

/** The top of a ticket: the place's photo, what it admits to and where. */
export function TicketHeader({ photoOf, stock, alt, kicker, title, place, stamp }: HeaderProps) {
  return (
    <div className="relative isolate grid min-h-36 grid-cols-[minmax(0,1fr)] content-end gap-1.5 overflow-hidden px-5 pt-5 pb-4 text-white sm:min-h-44">
      <PhotoFill photoOf={photoOf} stock={stock} alt={alt} />
      <div className="mb-auto flex flex-wrap items-start justify-between gap-2">
        <span className="inline-flex h-7 animate-tt-fade items-center gap-1.5 rounded-full bg-black/40 px-3 text-xs font-semibold ring-1 ring-white/20 backdrop-blur-md">
          {kicker}
        </span>
        {stamp && <span className="whitespace-nowrap">{stamp}</span>}
      </div>
      <h2 className="tt-display truncate pt-6 text-[2.5rem] sm:text-5xl">{title}</h2>
      <p className="flex min-w-0 items-center gap-1 text-sm text-white/85">
        <MapPin size={14} aria-hidden className="shrink-0" />
        <span className="truncate">{place}</span>
      </p>
    </div>
  );
}

type FieldProps = { label: string; end?: boolean; children: ReactNode };

/** A ticket's field: a small label over a big value, as printed on a matchday ticket. */
export function TicketField({ label, end = false, children }: FieldProps) {
  return (
    <div className={`grid min-w-0 gap-1 ${end ? "justify-items-end text-right" : ""}`}>
      <span className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">{label}</span>
      {children}
    </div>
  );
}

type FlapProps = { big: string; small?: string; delayMs?: number };

/** A split-flap tile; a new value flips down into it. */
export function Flap({ big, small, delayMs = 0 }: FlapProps) {
  const style = { "--tt-flip-delay": `${delayMs}ms` } as React.CSSProperties;
  return (
    <span aria-hidden className="tt-flap">
      <span key={`${big}${small}`} className="tt-flip flex items-baseline gap-1" style={style}>
        <span className="tt-display text-[2.4rem] sm:text-5xl">{big}</span>
        {small && <span className="text-xs font-bold text-white/75 uppercase">{small}</span>}
      </span>
    </span>
  );
}

const BAR_COUNT = 34;

/** Thin and thick bars made from the ticket's own details, so each ticket's code differs. */
function barsOf(seed: string) {
  let hash = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  return Array.from({ length: BAR_COUNT }, () => {
    hash = (hash * 1103515245 + 12345) >>> 0;
    return 1 + ((hash >>> 16) % 3);
  });
}

type StubProps = { holder?: string; seed: string };

/** The cobalt stub under the tear: whose ticket it is, and its code. */
export function TicketStub({ holder, seed }: StubProps) {
  return (
    <>
      <div className="tt-perforation relative z-10 -mt-[3px] mb-[-3px]" aria-hidden />
      <div className="tt-stub flex h-[4.75rem] items-center justify-between gap-3 px-5">
        {holder ? (
          <span className="flex min-w-0 items-center gap-2.5 font-semibold">
            <span
              aria-hidden
              className="tt-display grid size-9 shrink-0 place-items-center rounded-full bg-volt text-xl text-cobalt"
            >
              {holder.trim().charAt(0).toUpperCase()}
            </span>
            <span className="truncate">{holder}</span>
          </span>
        ) : (
          <span />
        )}
        <span aria-hidden className="flex h-9 shrink-0 items-stretch gap-[2px] opacity-75">
          {barsOf(seed).map((width, index) => (
            <span key={index} className="rounded-[1px] bg-white" style={{ width }} />
          ))}
        </span>
      </div>
    </>
  );
}
