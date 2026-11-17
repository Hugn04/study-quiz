import type { MetadataRoute } from "next";

import ROUTES from "@/configs/routes";
import { absoluteUrl } from "@/configs/seo";
import { getSitemapExams } from "@/services/sitemap";

/**
 * GET /pages/sitemap.xml — các trang cố định được index: trang chủ + danh sách đề.
 *
 * Cố ý KHÔNG có: /login, /register (noindex), /profile/* (noindex, cần đăng nhập),
 * /my-exams, /favorites, /exams/<slug>/take (robots chặn), /exams?sector=… (canonical
 * trỏ về /exams → đưa vào sẽ mâu thuẫn canonical).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Hai trang này đổi nội dung khi có đề mới / đề được sửa.
  const newest = (await getSitemapExams())[0]?.updated_at;
  const lastModified = newest ? { lastModified: newest } : {};

  return [
    {
      url: absoluteUrl(ROUTES.home),
      ...lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl(ROUTES.exams),
      ...lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];
}
