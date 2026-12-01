import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  icon: LucideIcon;
  title: string;
  body: string;
  children: ReactNode;
};

/** One sign-in step: what we ask and why, then the one field that answers it. It slides in from the side. */
export function StepCard({ icon: Icon, title, body, children }: Props) {
  return (
    <section className="grid animate-tt-from-next gap-6">
      <header className="grid justify-items-start gap-4">
        <span className="grid size-14 -rotate-6 animate-tt-pop place-items-center rounded-2xl bg-volt text-cobalt shadow-[0_12px_30px_-10px_var(--tt-volt)] [animation-delay:120ms]">
          <Icon size={26} strokeWidth={2.25} aria-hidden />
        </span>
        <div className="grid gap-2">
          <h1 className="tt-display text-[2.6rem] text-balance text-white uppercase sm:text-5xl">
            <span className="tt-line">
              <span style={{ "--tt-line-delay": "80ms" } as React.CSSProperties}>{title}</span>
            </span>
          </h1>
          <p
            className="tt-arrive text-pretty text-white/80"
            style={{ "--tt-arrive-delay": "200ms" } as React.CSSProperties}
          >
            {body}
          </p>
        </div>
      </header>
      <div
        className="tt-arrive grid gap-5"
        style={{ "--tt-arrive-delay": "280ms" } as React.CSSProperties}
      >
        {children}
      </div>
    </section>
  );
}
