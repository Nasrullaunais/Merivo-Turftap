import { BrandMark } from "@turftap/ui";
import { Globe, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { TONE_CLASS, type Tone } from "./look";
import { PHOTOS } from "./photos";
import { Relic } from "./Relic";
import type { RelicKind } from "./relicLook";

type Props = {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  body: string;
  address: string;
  footer: string;
  /** Two sports things left lying about the scene, the first one near. */
  relics: [RelicKind, RelicKind];
  action?: ReactNode;
};

const delay = (ms: number) => ({ "--tt-arrive-delay": `${ms}ms` }) as React.CSSProperties;

/** A whole cobalt page saying why the portal can't open, with a badge in the tone of what went wrong. */
export function StatusPage(props: Props) {
  const { tone, icon: Icon, title, body, address, footer, relics, action } = props;
  return (
    <main
      className={`${TONE_CLASS[tone]} tt-band tt-grain grid min-h-dvh place-items-center px-6 pt-16 pb-28`}
    >
      <img src={PHOTOS.stadiumNight} alt="" className="tt-band-photo tt-photo-settle" />
      <div className="tt-band-shade" />
      <div aria-hidden className="tt-status-glow" />
      <span
        aria-hidden
        className="tt-relic top-[14%] left-[80%] w-20 sm:left-[76%] sm:w-32 [--tt-relic-delay:500ms]"
      >
        <span className="tt-relic-float [--tt-tilt:-16deg]">
          <Relic kind={relics[0]} className="block w-full" />
        </span>
      </span>
      <span
        aria-hidden
        className="tt-relic top-[78%] left-[16%] w-12 opacity-80 blur-[1.5px] sm:left-[22%] sm:w-16 [--tt-relic-delay:650ms] [--tt-relic-from-x:-140px]"
      >
        <span className="tt-relic-float [--tt-float-for:1.7s] [--tt-float-swings:3] [--tt-tilt:24deg]">
          <Relic kind={relics[1]} className="block w-full" />
        </span>
      </span>

      <div className="relative z-10 grid w-full max-w-lg justify-items-center gap-5 text-center">
        <div className="relative mb-4">
          <span aria-hidden className="tt-status-wave" />
          <span aria-hidden className="tt-status-wave [--tt-wave-delay:1000ms]" />
          <span className="tt-status-mark">
            <Icon size={44} strokeWidth={1.75} aria-hidden />
          </span>
        </div>
        <h1 className="tt-display text-[2.75rem] text-balance uppercase sm:text-6xl">
          <span className="tt-line">
            <span style={{ "--tt-line-delay": "260ms" } as React.CSSProperties}>{title}</span>
          </span>
        </h1>
        <p className="tt-arrive max-w-sm text-lg text-pretty text-white/80" style={delay(420)}>
          {body}
        </p>
        <p className="tt-address tt-arrive" style={delay(520)}>
          <Globe size={15} aria-hidden className="text-volt" />
          {address}
        </p>
        {action && (
          <div className="mt-3" style={delay(680)}>
            {action}
          </div>
        )}
      </div>
      <footer
        className="tt-arrive absolute inset-x-0 bottom-8 z-10 flex items-center justify-center gap-2 text-sm text-white/60"
        style={delay(800)}
      >
        <BrandMark size={20} look="dark" />
        {footer}
      </footer>
    </main>
  );
}
