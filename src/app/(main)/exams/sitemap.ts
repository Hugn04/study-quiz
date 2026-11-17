import type { MetadataRoute } from "next";

import ROUTES from "@/configs/routes";
import { absoluteUrl } from "@/configs/seo";
import { getSitemapExams, sitemapImageUrl } from "@/services/sitemap";

/**
 * GET /exams/sitemap.xml — trang xem từng đề (/exams/<slug>): đề công khai có ≥ 5 câu,
 * kèm ảnh bìa (Google Images) và thời điểm sửa nội dung gần nhất.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const exams = await getSitemapExams();
  return exams.map((exam) => {
    const image = sitemapImageUrl(exam.image);
    return {
      url: absoluteUrl(ROUTES.examDetail(exam.slug)),
      lastModified: exam.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      ...(image && { images: [image] }),
    };
  });
}
