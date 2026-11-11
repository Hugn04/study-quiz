"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 639.98px)"; // = variant `xsm` trong globals.css

function subscribe(cb: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

/** `isMobile` = màn hình < 640px. Server luôn trả false. */
export default function useBreakPoint() {
  const isMobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  return { isMobile };
}
