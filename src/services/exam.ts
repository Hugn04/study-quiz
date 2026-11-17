import { cache } from "react";

import { serverGet } from "@/fetches/serverRequest";
import type { ExamPreview, MyScore, Score } from "@/types/exam";

/** `examples` công khai; các loại còn lại là của người dùng đang đăng nhập. */
export type ExamListUrl =
  | "examples"
  | "users/me/examples"
  | "users/me/favorites"
  | "users/me/done-examples";

/**
 * Dữ liệu trang xem trước đề (API công khai: khách + Google xem được; đã đăng nhập thì có
 * thêm điểm của tôi / trạng thái thích). Bọc `cache` để `generateMetadata` và page dùng chung
 * 1 lần gọi trong cùng request.
 */
export const getExamPreview = cache(async (slug: string) => {
  const [scoreRes, exam] = await Promise.all([
    serverGet<{ scores: Score[]; user_score: MyScore | null }>(
      `examples/${slug}/leaderboard`,
    ),
    serverGet<ExamPreview>(`examples/${slug}/preview`),
  ]);
  if (!exam) return null;
  return {
    scores: scoreRes?.scores ?? [],
    myScore: scoreRes?.user_score ?? null,
    exam,
  };
});
