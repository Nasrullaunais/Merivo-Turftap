import { UserRound } from "lucide-react";

import { Avatar } from "../../components/Avatar";

const ICON_SHARE = 0.42;

/** Someone's initials on their own colour; with no name yet, a dashed ring with a person in it. */
export function StaffFace({ name, size }: { name: string | null; size: number }) {
  if (name) return <Avatar name={name} size={size} />;
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center rounded-full border-2 border-dashed border-[color-mix(in_oklab,var(--tt-hue-people)_35%,transparent)] bg-[var(--tt-panel)] text-[color-mix(in_oklab,var(--tt-hue-people)_70%,transparent)] shadow-[0_0_0_2px_var(--tt-panel)]"
    >
      <UserRound size={Math.round(size * ICON_SHARE)} />
    </span>
  );
}
