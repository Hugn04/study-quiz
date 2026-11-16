import { cacheLife, cacheTag } from "next/cache";

import { publicGet } from "@/fetches/publicRequest";
import { EMPTY_SETTINGS } from "@/configs/siteImages";
import type { SiteSettings } from "@/types/settings";

export { EMPTY_SETTINGS };

/**
 * Cache ~1 phút; administrator lưu trong trang quản trị → updateTag("settings") làm mới ngay
 * (sửa thẳng qua API / DB thì tối đa ~1 phút sau mới thấy).
 */
async function cachedSettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");
  return publicGet<SiteSettings>("settings");
}

/** Cấu hình giao diện; API lỗi → mặc định (lỗi không bị cache, lần sau thử lại). */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    return { ...EMPTY_SETTINGS, ...(await cachedSettings()) };
  } catch (error) {
    console.error("[settings]", error instanceof Error ? error.message : error);
    return EMPTY_SETTINGS;
  }
}
