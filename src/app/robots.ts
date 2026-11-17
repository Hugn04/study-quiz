import type { MetadataRoute } from "next";

import { absoluteUrl, ALLOW_INDEX } from "@/configs/seo";

/**
 * Cho phép index trang công khai (trang chủ, danh sách đề, xem trước đề); chặn trang cần
 * đăng nhập / thao tác. Dev / chưa có tên miền thật (ALLOW_INDEX = false) → chặn toàn bộ.
 */
export default function robots(): MetadataRoute.Robots {
  if (!ALLOW_INDEX) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        // Trang làm bài (/exams/<slug>/take) — trang xem đề /exams/<slug> vẫn được index.
        "/exams/*/take",
        "/my-exams",
        "/favorites",
        "/done-exams",
        "/profile/",
        "/change-password",
        "/verify-email",
        "/test",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
