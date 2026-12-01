import { TONE_CLASS, type Tone } from "./look";

/** A pill that sits on a photo or a band: frosted cobalt glass, white words and a dot in the tone. */
export function GlassPill({
  tone,
  live,
  children,
}: {
  tone: Tone;
  live?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex h-8 animate-tt-fade items-center gap-2 rounded-full bg-cobalt-deep/50 px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap text-white ring-1 ring-white/20 backdrop-blur-md">
      <span className={`${TONE_CLASS[tone]} relative inline-grid`}>
        <span className="tt-dot" />
        {live && <span className="tt-beacon" />}
      </span>
      {children}
    </span>
  );
}
