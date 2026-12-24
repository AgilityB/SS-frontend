"use client";

import { useEffect, useState } from "react";

export interface SharedClockOptions {
  intervalMs?: number;
}

/**
 * A single shared clock. Components that need a "now" value should use this
 * instead of creating their own setInterval, so hidden tabs do not keep
 * ticking and timers are cleaned up on unmount.
 */
export function useSharedClock(options: SharedClockOptions | number = {}) {
  const intervalMs =
    typeof options === "number" ? options : options.intervalMs ?? 1000;

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (typeof document === "undefined") return;

    const tick = () => {
      if (document.hidden) return;
      setNow(Date.now());
    };

    const id = window.setInterval(tick, intervalMs);

    const onVisibility = () => {
      if (!document.hidden) setNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs]);

  return now;
}

export function useClock(options?: SharedClockOptions | number) {
  return useSharedClock(options);
}

export default useSharedClock;
