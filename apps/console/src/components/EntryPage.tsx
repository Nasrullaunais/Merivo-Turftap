import { BrandMark } from "@turftap/ui";
import { type ReactNode, useEffect, useState } from "react";

import m from "../i18n/en/entry";
import shell from "../i18n/en/shell";
import { SportScene } from "./SportScene";

// One entry page following another (sign in → choose a tenant) keeps the stage as it was:
// the old page is still on screen while the next one first renders.
const FOLLOW_ON_MS = 1500;
let onScreen = 0;
let leftAt = 0;

type Props = {
  title: string;
  /** Greets the person by first name once they're known. */
  name?: string | null;
  /** A tile above the title, for a page that is about one thing (no access). */
  lead?: ReactNode;
  /** Who is signed in, under a hairline at the panel's foot. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * The pages outside the shell: the brand where the sidebar will hold it, a stage with a drawn
 * venue and the greeting, and one panel with the page's one action.
 */
export function EntryPage({ title, name, lead, footer, children }: Props) {
  const [arriving] = useState(() => onScreen === 0 && Date.now() - leftAt > FOLLOW_ON_MS);
  const [now] = useState(() => new Date());
  useEffect(() => {
    onScreen += 1;
    return () => {
      onScreen -= 1;
      leftAt = Date.now();
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 px-4">
        <span className="flex items-center gap-2.5 [view-transition-name:tt-brand]">
          <BrandMark />
          <span className="text-[17px] font-semibold tracking-tight">{shell.brand}</span>
        </span>
        <span
          className={`h-6 rounded-full bg-[var(--tt-field)] px-2.5 text-xs leading-6 font-medium text-muted ${arriving ? "animate-tt-fade [animation-delay:200ms]" : ""}`}
        >
          {m.staffConsole}
        </span>
      </header>

      <main className="flex flex-1 flex-col px-3 pb-3 sm:px-4 sm:pb-4 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(28rem,1fr)] lg:gap-4">
        <section
          aria-hidden
          className={`relative isolate flex min-h-[clamp(17rem,42dvh,26rem)] flex-1 flex-col overflow-hidden tt-surface tt-glow tt-hue-booking p-6 pb-20 [view-transition-name:tt-stage] sm:p-8 sm:pb-20 lg:min-h-0 lg:p-12 ${arriving ? "animate-tt-card-in" : ""}`}
        >
          <div className="grid gap-1">
            <p className="text-sm font-medium text-muted">{m.date(now)}</p>
            <p className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl">
              {m.greeting(now, name)}
            </p>
          </div>
          <div className="relative min-h-0 flex-1">
            <SportScene
              animate={arriving}
              className="absolute inset-0 m-auto size-full max-h-[34rem] max-w-[40rem] pt-4"
            />
          </div>
        </section>

        <div className="relative z-10 -mt-16 flex shrink-0 justify-center px-3 sm:px-6 lg:mt-0 lg:items-center lg:px-0">
          <section
            aria-labelledby="entry-title"
            className={`grid w-full max-w-md gap-6 tt-surface p-6 sm:p-8 ${arriving ? "animate-tt-card-in [animation-delay:180ms]" : ""}`}
          >
            {lead}
            <h1 id="entry-title" className="text-2xl font-semibold tracking-tight text-balance">
              {title}
            </h1>
            {children}
            {footer && (
              <div className="-mx-6 -mb-2 border-t border-[var(--tt-line)] px-6 pt-4 sm:-mx-8 sm:px-8">
                {footer}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
