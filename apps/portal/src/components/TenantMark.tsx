const MAX_INITIALS = 2;

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_INITIALS)
    .map((word) => word[0]!.toUpperCase())
    .join("");

/** The tenant's initials on a volt square, until tenants can upload a logo. */
export function TenantMark({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="tt-display grid size-10 shrink-0 animate-tt-pop place-items-center rounded-xl bg-volt text-xl text-cobalt shadow-[inset_0_-3px_0_rgb(10_36_112/0.18)] transition-transform duration-300 ease-[var(--tt-ease-pop)] group-hover:-rotate-6 group-hover:scale-105"
    >
      {initialsOf(name)}
    </span>
  );
}
