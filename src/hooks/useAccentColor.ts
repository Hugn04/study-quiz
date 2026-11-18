"use client";

import { useLocalStorage } from "@/hooks/useLocalStorage";

/**
 * Màu chủ đạo riêng của người dùng (trang Cài đặt) — chỉ lưu trên trình duyệt này.
 * `null` = mặc định: dùng màu administrator đặt (thẻ <style> của root layout).
 * Màu riêng đặt thẳng `--primary` lên <html> (style inline) → đè được màu của administrator.
 */
export const ACCENT_KEY = "accent-color";

const HEX = /^#[0-9a-f]{6}$/i;

export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && HEX.test(value);

/** Đọc thẳng localStorage (dùng lúc hydrate, khi giá trị của hook còn là mặc định). */
export function readAccentColor(): string | null {
  try {
    const raw = localStorage.getItem(ACCENT_KEY);
    const value = raw ? (JSON.parse(raw) as unknown) : null;
    return isHexColor(value) ? value : null;
  } catch {
    return null;
  }
}

export function applyAccentColor(color: string | null) {
  const style = document.documentElement.style;
  if (color) style.setProperty("--primary", color);
  else style.removeProperty("--primary");
}

export function useAccentColor() {
  return useLocalStorage<string | null>(ACCENT_KEY, null);
}
