import { PHOTOS } from "../../components/photos";
import { Relic } from "../../components/Relic";
import m from "../../i18n/en/home";

/** The three steps from picking a time to playing, so paying by transfer is no surprise later. */
export function HowItWorks({ payAtVenueOnly }: { payAtVenueOnly: boolean }) {
  const steps = [m.steps.pick, payAtVenueOnly ? m.steps.atVenue : m.steps.transfer, m.steps.play];
  return (
    <section aria-labelledby="tt-steps" className="tt-band tt-grain">
      <img src={PHOTOS.pitchNight} alt="" loading="lazy" className="tt-band-photo" />
      <div className="tt-band-shade" />
      <Relic
        kind="stopwatch"
        className="tt-relic-float absolute top-10 right-[6%] w-20 opacity-90 drop-shadow-[0_18px_22px_rgb(3_10_40/0.45)] sm:w-28"
      />
      <div className="relative z-10 mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:py-28">
        <h2 id="tt-steps" className="tt-display tt-reveal max-w-[12ch] text-5xl sm:text-7xl">
          {m.steps.title}
        </h2>
        <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
          {steps.map((step, index) => (
            <li key={step.title} className="tt-reveal relative grid content-start gap-3">
              <span
                aria-hidden
                className="tt-display text-8xl text-transparent [-webkit-text-stroke:2px_var(--tt-volt)] sm:text-9xl"
              >
                {index + 1}
              </span>
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-14 right-0 left-24 hidden border-t-2 border-dashed border-white/25 sm:block"
                />
              )}
              <h3 className="tt-display text-3xl sm:text-4xl">{step.title}</h3>
              <p className="max-w-xs text-white/75">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
