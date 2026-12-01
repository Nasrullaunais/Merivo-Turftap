const NUMBERED = /^(.*?\s)(\d+)$/;
const LETTERED = /^(.*?\s)([A-Z])$/;
const A = "A".charCodeAt(0);
const Z = "Z".charCodeAt(0);

/**
 * The name the next resource most likely gets: "Court 3" after "Court 1" and "Court 2",
 * "Court C" after "Court A" and "Court B", or `base 1` when nothing follows a pattern.
 */
export function nextName(names: string[], base: string): string {
  const taken = new Set(names.map((name) => name.toLowerCase()));
  const free = (name: string) => !taken.has(name.toLowerCase());
  for (const name of [...names].reverse()) {
    const numbered = NUMBERED.exec(name);
    if (numbered) {
      const prefix = numbered[1]!;
      const highest = Math.max(
        ...names.map((each) =>
          each.startsWith(prefix) ? Number(each.slice(prefix.length)) || 0 : 0,
        ),
      );
      const next = `${prefix}${highest + 1}`;
      if (free(next)) return next;
    }
    const lettered = LETTERED.exec(name);
    if (lettered) {
      const prefix = lettered[1]!;
      const highest = Math.max(
        ...names
          .filter((each) => each.startsWith(prefix) && each.length === prefix.length + 1)
          .map((each) => each.charCodeAt(prefix.length)),
      );
      if (highest < Z) {
        const next = `${prefix}${String.fromCharCode(Math.max(highest, A - 1) + 1)}`;
        if (free(next)) return next;
      }
    }
  }
  for (let number = 1; ; number++) if (free(`${base} ${number}`)) return `${base} ${number}`;
}
