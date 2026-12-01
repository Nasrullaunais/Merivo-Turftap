/** A page's cobalt band while what it names is on its way, shaped like PageBand so nothing jumps. */
export function BandSkeleton({ label }: { label: string }) {
  return (
    <header role="status" aria-label={label} className="tt-band tt-grain pt-16">
      <div className="tt-band-shade" />
      <div className="tt-waiting relative z-10 mx-auto grid max-w-5xl gap-4 px-4 pt-6 pb-14 sm:pt-10 sm:pb-20">
        <span className="h-9 w-32 rounded-full bg-white/10" />
        <span className="h-[2.5rem] w-3/4 max-w-md rounded-lg bg-white/12 sm:h-14 lg:h-16" />
        <span className="h-8 w-56 rounded-full bg-white/10" />
      </div>
    </header>
  );
}
