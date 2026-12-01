import { useEffect, useState } from "react";

const TICK_MS = 30_000;

/** The time now, moving on every 30 seconds so "open now" turns to "closed" on its own. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
