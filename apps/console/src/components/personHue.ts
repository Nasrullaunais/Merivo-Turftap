/** Hue angles for people's own colours, apart from the kinds' hues so a face never reads as a kind. */
const PERSON_HUES = [20, 60, 95, 140, 200, 235, 290, 330];

/** A name's own hue angle, so the same person or tenant always looks the same. */
export function hueOf(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PERSON_HUES[hash % PERSON_HUES.length]!;
}
