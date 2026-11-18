"use client";

import { useEffect } from "react";

import {
  applyAccentColor,
  readAccentColor,
  useAccentColor,
} from "@/hooks/useAccentColor";
import {
  applyTheme,
  DARK_QUERY,
  readThemePreference,
  useThemePreference,
} from "@/hooks/useThemePreference";

/**
 * Áp giao diện (sáng / tối / theo hệ thống) và màu chủ đạo riêng mỗi khi lựa chọn đổi
 * (trang Cài đặt, tab khác). Lần tải đầu do ThemeScript lo (chạy trước khi vẽ).
 */
export default function ThemeSync() {
  const [pref] = useThemePreference();
  const [accent] = useAccentColor();

  useEffect(() => {
    // Đọc thẳng localStorage: lúc hydrate `pref` còn là giá trị mặc định → tránh tắt nhầm
    // nền tối trong chốc lát.
    const current = readThemePreference();
    applyTheme(current);
    if (current !== "system") return;
    const mql = window.matchMedia(DARK_QUERY);
    const onChange = () => applyTheme("system");
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [pref]);

  useEffect(() => {
    applyAccentColor(readAccentColor());
  }, [accent]);

  return null;
}
