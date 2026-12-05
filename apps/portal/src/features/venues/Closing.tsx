import { ArrowUp } from "lucide-react";

import { PHOTOS } from "../../components/photos";
import m from "../../i18n/en/home";

/** The page ends where it began: one volt button back to the sports. */
export function Closing() {
  return (
    <section className="tt-band tt-grain">
      <img src={PHOTOS.floodlights} alt="" loading="lazy" className="tt-band-photo" />
      <div className="tt-band-shade" />
      <div className="relative z-10 mx-auto grid max-w-6xl justify-items-start gap-8 px-4 py-24 sm:py-32">
        <h2 className="tt-display tt-reveal text-6xl uppercase sm:text-8xl lg:text-9xl">
          {m.closing.title.map((line, index) => (
            <span key={line} className="block">
              {index > 0 && " "}
              {line}
            </span>
          ))}
        </h2>
        <a href="#sports" className="tt-volt-button text-lg">
          {m.findTime}
          <ArrowUp size={20} aria-hidden />
        </a>
      </div>
    </section>
  );
}
