import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";

import ROUTES from "@/configs/routes";
import { absoluteUrl } from "@/configs/seo";
import { publicGet } from "@/fetches/publicRequest";

type SitemapExam = { slug: string; updated_at: string; image: string | null };

/**
 * Đề cho sitemap (API gọn `sitemap/examples`: đề công khai, ≥ 5 câu) — cache vài giờ,
 * sitemap không cần thời gian thực.
 */
async function sitemapExams() {
  "use cache";
  cacheLife("hours");
  return publicGet<SitemapExam[]>("sitemap/examples");
}

/** Ảnh trong sitemap phải là URL tuyệt đối http(s). */
const imageUrl = (src: string | null) => {
  if (!src) return null;
  const url = absoluteUrl(src);
  return /^https?:\/\//.test(url) ? url : null;
};

/** Trang công khai: trang chủ, danh sách đề và từng trang xem trước đề. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let exams: SitemapExam[] = [];
  try {
    exams = await sitemapExams();
  } catch (error) {
    // API lỗi → vẫn trả sitemap các trang cố định (lần sau thử lại vì lỗi không bị cache).
    console.error("[sitemap]", error instanceof Error ? error.message : error);
  }
  // Trang chủ / danh sách đổi khi có đề mới hoặc đề được sửa.
  const newest = exams[0]?.updated_at;

  return [
    {
      url: absoluteUrl("/"),
      ...(newest && { lastModified: newest }),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl(ROUTES.exam),
      ...(newest && { lastModified: newest }),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...exams.map((exam) => {
      const image = imageUrl(exam.image);
      return {
        url: absoluteUrl(ROUTES.previewExample(exam.slug)),
        lastModified: exam.updated_at,
        changeFrequency: "weekly" as const,
        priority: 0.8,
        ...(image && { images: [image] }),
      };
    }),
  ];
}
