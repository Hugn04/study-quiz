/** Thanh thông báo toàn site. */
export interface Announcement {
  enabled: boolean;
  message: string | null;
  /** https://... hoặc đường dẫn nội bộ /... */
  link: string | null;
  tone: "info" | "success" | "warning" | "danger";
  starts_at: string | null;
  ends_at: string | null;
  /** Đổi mỗi lần sửa → người đã tắt thông báo cũ vẫn thấy thông báo mới. */
  id?: string;
}

/** Cấu hình site (GET settings). null = dùng mặc định của frontend. */
export interface SiteSettings {
  /** #rrggbb */
  primary_color: string | null;
  logo: string | null;
  default_card: string | null;
  default_avatar: string | null;
  default_banner: string | null;
  /** Khung avatar của quản trị viên / quản lý; "none" = không dùng khung, null = mặc định. */
  avatar_frame: string | null;
  /** Ảnh chia sẻ mạng xã hội mặc định (og:image). */
  og_image: string | null;
  site_name: string | null;
  site_description: string | null;
  contact_email: string | null;
  facebook_url: string | null;
  youtube_url: string | null;
  tiktok_url: string | null;
  announcement: Announcement | null;
  /** Bật "Duyệt đề trước khi đăng" (đề người dùng thường tạo / sửa phải chờ duyệt). */
  exam_approval?: boolean | null;
}
