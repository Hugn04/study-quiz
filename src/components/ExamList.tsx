import { Suspense } from "react";

import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import PageExample from "@/components/PageExample";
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
