import type { CSSProperties } from "react";

import { hueOf } from "./personHue";

const CORNER_SHARE = 0.3;
const LETTER_SHARE = 0.42;

type Props = { name: string; size?: number; className?: string; style?: CSSProperties };

/** A tenant's first letter on a solid tile in its own colour: the same in the picker and the sidebar. */
export function TenantMark({ name, size = 32, className = "", style }: Props) {
  return (
    <span
      aria-hidden
      className={`tt-mark ${className}`}
      style={
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * CORNER_SHARE),
          fontSize: Math.round(size * LETTER_SHARE),
          "--tt-person": hueOf(name),
          ...style,
        } as CSSProperties
      }
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
