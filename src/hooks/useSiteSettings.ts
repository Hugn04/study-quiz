"use client";

import { useContext } from "react";

import { SiteSettingsContext } from "@/providers/SiteSettingsProvider";
import { resolveSiteImages } from "@/configs/siteImages";

/** Logo / ảnh mặc định / màu chủ đạo hiện tại (ngoài Provider → mặc định). */
export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  return (
    context ?? {
      settings: null,
      images: resolveSiteImages(null),
      apply: () => {},
    }
  );
}
