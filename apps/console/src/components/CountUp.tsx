import { useCountUp } from "./useCountUp";

type Props = { value: number; format?: (value: number) => string; className?: string };

/** A headline number that counts up once on first load (console-design.md §6.2). */
export function CountUp({ value, format = (n) => String(Math.round(n)), className = "" }: Props) {
  const shown = useCountUp(value) ?? value;
  return <span className={`tabular-nums ${className}`}>{format(shown)}</span>;
}
