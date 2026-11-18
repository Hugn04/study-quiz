"use client";

import { useLocalStorage } from "@/hooks/useLocalStorage";

/** Giao diện người dùng chọn ở trang Cài đặt. */
export type ThemePreference = "light" | "dark" | "system";

/** Khoá localStorage (JSON). ThemeScript đọc khoá này trước khi vẽ trang → không nháy theme. */
export const THEME_KEY = "theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Đọc thẳng localStorage (không qua React) — dùng khi cần giá trị thật ngay lúc hydrate. */
export function readThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    const value = raw ? (JSON.parse(raw) as unknown) : null;
    if (value === "light" || value === "dark" || value === "system") {
      return value;
    }
  } catch {
    /* ignore */
  }
  return "light";
}

/** Bật / tắt class `dark` trên <html> theo lựa chọn (system → theo hệ điều hành). */
export function applyTheme(pref: ThemePreference) {
  const dark =
    pref === "dark" ||
    (pref === "system" && window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
}

/** Lựa chọn giao diện hiện tại + hàm đổi (đồng bộ mọi component / mọi tab). */
export function useThemePreference() {
  return useLocalStorage<ThemePreference>(THEME_KEY, "light");
}
