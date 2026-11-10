import { Suspense } from "react";

import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import PageExample from "@/components/PageExample";
import {
  getExamList,
  getSectors,
  type ExamFilter,
  type ExamListUrl,
} from "@/services/exam";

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
  // Cùng giá trị mặc định với state bộ lọc trong PageExample.
  const filter: ExamFilter = {
    search: first(sp.search) ?? "",
    sector: first(sp.sector) ?? "",
    orderBy: first(sp.orderBy) ?? "count_test",
    sort: first(sp.sort) ?? "desc",
  };
  const page = first(sp.page) ?? "1";

  const [initialData, initialSectors] = await Promise.all([
    getExamList(url, filter, page),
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

function ExamListSkeleton() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Chỗ của thanh lọc (giữ đúng chiều cao để không giật layout khi stream xong). */}
      <div className="h-[4.75rem] flex-none border-b border-solid border-disable bg-surface" />
      <div className="flex-1 overflow-hidden bg-theme">
        <div className={EXAM_GRID_CLASS}>
          {Array.from({ length: 6 }, (_, i) => (
            <CardExample key={i} />
          ))}
        </div>
      </div>
    </div>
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
