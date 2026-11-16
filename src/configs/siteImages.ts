import IMAGES from "@/configs/images";
import type { SiteSettings } from "@/types/settings";

/** Giá trị `avatar_frame` = không dùng khung (null = khung mặc định). */
export const NO_FRAME = "none";

/** Cấu hình rỗng (mọi trường = mặc định của frontend). */
export const EMPTY_SETTINGS: SiteSettings = {
  primary_color: null,
  logo: null,
  default_card: null,
  default_avatar: null,
  default_banner: null,
  avatar_frame: null,
  og_image: null,
  site_name: null,
  site_description: null,
  contact_email: null,
  facebook_url: null,
  youtube_url: null,
  tiktok_url: null,
  announcement: null,
};

/** Logo / ảnh mặc định: ảnh administrator đã đặt, không có thì ảnh có sẵn trong /public. */
export function resolveSiteImages(settings?: Partial<SiteSettings> | null) {
  return {
    logo: settings?.logo || IMAGES.logo,
    defaultCard: settings?.default_card || IMAGES.defaultCard,
    defaultAvatar: settings?.default_avatar || IMAGES.defaultAvatar,
    defaultBanner: settings?.default_banner || IMAGES.defaultBanner,
    /** "" = không dùng khung. */
    avatarFrame:
      settings?.avatar_frame === NO_FRAME
        ? ""
        : settings?.avatar_frame || IMAGES.frame,
  };
}

export type SiteImages = ReturnType<typeof resolveSiteImages>;

/** Màu chủ đạo mặc định (= --primary trong globals.css). */
export const DEFAULT_PRIMARY = "#ff7f48";

/** CSS ghi đè màu chủ đạo (cả giao diện sáng / tối). Specificity cao hơn `:root` / `.dark`. */
export function primaryColorCss(color?: string | null) {
  return color && /^#[0-9a-f]{6}$/i.test(color)
    ? `html:root,html.dark{--primary:${color}}`
    : "";
}
