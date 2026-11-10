"use client";

import { useSyncExternalStore } from "react";

type Setter<T> = (value: T | ((data: T) => T)) => void;

const listeners = new Map<string, Set<() => void>>();
const parsedCache = new Map<string, { raw: string; value: unknown }>();

function emit(key: string) {
  listeners.get(key)?.forEach((cb) => cb());
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parse<T>(key: string, raw: string | null, defaultValue: T): T {
  if (raw === null) return defaultValue;
  const cached = parsedCache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;
  try {
    const value = JSON.parse(raw) as T;
    parsedCache.set(key, { raw, value });
    return value;
  } catch {
    return defaultValue;
  }
}

/**
 * State đồng bộ với localStorage, an toàn khi SSR: server (và lần hydrate đầu)
 * luôn trả `defaultValue`, sau đó client đọc giá trị thật → không lỗi hydration.
 * Mọi component dùng cùng `keyName` được đồng bộ với nhau (và giữa các tab).
 */
export function useLocalStorage<T>(
  keyName: string,
  defaultValue: T,
): [T, Setter<T>] {
  const subscribe = (cb: () => void) => {
    let set = listeners.get(keyName);
    if (!set) {
      set = new Set();
      listeners.set(keyName, set);
    }
    set.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === keyName) cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      set.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(keyName),
    () => null,
  );
  const value = parse(keyName, raw, defaultValue);

  const setValue: Setter<T> = (next) => {
    const current = parse(keyName, readRaw(keyName), defaultValue);
    const data =
      typeof next === "function" ? (next as (d: T) => T)(current) : next;
    try {
      window.localStorage.setItem(keyName, JSON.stringify(data));
    } catch (err) {
      console.error(err);
    }
    emit(keyName);
  };

  return [value, setValue];
}
