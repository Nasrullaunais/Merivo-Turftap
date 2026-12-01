import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { PageBand } from "./PageBand";
import { Relic } from "./Relic";

type Props = { title: string; body: string; home: string };

const delay = (ms: number) => ({ "--tt-arrive-delay": `${ms}ms` }) as React.CSSProperties;

/** Gone, turned off or empty, inside a sheet: say so, offer the way back. `under` a band's own title. */
export function NotFoundPanel({ title, body, home, under }: Props & { under?: boolean }) {
  const Heading = under ? "h2" : "h1";
  return (
    <div className="relative grid animate-tt-rise justify-items-center gap-3 rounded-[1.75rem] bg-[var(--tt-panel)] px-6 pt-14 pb-10 text-center shadow-[var(--tt-shadow-card)]">
      <Relic kind="cone" className="tt-relic-float absolute -top-8 w-16 [--tt-tilt:-10deg]" />
      <Heading className="tt-display text-4xl text-balance text-cobalt">{title}</Heading>
      <p className="max-w-xs text-pretty text-muted">{body}</p>
      <Link to="/" className="tt-back-home mt-2">
        {home}
        <ArrowRight size={18} aria-hidden />
      </Link>
    </div>
  );
}

/** The same as a whole page: a band saying what happened, with the one way on in volt. */
export function NotFoundPage({ title, body, home }: Props) {
  return (
    <>
      <PageBand offers={[]} title={<span className="uppercase">{title}</span>}>
        <p className="w-full max-w-md text-lg text-pretty">{body}</p>
        <Link to="/" className="tt-volt-button tt-volt-arrive mt-3" style={delay(520)}>
          {home}
          <ArrowRight size={20} aria-hidden />
        </Link>
      </PageBand>
      <div className="tt-sheet h-20" />
    </>
  );
}
