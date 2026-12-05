import { continueRender, delayRender } from "remotion";

import caveatUrl from "./fonts/Caveat.ttf";
import outfitUrl from "./fonts/Outfit.ttf";

/** The brand's typeface (the same one the wordmark was drawn from), with every weight. */
export const FONT = "Outfit, system-ui, sans-serif";
/** Handwriting, for the owner's notebook in the opening scene. */
export const HAND_FONT = "Caveat, cursive";

const faces = [
  new FontFace("Outfit", `url(${outfitUrl}) format("truetype")`, { weight: "100 900" }),
  new FontFace("Caveat", `url(${caveatUrl}) format("truetype")`, { weight: "400 700" }),
];
const waiting = delayRender("Loading the fonts");
Promise.all(faces.map((face) => face.load())).then((loaded) => {
  loaded.forEach((face) => document.fonts.add(face));
  continueRender(waiting);
});
