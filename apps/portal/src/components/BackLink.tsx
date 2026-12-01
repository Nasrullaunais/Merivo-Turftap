import { Skeleton } from "@heroui/react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

const LOOKS = {
  page: "text-muted hover:bg-[var(--tt-hover)] hover:text-foreground",
  band: "bg-white/10 text-white/90 ring-1 ring-white/20 backdrop-blur-md hover:bg-white/20 hover:text-white",
};

/** A small "‹ Where you came from" link above a page's title; `onBand` when it sits on cobalt. */
export function BackLink({
  label,
  onBand,
  ...link
}: LinkProps & { label?: string; onBand?: boolean }) {
  if (!label) return <Skeleton className="h-9 w-32 rounded-full" />;
  return (
    <Link
      {...link}
      className={`tt-t1 group inline-flex h-9 w-fit animate-tt-fade items-center gap-1 rounded-full pr-3.5 pl-2 text-sm font-medium active:scale-[0.97] ${onBand ? LOOKS.band : `-ml-2 ${LOOKS.page}`}`}
    >
      <ChevronLeft
        size={18}
        aria-hidden
        className="transition-transform duration-200 group-hover:-translate-x-0.5"
      />
      {label}
    </Link>
  );
}
