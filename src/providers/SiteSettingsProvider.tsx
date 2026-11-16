"use client";

import { createContext, useState, type ReactNode } from "react";

import type { SiteSettings } from "@/types/settings";
import {
  DEFAULT_PRIMARY,
  primaryColorCss,
  resolveSiteImages,
  type SiteImages,
} from "@/configs/siteImages";

type SiteSettingsContextType = {
  settings: SiteSettings;
  images: SiteImages;
  /** Áp dụng cấu hình mới ngay trên trang (sau khi administrator lưu). */
  apply: (next: SiteSettings) => void;
};

export const SiteSettingsContext = createContext<
  SiteSettingsContextType | undefined
>(undefined);

/**
 * Cấu hình giao diện cho toàn app: logo, ảnh mặc định, màu chủ đạo.
 * Lần tải đầu lấy từ server (root layout); `apply` cập nhật tức thì không cần tải lại trang.
 */
export function SiteSettingsProvider({
  initial,
  children,
}: {
  initial: SiteSettings;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState(initial);
  const changed = settings !== initial;

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        images: resolveSiteImages(settings),
        apply: setSettings,
      }}
    >
      {/* Màu vừa đổi trên client (lần tải đầu đã có <style> của root layout). */}
      {changed && (
        <style>
          {primaryColorCss(settings.primary_color ?? DEFAULT_PRIMARY)}
        </style>
      )}
      {children}
    </SiteSettingsContext.Provider>
  );
}
