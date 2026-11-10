"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

/**
 * Thay cho `navigate(path, { state })` + `useLocation().state` của react-router.
 * State lưu trong sessionStorage theo pathname đích → còn khi F5 (giống history state).
 *
 *   setNavState(ROUTES.verifyEmail, { email });
 *   router.push(ROUTES.verifyEmail);
 *   ...
 *   const state = useNavState<{ email: string }>();
 */
const PREFIX = "nav-state:";
const cache = new Map<string, { raw: string | null; value: unknown }>();

export function setNavState(pathname: string, state: unknown) {
  try {
    window.sessionStorage.setItem(PREFIX + pathname, JSON.stringify(state));
  } catch (err) {
    console.error(err);
  }
}

function read(pathname: string): string | null {
  try {
    return window.sessionStorage.getItem(PREFIX + pathname);
  } catch {
    return null;
  }
}

const noopSubscribe = () => () => {};

export function useNavState<T>(): T | null {
  const pathname = usePathname();
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => read(pathname),
    () => null,
  );
  if (raw === null) return null;
  const cached = cache.get(pathname);
  if (cached && cached.raw === raw) return cached.value as T;
  try {
    const value = JSON.parse(raw) as T;
    cache.set(pathname, { raw, value });
    return value;
  } catch {
    return null;
  }
}
