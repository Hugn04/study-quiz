import { cache } from "react";

import { serverGet } from "@/fetches/serverRequest";
import type { UserProfile } from "@/types/auth";
import type {
  Contest,
  MyScore,
  Pagegination,
  Score,
  Sector,
} from "@/types/exam";
import profilePath from "@/utils/profilePath";

/** `examples` công khai; 2 loại còn lại là của người dùng đang đăng nhập. */
export type ExamListUrl =
  | "examples"
  | "users/me/examples"
  | "users/me/favorites";

export type ExamFilter = {
  search: string;
  sector: string;
  orderBy: string;
  sort: string;
};

/** Danh sách đề (có lọc + trang). */
export function getExamList(
  url: ExamListUrl,
  filter: ExamFilter,
  page: string,
) {
  return serverGet<Pagegination>(url, { ...filter, page });
}

export function getSectors() {
  return serverGet<Sector[]>("sectors");
}

/**
 * Dữ liệu trang xem trước đề. Bọc `cache` để `generateMetadata` và page dùng chung
 * 1 lần gọi trong cùng request.
 */
export const getExamPreview = cache(async (subject: string) => {
  const [scoreRes, contest] = await Promise.all([
    serverGet<{ scores: Score[]; user_score: MyScore | null }>(
      `examples/${subject}/scores`,
    ),
    serverGet<Contest>(`examples/${subject}`),
  ]);
  if (!scoreRes || !contest) return null;
  return {
    scores: scoreRes.scores,
    myScore: scoreRes.user_score,
    contest,
  };
});

/** `emailParam` dạng `@name!id` hoặc `@this` (đã decode). */
export const getProfile = cache(async (emailParam: string) =>
  serverGet<UserProfile>(profilePath(emailParam)),
);
