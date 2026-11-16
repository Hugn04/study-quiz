import { Suspense } from "react";

import PageExample, { ExamListSkeleton } from "@/components/PageExample";
import type { ExamListUrl } from "@/services/exam";

/**
 * Danh sách đề (/example, /myexam, /my-favorite) — render phía CLIENT: trang hiện khung
 * ngay, PageExample tự gọi API theo URL (?search, ?sector, ?page...). Chỉ trang chủ và
 * trang xem trước đề mới SSR dữ liệu.
 * Suspense: PageExample đọc useSearchParams (Cache Components yêu cầu ranh giới).
 */
export default function ExamList({
  url,
  title,
}: {
  url: ExamListUrl;
  /** Tiêu đề trang (h1 ẩn cho SEO / trình đọc màn hình — giao diện chỉ có thanh lọc). */
  title: string;
}) {
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <Suspense fallback={<ExamListSkeleton />}>
        <PageExample url={url} />
      </Suspense>
    </>
  );
}
