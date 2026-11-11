import { cacheLife, cacheTag } from "next/cache";

import { publicGet } from "@/fetches/publicRequest";
import type { Pagegination, SiteStats, TrendingExample } from "@/types/exam";

/*
 * Dữ liệu trang chủ: công khai, giống nhau cho mọi người → `'use cache'` để render
 * thẳng vào HTML (không stream skeleton). Làm mới mỗi ~1 phút (cacheLife "minutes");
 * xóa ngay bằng revalidateTag("home").
 *
 * Chỉ CACHE KẾT QUẢ THÀNH CÔNG: hàm cache throw khi API lỗi (không bị lưu), `safe`
 * bắt lỗi ở ngoài → section hiện thông báo, request sau thử lại API.
 */

async function cachedTrending(limit: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  return publicGet<{ month: string; data: TrendingExample[] }>(
    "examples/trending",
    { limit },
  );
}

async function cachedStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  return publicGet<SiteStats>("stats");
}

async function cachedLatest(limit: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  return publicGet<Pagegination>("examples", {
    orderBy: "created_at",
    sort: "desc",
    per_page: limit,
  });
}

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    console.error("[home]", error instanceof Error ? error.message : error);
    return null;
  }
}

export const getTrending = (limit = 8) => safe(() => cachedTrending(limit));
export const getSiteStats = () => safe(cachedStats);
export const getLatestExams = (limit = 8) => safe(() => cachedLatest(limit));
