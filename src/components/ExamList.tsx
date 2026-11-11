import { Suspense } from "react";

import PageExample, { ExamListSkeleton } from "@/components/PageExample";
import { getExamList, getSectors, type ExamListUrl } from "@/services/exam";
import { parseExamQuery } from "@/utils/examFilter";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/** Fetch trang đầu ở server rồi giao cho PageExample (client) xử lý lọc / phân trang. */
async function ExamListData({
  url,
  searchParams,
}: {
  url: ExamListUrl;
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  // Cùng cách đọc URL với PageExample (utils/examFilter).
  const query = parseExamQuery((key) => first(sp[key]));
  const page = first(sp.page) ?? "1";

  const [initialData, initialSectors] = await Promise.all([
    getExamList(url, query, page),
    getSectors(),
  ]);

  return (
    <PageExample
      url={url}
      initialData={initialData}
      initialSectors={initialSectors}
    />
  );
}

/**
 * Danh sách đề render ở server (SSR) — dùng cho /example, /myexam, /my-favorite.
 * Đọc searchParams + cookie (dữ liệu runtime) nên bọc <Suspense> theo Cache Components.
 */
export default function ExamList({
  url,
  searchParams,
}: {
  url: ExamListUrl;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<ExamListSkeleton />}>
      <ExamListData url={url} searchParams={searchParams} />
    </Suspense>
  );
}
