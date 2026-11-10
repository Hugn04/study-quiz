"use client";

import { Search, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import Button from "@/components/Button";
import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import EmptyExamState from "@/components/EmptyExamState";
import Select from "@/components/Select";
import request from "@/fetches/request";
import type { ExamListUrl } from "@/services/exam";
import type { Example, Links, Pagegination, Sector } from "@/types/exam";
import {
  findSize,
  findSort,
  isFiltered,
  parseExamQuery,
  SIZE_OPTIONS,
  SORT_OPTIONS,
  toApiParams,
  toSearchParams,
  type ExamQuery,
  type SizeOption,
  type SortOption,
} from "@/utils/examFilter";

type Page = {
  prevPageUrl: string | null;
  nextPageUrl: string | null;
  groupPage: Links[];
  total: number;
};

type PageExampleProps = {
  url: ExamListUrl;
  /** Trang đầu đã fetch ở server (SSR). `null` → client tự fetch như bản CSR. */
  initialData?: Pagegination | null;
  initialSectors?: Sector[] | null;
};

/** Gõ xong bao lâu mới tìm. */
const SEARCH_DEBOUNCE = 400;

const toPage = (example: Pagegination): Page => ({
  prevPageUrl: example.prev_page_url,
  nextPageUrl: example.next_page_url,
  // Bỏ link "« Previous" và "Next »" ở 2 đầu.
  groupPage: example.links.slice(1, -1),
  total: example.total,
});

/** Khóa bộ lọc + trang → biết dữ liệu hiện có ứng với truy vấn nào. */
const queryKey = (query: ExamQuery, page: string) =>
  JSON.stringify({ ...query, page });

const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="flex h-7 items-center gap-1 rounded-full border border-solid border-primary/30 bg-primary/8 pr-1 pl-3 text-primary">
      <span className="max-w-[12rem] truncate text-xs font-medium">
        {label}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Bỏ lọc ${label}`}
        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-primary/70 hover:bg-primary/15 hover:text-primary"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

/** Danh sách đề thi có lọc + phân trang (dùng cho /example, /myexam, /my-favorite). */
export default function PageExample({
  url = "users/me/favorites",
  initialData = null,
  initialSectors = null,
}: PageExampleProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // URL là nguồn sự thật của bộ lọc → F5 / chia sẻ link vẫn giữ nguyên.
  const query = parseExamQuery((key) => searchParams.get(key));
  const currentPage = searchParams.get("page") ?? "1";

  const [page, setPage] = useState<Page>(() =>
    initialData
      ? toPage(initialData)
      : { prevPageUrl: null, nextPageUrl: null, groupPage: [], total: 0 },
  );
  const [sectorList, setSectorList] = useState<Sector[]>(initialSectors ?? []);
  const [listMyExample, setListMyExample] = useState<Example[]>(
    initialData?.data ?? [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [searchText, setSearchText] = useState(query.search);
  // Tăng lên để dựng lại các dropdown khi bộ lọc bị đổi từ ngoài (xoá chip / xoá hết).
  const [resetKey, setResetKey] = useState(0);

  /** Đổi bộ lọc → ghi URL và quay về trang 1. */
  const updateQuery = (patch: Partial<ExamQuery>) => {
    const next = { ...query, ...patch };
    if (queryKey(next, "1") === queryKey(query, currentPage)) return;
    const qs = toSearchParams(next).toString();
    // History API thay vì router.push: chỉ đổi URL (useSearchParams vẫn cập nhật)
    // để client tự fetch, không render lại cả page ở server.
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  };

  const clearFilter = (patch: Partial<ExamQuery>) => {
    if ("search" in patch) setSearchText(patch.search ?? "");
    updateQuery(patch);
    setResetKey((k) => k + 1);
  };

  // Gõ tìm kiếm: chờ ngừng gõ rồi mới lọc.
  useEffect(() => {
    if (searchText.trim() === query.search.trim()) return;
    const id = setTimeout(
      () => updateQuery({ search: searchText }),
      SEARCH_DEBOUNCE,
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const getExample = async (pageNumber = currentPage) => {
    setIsLoading(true);
    try {
      const { data } = await request.get<Pagegination>(url, {
        params: { ...toApiParams(query), page: pageNumber },
      });
      setPage(toPage(data));
      setListMyExample(data.data);
    } catch (error) {
      console.log(error);
      toast("Không thể kết nối tới server");
    } finally {
      setIsLoading(false);
    }
  };

  // Truy vấn đã có dữ liệu: lúc đầu là truy vấn server đã render (nếu có SSR).
  const key = queryKey(query, currentPage);
  const loadedKey = useRef<string | null>(initialData ? key : null);
  useEffect(() => {
    // Gọi API khi đổi bộ lọc hoặc trang; bỏ qua nếu đã có dữ liệu cho đúng truy vấn đó
    // (dữ liệu SSR, hoặc effect chạy lại 2 lần ở StrictMode).
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    getExample(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const handleChangeNumberPage = (pageUrl: string) => {
    if (!isValidUrl(pageUrl)) return;
    const pageNumber = new URL(pageUrl).searchParams.get("page") ?? "1";
    const qs = toSearchParams(query, pageNumber).toString();
    window.history.pushState(null, "", qs ? `${pathname}?${qs}` : pathname);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    if (initialSectors) return; // server đã lấy sẵn
    request
      .get<Sector[]>("/sectors")
      .then(({ data }) => setSectorList(data))
      .catch(console.log);
  }, [initialSectors]);

  const currentSector = sectorList.find((s) => s.slug === query.sector);
  const currentSize = findSize(query.size);
  const filtered = isFiltered(query);

  return (
    <div className="flex h-full w-full flex-1 flex-col overflow-hidden bg-surface shadow-[0_0.625rem_0.625rem_0.25rem_rgba(0,0,0,0.04)]">
      {/* ---------- Thanh lọc ---------- */}
      <div className="flex flex-wrap items-center gap-3 border-b border-solid border-disable px-6 py-4 xsm:px-4">
        <label className="relative flex min-w-[14rem] flex-1 items-center xlg:basis-full">
          <Search className="pointer-events-none absolute left-3 size-4 text-text/40" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => {
              // Enter → tìm ngay, không chờ debounce.
              if (e.key === "Enter") updateQuery({ search: searchText });
            }}
            placeholder="Tìm theo tên đề hoặc tên tác giả..."
            aria-label="Tìm kiếm đề thi"
            className="h-11 w-full rounded-lg border border-solid border-disable bg-surface pr-9 pl-9 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 focus:border-primary focus:ring-3 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => clearFilter({ search: "" })}
              aria-label="Xoá từ khoá"
              className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-text/50 hover:bg-theme hover:text-text"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-3 xsm:grid xsm:w-full xsm:grid-cols-2">
          {/* Chờ có danh sách ngành mới dựng, để không xoá nhầm ?sector= trên URL. */}
          {sectorList.length > 0 || !query.sector ? (
            <Select<Sector>
              key={`sector-${resetKey}-${sectorList.length}`}
              className="w-52 xsm:w-full"
              searchable
              canClose
              items={sectorList}
              defaultValue={currentSector}
              placeholder="Tất cả ngành"
              filter={(items, q) =>
                items.filter((i) =>
                  i.name.toLowerCase().includes(q.toLowerCase()),
                )
              }
              render={(item) => item.name}
              onSelect={(item) => updateQuery({ sector: item?.slug ?? "" })}
            />
          ) : (
            <div className="h-11 w-52 animate-pulse rounded-lg bg-theme xsm:w-full" />
          )}
          <Select<SizeOption>
            key={`size-${resetKey}`}
            className="w-44 xsm:w-full"
            canClose
            items={[...SIZE_OPTIONS]}
            defaultValue={currentSize}
            placeholder="Mọi số câu"
            render={(item) => item.name}
            onSelect={(item) => updateQuery({ size: item?.key ?? "" })}
          />
          <Select<SortOption>
            key={`sort-${resetKey}`}
            className="w-48 xsm:col-span-2 xsm:w-full"
            items={[...SORT_OPTIONS]}
            defaultValue={findSort(query.sort)}
            placeholder="Sắp xếp"
            render={(item) => item.name}
            onSelect={(item) => item && updateQuery({ sort: item.key })}
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-theme">
        {/* ---------- Kết quả + bộ lọc đang bật ---------- */}
        {(filtered || page.total > 0) && (
          <div className="flex flex-wrap items-center gap-2 px-6 pt-5 xsm:px-4 xsm:pt-4">
            <span className="mr-1 text-sm text-text/60">
              {isLoading ? (
                "Đang tìm..."
              ) : (
                <>
                  {filtered ? "Tìm thấy " : ""}
                  <b className="text-sm font-semibold text-text">
                    {page.total}
                  </b>{" "}
                  đề thi
                </>
              )}
            </span>
            {query.search.trim() && (
              <FilterChip
                label={`“${query.search.trim()}”`}
                onRemove={() => clearFilter({ search: "" })}
              />
            )}
            {query.sector && (
              <FilterChip
                label={currentSector?.name ?? query.sector}
                onRemove={() => clearFilter({ sector: "" })}
              />
            )}
            {currentSize && (
              <FilterChip
                label={currentSize.name}
                onRemove={() => clearFilter({ size: "" })}
              />
            )}
            {filtered && (
              <button
                type="button"
                onClick={() =>
                  clearFilter({ search: "", sector: "", size: "" })
                }
                className="cursor-pointer border-none bg-transparent px-1 text-xs font-medium text-text/60 hover:text-primary hover:underline"
              >
                Xoá bộ lọc
              </button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className={EXAM_GRID_CLASS}>
            {Array.from({ length: 6 }, (_, i) => (
              <CardExample key={i} />
            ))}
          </div>
        ) : listMyExample.length === 0 ? (
          <EmptyExamState url={url} filtered={filtered} />
        ) : (
          <div className={EXAM_GRID_CLASS}>
            {listMyExample.map((example, index) => (
              <CardExample
                getExample={() => getExample()}
                // key theo id → đổi trang/bộ lọc thì card mới chạy lại animation xuất hiện.
                key={example.id}
                index={index}
                example={example}
                myExample={url === "users/me/examples"}
              />
            ))}
          </div>
        )}
      </div>
      <div className="flex w-full justify-between border-t border-solid border-disable px-8 py-2">
        <Button
          variant="primary"
          disable={!page.prevPageUrl}
          onClick={() => {
            if (page.prevPageUrl) handleChangeNumberPage(page.prevPageUrl);
          }}
        >
          Trang trước
        </Button>
        <div className="flex flex-wrap items-center justify-center xsm:hidden">
          {page.groupPage?.map((item, index) => (
            <Button
              disable={item.active || item.label === "..."}
              variant="primary"
              key={index}
              onClick={() => {
                if (item.url) handleChangeNumberPage(item.url);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Button
          variant="primary"
          disable={!page.nextPageUrl}
          onClick={() => {
            if (page.nextPageUrl) handleChangeNumberPage(page.nextPageUrl);
          }}
        >
          Trang tiếp
        </Button>
      </div>
    </div>
  );
}
