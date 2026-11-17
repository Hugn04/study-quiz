import { cacheLife } from "next/cache";

import { absoluteUrl } from "@/configs/seo";
import { publicGet } from "@/fetches/publicRequest";

export type SitemapExam = {
  slug: string;
  updated_at: string;
  image: string | null;
};

/**
 * Đề cho sitemap (API gọn `sitemap/examples`: đề công khai, ≥ 5 câu, mới sửa trước) —
 * cache vài giờ, sitemap không cần thời gian thực.
 */
async function fetchSitemapExams() {
  "use cache";
  cacheLife("hours");
  return publicGet<SitemapExam[]>("sitemap/examples");
}

/** Như trên nhưng API lỗi → mảng rỗng (lỗi không bị cache → lần sau thử lại). */
export async function getSitemapExams(): Promise<SitemapExam[]> {
  try {
    return await fetchSitemapExams();
  } catch (error) {
    console.error("[sitemap]", error instanceof Error ? error.message : error);
    return [];
  }
}

/** Ảnh trong sitemap phải là URL tuyệt đối http(s). */
export function sitemapImageUrl(src: string | null) {
  if (!src) return null;
  const url = absoluteUrl(src);
  return /^https?:\/\//.test(url) ? url : null;
}
