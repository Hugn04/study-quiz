/**
 * Bộ lọc danh sách đề: dùng chung cho server (ExamList, SSR) và client (PageExample)
 * để URL ↔ bộ lọc ↔ tham số API luôn khớp nhau.
 *
 * URL:  ?search=mạng&sector=cntt&size=30-60&sort=newest&page=2
 * API:  ?search=mạng&sector=cntt&min_questions=30&max_questions=60&orderBy=created_at&sort=desc
 */

export const SORT_OPTIONS = [
  {
    key: "popular",
    name: "Phổ biến nhất",
    orderBy: "count_test",
    sort: "desc",
  },
  { key: "newest", name: "Mới nhất", orderBy: "created_at", sort: "desc" },
  {
    key: "liked",
    name: "Nhiều lượt thích",
    orderBy: "count_like",
    sort: "desc",
  },
  {
    key: "questions",
    name: "Nhiều câu hỏi nhất",
    orderBy: "num_question",
    sort: "desc",
  },
  { key: "name", name: "Tên A → Z", orderBy: "name", sort: "asc" },
] as const;

export const SIZE_OPTIONS = [
  { key: "lt30", name: "Dưới 30 câu", max: 29 },
  { key: "30-60", name: "30 – 60 câu", min: 30, max: 60 },
  { key: "gt60", name: "Trên 60 câu", min: 61 },
] as const satisfies readonly {
  key: string;
  name: string;
  min?: number;
  max?: number;
}[];

export type SortKey = (typeof SORT_OPTIONS)[number]["key"];
export type SizeKey = (typeof SIZE_OPTIONS)[number]["key"];
export type SortOption = (typeof SORT_OPTIONS)[number];
export type SizeOption = (typeof SIZE_OPTIONS)[number];

export type ExamQuery = {
  search: string;
  /** slug ngành, "" = mọi ngành */
  sector: string;
  /** "" = mọi số câu */
  size: SizeKey | "";
  sort: SortKey;
};

export const DEFAULT_SORT: SortKey = "popular";

export const findSort = (key: string) =>
  SORT_OPTIONS.find((o) => o.key === key) ?? SORT_OPTIONS[0];
export const findSize = (key: string) =>
  SIZE_OPTIONS.find((o) => o.key === key);

/** Đọc bộ lọc từ query string (giá trị lạ → mặc định). */
export function parseExamQuery(
  get: (key: string) => string | null | undefined,
): ExamQuery {
  return {
    search: get("search") ?? "",
    sector: get("sector") ?? "",
    size: findSize(get("size") ?? "")?.key ?? "",
    sort: findSort(get("sort") ?? "").key,
  };
}

/** Bộ lọc → tham số gửi API Laravel. */
/** Số đề mỗi trang (gửi lên API qua `per_page`). */
export const EXAM_PAGE_SIZE = 16;

export function toApiParams(query: ExamQuery): Record<string, string> {
  const sort = findSort(query.sort);
  const size = findSize(query.size);
  const params: Record<string, string> = {
    orderBy: sort.orderBy,
    sort: sort.sort,
    per_page: String(EXAM_PAGE_SIZE),
  };
  if (query.search.trim()) params.search = query.search.trim();
  if (query.sector) params.sector = query.sector;
  if (size && "min" in size) params.min_questions = String(size.min);
  if (size && "max" in size) params.max_questions = String(size.max);
  return params;
}

/** Bộ lọc + trang → query string của URL (bỏ giá trị mặc định cho gọn). */
export function toSearchParams(query: ExamQuery, page = "1") {
  const params = new URLSearchParams();
  if (query.search.trim()) params.set("search", query.search.trim());
  if (query.sector) params.set("sector", query.sector);
  if (query.size) params.set("size", query.size);
  if (query.sort !== DEFAULT_SORT) params.set("sort", query.sort);
  if (page !== "1") params.set("page", page);
  return params;
}

export const isFiltered = (query: ExamQuery) =>
  !!query.search.trim() || !!query.sector || !!query.size;
