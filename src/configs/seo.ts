import type { Metadata } from "next";

import ENV from "@/configs/env";

/**
 * Cấu hình SEO dùng chung: thông tin site, metadata mặc định cho từng trang, URL tuyệt đối.
 *
 * Lưu ý của Next: trang khai báo `openGraph` / `twitter` sẽ THAY THẾ hẳn object đó của
 * layout cha (không gộp sâu) → luôn tạo metadata trang bằng `pageMetadata()` để giữ đủ
 * siteName, locale, ảnh mặc định...
 */

const DOMAIN = ENV.DOMAIN.replace(/\/+$/, "");

export const SITE = {
  name: ENV.APP_NAME,
  url: DOMAIN,
  /** Tiêu đề trang chủ / tiêu đề mặc định. */
  title: `${ENV.APP_NAME} – Ôn thi trắc nghiệm cho sinh viên HUBT`,
  description:
    "Ngân hàng đề thi trắc nghiệm theo từng ngành của Đại học Kinh doanh và Công nghệ Hà Nội (HUBT): nhiều dạng câu hỏi, chấm điểm và giải thích ngay, bảng xếp hạng, ôn lại câu sai. Miễn phí.",
  keywords: [
    "ôn thi trắc nghiệm",
    "đề thi trắc nghiệm",
    "đề thi HUBT",
    "Đại học Kinh doanh và Công nghệ Hà Nội",
    "ôn thi đại học",
    "câu hỏi trắc nghiệm có đáp án",
    "thi thử online",
    ENV.APP_NAME,
  ],
  locale: "vi_VN",
  /** Ảnh chia sẻ mặc định (Facebook, Zalo, Messenger...). */
  /**
   * Ảnh chia sẻ mặc định: route /og-image trả ảnh administrator đặt trong Giao diện
   * (không có thì ảnh bìa có sẵn) → đổi ảnh không cần build lại.
   */
  ogImage: { url: "/og-image", width: 1200, height: 630 },
  /** Ảnh dự phòng khi chưa đặt ảnh chia sẻ. */
  ogFallback: "/images/banner.webp",
  logo: "/logo512.png",
} as const;

/** Môi trường dev / chưa có tên miền thật → không cho Google index. */
export const ALLOW_INDEX =
  process.env.NEXT_PUBLIC_NOINDEX !== "true" &&
  !!DOMAIN &&
  !/localhost|127\.0\.0\.1/.test(DOMAIN);

/** Trang riêng tư (cần đăng nhập) / trang thao tác: không index, không đi theo link. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: false };

/**
 * Ảnh Cloudinary → cắt đúng khổ chia sẻ (Facebook / Zalo: 1200×630; avatar: vuông 600).
 * Ảnh ở nơi khác giữ nguyên.
 */
export function shareImageUrl(url: string, shape: "wide" | "square" = "wide") {
  const t =
    shape === "wide"
      ? "c_fill,g_auto,w_1200,h_630,f_jpg,q_auto"
      : "c_fill,g_face,w_600,h_600,f_jpg,q_auto";
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)
    ? url.replace("/image/upload/", `/image/upload/${t}/`)
    : url;
}

/** URL tuyệt đối từ đường dẫn tương đối (JSON-LD, sitemap cần URL đầy đủ). */
export const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path)
    ? path
    : `${DOMAIN}${path.startsWith("/") ? "" : "/"}${path}`;

/** Cắt mô tả ~160 ký tự (độ dài Google thường hiển thị). */
export const clampDescription = (text: string, max = 160) => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max
    ? clean
    : `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

/** Bỏ thẻ HTML (nội dung câu hỏi lưu dạng HTML). */
export const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

type PageMetadataInput = {
  /** Tiêu đề trang (gắn hậu tố "| Tên site" theo template). */
  title?: string;
  /** Tiêu đề đầy đủ, không gắn hậu tố (trang chủ). */
  absoluteTitle?: string;
  description?: string;
  /** Đường dẫn chuẩn (canonical), vd "/example". */
  path?: string;
  image?: { url: string; width?: number; height?: number; alt?: string } | null;
  type?: "website" | "article" | "profile";
  /** "summary" = thẻ nhỏ ảnh vuông (avatar); mặc định thẻ ảnh lớn. */
  twitterCard?: "summary" | "summary_large_image";
  noIndex?: boolean;
};

/** Metadata đầy đủ cho 1 trang: title, mô tả, canonical, Open Graph, Twitter, robots. */
export function pageMetadata({
  title,
  absoluteTitle,
  description = SITE.description,
  path,
  image,
  type = "website",
  twitterCard = "summary_large_image",
  noIndex = false,
}: PageMetadataInput = {}): Metadata {
  const shareTitle =
    absoluteTitle ?? (title ? `${title} | ${SITE.name}` : SITE.title);
  const img = image ?? { ...SITE.ogImage, alt: SITE.name };

  return {
    ...(absoluteTitle
      ? { title: { absolute: absoluteTitle } }
      : title
        ? { title }
        : {}),
    description,
    ...(path && { alternates: { canonical: path } }),
    openGraph: {
      type,
      locale: SITE.locale,
      siteName: SITE.name,
      title: shareTitle,
      description,
      ...(path && { url: path }),
      images: [img],
    },
    twitter: {
      card: twitterCard,
      title: shareTitle,
      description,
      images: [img.url],
    },
    ...(noIndex && { robots: NO_INDEX }),
  };
}
