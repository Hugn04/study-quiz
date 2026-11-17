"use client";

import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import CardExample, { EXAM_GRID_CLASS } from "@/components/CardExample";
import EmptyExamState from "@/components/EmptyExamState";
import Select from "@/components/Select";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import request, { isSessionError } from "@/fetches/request";
import useBreakPoint from "@/hooks/useBreakPoint";
import { cn } from "@/lib/utils";
import type { ExamListUrl } from "@/services/exam";
import type { Example, Links, Pagegination, Sector } from "@/types/exam";
import {
  DEFAULT_SORT,
  EXAM_PAGE_SIZE,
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

/** Danh sách cố định thứ tự (đề làm gần nhất lên đầu) → ẩn ô sắp xếp. */
const isSortable = (url: ExamListUrl) => url !== "users/me/done-examples";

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
    <span className="flex h-7 max-w-full items-center gap-1 rounded-full border border-solid border-primary/30 bg-primary/8 pr-1 pl-3 text-primary xsm:h-8">
      <span className="max-w-[12rem] truncate text-xs font-medium xsm:max-w-[14rem] xsm:text-sm">
        {label}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Bỏ lọc ${label}`}
        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-primary/70 hover:bg-primary/15 hover:text-primary xsm:h-7 xsm:w-7"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

type DrawerFilter = Pick<ExamQuery, "sector" | "size" | "sort">;

function OptionChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3.5 transition-colors",
        selected
          ? "border-primary bg-primary/10 text-primary"
          : "border-disable bg-surface text-text active:bg-theme",
      )}
    >
      {selected && <Check className="size-3.5 shrink-0" />}
      <span className="truncate text-sm font-medium">{children}</span>
    </button>
  );
}

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-text/70">{title}</h3>
      {children}
    </section>
  );
}

/** Nội dung drawer: chỉ mount khi mở → bản nháp luôn lấy lại từ URL. */
function FilterDrawerBody({
  query,
  sectorList,
  sortable,
  onApply,
}: {
  query: ExamQuery;
  sectorList: Sector[];
  sortable: boolean;
  onApply: (filter: DrawerFilter) => void;
}) {
  const [draft, setDraft] = useState<DrawerFilter>({
    sector: query.sector,
    size: query.size,
    sort: query.sort,
  });
  // Đổi khi "Xoá lọc" → Select (uncontrolled) dựng lại với giá trị trống.
  const [resetKey, setResetKey] = useState(0);
  const patch = (p: Partial<DrawerFilter>) => setDraft((d) => ({ ...d, ...p }));

  const isDefault = !draft.sector && !draft.size && draft.sort === DEFAULT_SORT;

  return (
    <>
      <div className="flex max-h-[55dvh] flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-2">
        {/* Ngành rất nhiều → dùng Select có ô tìm thay vì liệt kê chip. */}
        <FilterGroup title="Ngành">
          <Select<Sector>
            key={`drawer-sector-${resetKey}`}
            className="w-full"
            inline
            searchable
            canClose
            items={sectorList}
            defaultValue={sectorList.find((s) => s.slug === draft.sector)}
            placeholder="Tất cả ngành"
            filter={(items, q) =>
              items.filter((i) =>
                i.name.toLowerCase().includes(q.toLowerCase()),
              )
            }
            render={(item) => item.name}
            onSelect={(item) => patch({ sector: item?.slug ?? "" })}
          />
        </FilterGroup>

        <FilterGroup title="Số câu hỏi">
          <div className="flex flex-wrap gap-2">
            <OptionChip
              selected={!draft.size}
              onClick={() => patch({ size: "" })}
            >
              Mọi số câu
            </OptionChip>
            {SIZE_OPTIONS.map((o) => (
              <OptionChip
                key={o.key}
                selected={draft.size === o.key}
                onClick={() => patch({ size: o.key })}
              >
                {o.name}
              </OptionChip>
            ))}
          </div>
        </FilterGroup>

        {sortable && (
          <FilterGroup title="Sắp xếp">
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((o) => (
                <OptionChip
                  key={o.key}
                  selected={draft.sort === o.key}
                  onClick={() => patch({ sort: o.key })}
                >
                  {o.name}
                </OptionChip>
              ))}
            </div>
          </FilterGroup>
        )}
      </div>

      <DrawerFooter className="flex-row gap-2 border-t border-solid border-disable px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          disabled={isDefault}
          onClick={() => {
            setDraft({ sector: "", size: "", sort: DEFAULT_SORT });
            setResetKey((k) => k + 1);
          }}
          className="flex h-10 flex-1 cursor-pointer items-center justify-center rounded-lg border border-solid border-disable bg-surface text-text disabled:cursor-default disabled:opacity-50"
        >
          <span className="text-sm font-semibold">Xoá lọc</span>
        </button>
        <DrawerClose asChild>
          <button
            type="button"
            onClick={() => onApply(draft)}
            className="flex h-10 flex-1 cursor-pointer items-center justify-center rounded-lg border-none bg-primary text-white"
          >
            <span className="text-sm font-semibold text-white">Áp dụng</span>
          </button>
        </DrawerClose>
      </DrawerFooter>
    </>
  );
}

/** Bộ lọc dạng bottom drawer cho mobile (desktop vẫn dùng các dropdown). */
function FilterDrawer({
  open,
  onOpenChange,
  query,
  sectorList,
  sortable,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: ExamQuery;
  sectorList: Sector[];
  sortable: boolean;
  onApply: (filter: DrawerFilter) => void;
}) {
  return (
    // body là flex h-dvh overflow-hidden → không scale nền.
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      shouldScaleBackground={false}
    >
      <DrawerContent className="max-h-[80dvh] rounded-t-2xl border-disable bg-surface text-text">
        <DrawerHeader className="px-4 pt-1 pb-2 text-left">
          <DrawerTitle className="text-base font-semibold">Bộ lọc</DrawerTitle>
          <DrawerDescription className="sr-only">
            Lọc theo ngành, số câu hỏi và cách sắp xếp.
          </DrawerDescription>
        </DrawerHeader>
        <FilterDrawerBody
          query={query}
          sectorList={sectorList}
          sortable={sortable}
          onApply={onApply}
        />
      </DrawerContent>
    </Drawer>
  );
}

// Dùng chung cho bản thật và skeleton → skeleton luôn khớp kích thước, không giật layout.
const FILTER_BAR_CLASS =
  "flex flex-wrap items-center gap-3 border-b border-solid border-disable px-6 py-4 xsm:flex-nowrap xsm:gap-2 xsm:px-3 xsm:py-3";
const SEARCH_BOX_CLASS =
  "relative flex min-w-[14rem] flex-1 items-center xlg:basis-full xsm:min-w-0 xsm:basis-auto";
const RESULT_ROW_CLASS =
  "flex flex-wrap items-center gap-2 px-6 pt-5 xsm:px-4 xsm:pt-4";
// Mobile: chừa vùng an toàn đáy (thanh home iOS).
const PAGINATION_CLASS =
  "flex w-full items-center justify-center gap-1.5 border-t border-solid border-disable bg-surface px-8 py-1.5 xsm:justify-between xsm:px-3 xsm:pb-[max(0.375rem,env(safe-area-inset-bottom))]";

const pageButtonClass =
  "flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors disabled:cursor-default xsm:h-9 xsm:min-w-9";

/** Phân trang: desktop hiện dãy số, mobile chỉ "Trang x / n" giữa 2 nút mũi tên. */
/** Lưới số trang + ô nhập số trang (dùng chung cho popup desktop và drawer mobile). */
function PagePickerBody({
  current,
  last,
  onPick,
  large,
}: {
  current: number;
  last: number;
  onPick: (page: number) => void;
  /** Mobile: nút to hơn để dễ chạm. */
  large?: boolean;
}) {
  const [value, setValue] = useState("");
  const typed = Number(value);
  const valid = Number.isInteger(typed) && typed >= 1 && typed <= last;
  const itemHeight = large ? "h-11" : "h-9";

  return (
    <>
      <div
        className={cn(
          "grid grid-cols-5 overflow-y-auto overscroll-contain",
          large ? "max-h-[40dvh] gap-2" : "max-h-[12.5rem] gap-1.5",
        )}
      >
        {Array.from({ length: last }, (_, i) => i + 1).map((n) => {
          const active = n === current;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onPick(n)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex cursor-pointer items-center justify-center rounded-lg text-sm transition-colors",
                itemHeight,
                active
                  ? "bg-primary font-semibold text-white"
                  : "bg-theme font-medium text-text/80 hover:bg-primary/10 hover:text-primary",
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
      <form
        className="mt-3 flex gap-2 border-t border-solid border-disable pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onPick(typed);
        }}
      >
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={last}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={`Nhập số trang (1 – ${last})`}
          aria-label="Số trang"
          className={cn(
            "min-w-0 flex-1 rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none placeholder:text-sm placeholder:text-text/40 focus:border-primary",
            itemHeight,
          )}
        />
        <button
          type="submit"
          disabled={!valid}
          className={cn(
            "cursor-pointer rounded-lg bg-primary px-5 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-40",
            itemHeight,
          )}
        >
          Đi
        </button>
      </form>
    </>
  );
}

/**
 * Chọn nhanh trang bất kỳ (dãy số Laravel chỉ có vài trang quanh trang hiện tại).
 * Mobile: bottom drawer; desktop: popup nhỏ cạnh nút "…".
 */
function PagePicker({
  current,
  last,
  toUrl,
  onChange,
  children,
}: {
  current: number;
  last: number;
  toUrl: (page: number) => string;
  onChange: (url: string) => void;
  children: React.ReactNode;
}) {
  const { isMobile } = useBreakPoint();
  const [open, setOpen] = useState(false);
  const pick = (n: number) => {
    setOpen(false);
    if (n !== current) onChange(toUrl(n));
  };

  if (isMobile) {
    return (
      // body là flex h-dvh overflow-hidden → không scale nền.
      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerTrigger asChild>{children}</DrawerTrigger>
        <DrawerContent className="max-h-[80dvh] rounded-t-2xl border-disable bg-surface text-text">
          <DrawerHeader className="px-4 pt-1 pb-2 text-left">
            <DrawerTitle className="text-base font-semibold">
              Chuyển tới trang
            </DrawerTitle>
            <DrawerDescription className="text-sm text-text/60">
              Đang ở trang {current} / {last}
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {/* Mount theo lần mở → ô nhập luôn trống. */}
            {open && (
              <PagePickerBody
                current={current}
                last={last}
                onPick={pick}
                large
              />
            )}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="top"
        sideOffset={8}
        collisionPadding={12}
        className="w-[17rem] rounded-xl border border-solid border-disable bg-surface p-3 text-text shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]"
      >
        <p className="mb-2 text-sm font-semibold">Chuyển tới trang</p>
        <PagePickerBody current={current} last={last} onPick={pick} />
      </PopoverContent>
    </Popover>
  );
}

function Pagination({
  links,
  prevUrl,
  nextUrl,
  onChange,
}: {
  links: Links[];
  prevUrl: string | null;
  nextUrl: string | null;
  onChange: (url: string) => void;
}) {
  // Chỉ 1 trang → không cần thanh phân trang.
  if (!prevUrl && !nextUrl) return null;

  const current = Number(links.find((item) => item.active)?.label ?? 1);
  // Laravel luôn kèm trang cuối trong dãy link.
  const last = Number(
    links.findLast((item) => /^\d+$/.test(item.label))?.label ?? current,
  );
  const baseUrl = links.find((item) => item.url)?.url ?? prevUrl ?? nextUrl;
  const toUrl = (n: number) => {
    const u = new URL(baseUrl ?? "", window.location.origin);
    u.searchParams.set("page", String(n));
    return u.toString();
  };

  const arrow = (dir: "prev" | "next") => {
    const url = dir === "prev" ? prevUrl : nextUrl;
    const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        disabled={!url}
        onClick={() => url && onChange(url)}
        aria-label={dir === "prev" ? "Trang trước" : "Trang tiếp"}
        className={cn(
          pageButtonClass,
          "gap-1 border border-solid border-disable bg-surface px-3 text-text hover:border-primary/50 hover:text-primary disabled:opacity-40 disabled:hover:border-disable disabled:hover:text-text",
        )}
      >
        {dir === "prev" && <Icon className="size-4" />}
        <span className="text-sm font-medium xsm:hidden">
          {dir === "prev" ? "Trước" : "Sau"}
        </span>
        {dir === "next" && <Icon className="size-4" />}
      </button>
    );
  };

  return (
    <nav aria-label="Phân trang" className={PAGINATION_CLASS}>
      {arrow("prev")}
      <div className="flex items-center gap-1 xsm:hidden">
        {links.map((item, index) =>
          item.label === "..." ? (
            <PagePicker
              key={index}
              current={current}
              last={last}
              toUrl={toUrl}
              onChange={onChange}
            >
              <button
                type="button"
                aria-label="Chọn trang"
                className={cn(
                  pageButtonClass,
                  "text-text/50 hover:bg-theme hover:text-primary",
                )}
              >
                …
              </button>
            </PagePicker>
          ) : (
            <button
              key={index}
              type="button"
              disabled={item.active}
              aria-current={item.active ? "page" : undefined}
              onClick={() => item.url && onChange(item.url)}
              className={cn(
                pageButtonClass,
                item.active
                  ? "bg-primary font-semibold text-white"
                  : "text-text/70 hover:bg-theme hover:text-text",
              )}
            >
              {item.label}
            </button>
          ),
        )}
      </div>
      {/* Mobile: bấm "Trang x / n" để chọn trang. */}
      <PagePicker
        current={current}
        last={last}
        toUrl={toUrl}
        onChange={onChange}
      >
        <button
          type="button"
          aria-label={`Trang ${current} trên ${last}, bấm để chọn trang`}
          className="hidden h-9 cursor-pointer items-center gap-1 rounded-lg px-3 text-sm text-text/60 transition-colors active:bg-theme xsm:flex"
        >
          Trang
          <b className="text-base font-semibold text-text">{current}</b>
          <span className="text-sm">/ {last}</span>
          <ChevronDown className="size-4 text-text/50" />
        </button>
      </PagePicker>
      {arrow("next")}
    </nav>
  );
}

const skeletonBar = "animate-pulse rounded-lg bg-black/8 dark:bg-white/10";

/** Lưới card skeleton — đủ 1 trang. */
function ExamGridSkeleton() {
  return (
    <div className={EXAM_GRID_CLASS}>
      {Array.from({ length: EXAM_PAGE_SIZE }, (_, i) => (
        <CardExample key={i} />
      ))}
    </div>
  );
}

/** Skeleton cả trang danh sách (lúc stream SSR): thanh lọc, dòng kết quả, lưới, phân trang. */
export function ExamListSkeleton() {
  return (
    <div className="flex h-full w-full flex-1 flex-col overflow-hidden bg-surface shadow-[0_0.625rem_0.625rem_0.25rem_rgba(0,0,0,0.04)]">
      <div className={FILTER_BAR_CLASS}>
        <div className={cn(SEARCH_BOX_CLASS, "h-11", skeletonBar)} />
        <div
          className={cn(
            "hidden h-11 w-[6.5rem] shrink-0 xsm:block",
            skeletonBar,
          )}
        />
        <div className="flex flex-wrap items-center gap-3 xsm:hidden">
          <div className={cn("h-11 w-52", skeletonBar)} />
          <div className={cn("h-11 w-44", skeletonBar)} />
          <div className={cn("h-11 w-48", skeletonBar)} />
        </div>
      </div>
      <div className="flex-1 overflow-hidden bg-theme [scrollbar-gutter:stable_both-edges]">
        <div className={RESULT_ROW_CLASS}>
          <div className={cn("h-5 w-24", skeletonBar)} />
        </div>
        <ExamGridSkeleton />
      </div>
      <div className={PAGINATION_CLASS}>
        <div className={cn("h-8 w-[5.5rem] xsm:h-9 xsm:w-11", skeletonBar)} />
        <div className="flex items-center gap-1 xsm:hidden">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={cn("h-8 w-8", skeletonBar)} />
          ))}
        </div>
        <div className={cn("hidden h-5 w-24 xsm:block", skeletonBar)} />
        <div className={cn("h-8 w-[5.5rem] xsm:h-9 xsm:w-11", skeletonBar)} />
      </div>
    </div>
  );
}

/** Danh sách đề thi có lọc + phân trang (dùng cho /exams, /my-exams, /favorites). */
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
  const [drawerOpen, setDrawerOpen] = useState(false);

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
      // Hết phiên / bị khóa: AuthProvider đã báo + chuyển trang.
      if (!isSessionError(error)) {
        toast(
          (error as { response?: unknown }).response
            ? "Không tải được danh sách đề thi"
            : "Không thể kết nối tới server",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Truy vấn đã có dữ liệu: lúc đầu là truy vấn server đã render (nếu có SSR).
  const key = queryKey(query, currentPage);
  const loadedKey = useRef<string | null>(initialData ? key : null);
  // body không cuộn (h-dvh overflow-hidden) → vùng cuộn thật là khung danh sách.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Gọi API khi đổi bộ lọc hoặc trang; bỏ qua nếu đã có dữ liệu cho đúng truy vấn đó
    // (dữ liệu SSR, hoặc effect chạy lại 2 lần ở StrictMode).
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    // Đổi bộ lọc / trang → về đầu danh sách.
    listRef.current?.scrollTo({ top: 0 });
    getExample(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const handleChangeNumberPage = (pageUrl: string) => {
    if (!isValidUrl(pageUrl)) return;
    const pageNumber = new URL(pageUrl).searchParams.get("page") ?? "1";
    const qs = toSearchParams(query, pageNumber).toString();
    window.history.pushState(null, "", qs ? `${pathname}?${qs}` : pathname);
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
  const sortable = isSortable(url);
  // Số bộ lọc trong drawer đang khác mặc định (không tính ô tìm kiếm).
  const activeCount =
    Number(!!query.sector) +
    Number(!!query.size) +
    Number(sortable && query.sort !== DEFAULT_SORT);

  /** Áp dụng bộ lọc từ drawer → dựng lại dropdown desktop cho khớp URL. */
  const applyDrawer = (patch: DrawerFilter) => {
    updateQuery(patch);
    setResetKey((k) => k + 1);
  };

  return (
    <div className="flex h-full w-full flex-1 flex-col overflow-hidden bg-surface shadow-[0_0.625rem_0.625rem_0.25rem_rgba(0,0,0,0.04)]">
      {/* ---------- Thanh lọc ---------- */}
      {/* Mobile: 1 hàng gọn (ô tìm kiếm + nút Bộ lọc), các dropdown chuyển vào drawer. */}
      <div className={FILTER_BAR_CLASS}>
        <label className={SEARCH_BOX_CLASS}>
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
            className="h-11 w-full rounded-lg border border-solid border-disable bg-surface pr-9 pl-9 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 focus:border-primary focus:ring-3 focus:ring-primary/15 xsm:pr-11 xsm:text-[max(1rem,16px)] xsm:placeholder:text-[0.9375rem] [&::-webkit-search-cancel-button]:hidden"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => clearFilter({ search: "" })}
              aria-label="Xoá từ khoá"
              className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-text/50 hover:bg-theme hover:text-text xsm:right-1 xsm:h-9 xsm:w-9"
            >
              <X className="size-3.5" />
            </button>
          )}
        </label>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={
            activeCount ? `Bộ lọc (${activeCount} đang bật)` : "Bộ lọc"
          }
          className={cn(
            "relative hidden h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-disable bg-surface px-3 text-text transition-colors active:bg-theme xsm:flex",
            activeCount > 0 && "border-primary/50 text-primary",
          )}
        >
          <SlidersHorizontal className="size-4" />
          <span className="text-sm font-medium">Bộ lọc</span>
          {activeCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-white">
              {activeCount}
            </span>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-3 xsm:hidden">
          {/* Chờ có danh sách ngành mới dựng, để không xoá nhầm ?sector= trên URL. */}
          {sectorList.length > 0 || !query.sector ? (
            <Select<Sector>
              key={`sector-${resetKey}-${sectorList.length}`}
              className="w-52"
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
            <div className="h-11 w-52 animate-pulse rounded-lg bg-theme" />
          )}
          <Select<SizeOption>
            key={`size-${resetKey}`}
            className="w-44"
            canClose
            items={[...SIZE_OPTIONS]}
            defaultValue={currentSize}
            placeholder="Mọi số câu"
            render={(item) => item.name}
            onSelect={(item) => updateQuery({ size: item?.key ?? "" })}
          />
          {sortable && (
            <Select<SortOption>
              key={`sort-${resetKey}`}
              className="w-48"
              items={[...SORT_OPTIONS]}
              defaultValue={findSort(query.sort)}
              placeholder="Sắp xếp"
              render={(item) => item.name}
              onSelect={(item) => item && updateQuery({ sort: item.key })}
            />
          )}
        </div>
      </div>

      {/* Chừa chỗ thanh cuộn cả 2 bên → lưới card luôn nằm giữa, không nhảy khi có/không cuộn. */}
      <div
        ref={listRef}
        className="flex-1 overflow-auto bg-theme [scrollbar-gutter:stable_both-edges]"
      >
        {/* ---------- Kết quả + bộ lọc đang bật ---------- */}
        {(filtered || page.total > 0) && (
          <div className={RESULT_ROW_CLASS}>
            <span className="mr-1 text-sm text-text/60 xsm:basis-full">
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
                className="cursor-pointer border-none bg-transparent px-1 text-xs font-medium text-text/60 hover:text-primary hover:underline xsm:h-8 xsm:px-2 xsm:text-sm"
              >
                Xoá bộ lọc
              </button>
            )}
          </div>
        )}

        {isLoading ? (
          <ExamGridSkeleton />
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
      <Pagination
        links={page.groupPage}
        prevUrl={page.prevPageUrl}
        nextUrl={page.nextPageUrl}
        onChange={handleChangeNumberPage}
      />

      <FilterDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        query={query}
        sectorList={sectorList}
        sortable={sortable}
        onApply={applyDrawer}
      />
    </div>
  );
}
