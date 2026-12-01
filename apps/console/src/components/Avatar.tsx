import { hueOf } from "./personHue";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");

type Props = { name: string; size?: number; className?: string };

/** A person's initials on their own colour, the same on every screen. */
export function Avatar({ name, size = 36, className = "" }: Props) {
  const hue = hueOf(name);
  return (
    <span
      aria-hidden
      className={`tt-avatar ${className}`}
      style={
        {
          width: size,
          height: size,
          fontSize: Math.round(size * 0.36),
          "--tt-person": hue,
        } as React.CSSProperties
      }
    >
      {initialsOf(name)}
    </span>
  );
}
