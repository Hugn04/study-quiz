"use client";

import {
  ArrowUpDown,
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
import ExamFilterSidebar from "@/components/ExamFilterSidebar";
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

/**
 * PC: khung tìm kiếm (follower) trôi theo cột bộ lọc (leader). Cột bộ lọc chỉ dính tới khi
 * chạm đáy khung danh sách rồi bị đẩy lên; khi đó dịch khung tìm kiếm lên đúng bằng khoảng
 * cột bộ lọc đã bị đẩy → hai bên cùng dừng dính, cùng trôi đi.
 */
function useFollowSticky(
  leaderRef: React.RefObject<HTMLElement | null>,
  followerRef: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const sync = () => {
      const leader = leaderRef.current;
      const follower = followerRef.current;
      if (!follower) return;
      // Cột bộ lọc bị ẩn (tablet / mobile) → không bám theo.
      if (!leader || leader.offsetParent === null) {
        follower.style.translate = "";
        return;
      }
      const stickTop = parseFloat(getComputedStyle(leader).top) || 0;
      const pushed = Math.min(0, leader.getBoundingClientRect().top - stickTop);
      follower.style.translate = pushed ? `0 ${pushed}px` : "";
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [leaderRef, followerRef]);
}

/**
 * Cuộn mượt để đầu khu danh sách nằm ngay dưới header (header hiện lại khi cuộn lên).
 * Chỉ cuộn khi đầu danh sách đã trôi khuất phía trên; bật "giảm chuyển động" thì nhảy thẳng.
 */
function scrollToListTop(el: HTMLElement | null) {
  if (!el) return;
  const header = document.querySelector<HTMLElement>("[data-app-header]");
  // Đáy header khi đang hiện = top dính (chiều cao thanh thông báo) + chiều cao header.
  const headerBottom = header
    ? (parseFloat(getComputedStyle(header).top) || 0) + header.offsetHeight
    : 0;
  const target = el.getBoundingClientRect().top + window.scrollY - headerBottom;
  if (window.scrollY <= target + 1) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: Math.max(0, target),
    behavior: reduce ? "auto" : "smooth",
  });
}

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
    // Không scale nền khi mở drawer.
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
// Thanh lọc dính ngay dưới header khi cuộn trang.
// PC (≥1025px) ẩn thanh này: ô tìm kiếm + sắp xếp chuyển sang bên phải hàng kết quả.
const FILTER_BAR_CLASS =
  "sticky top-(--sticky-top) z-(--z-sticky) flex flex-wrap items-center gap-3 bg-theme/85 px-6 py-4 backdrop-blur-md lg:hidden xsm:flex-nowrap xsm:gap-2 xsm:px-3 xsm:py-3";
const SEARCH_BOX_CLASS =
  "relative flex min-w-[14rem] flex-1 items-center xlg:basis-full xsm:min-w-0 xsm:basis-auto";
// Desktop (≥1025px): cột bộ lọc là khung bo tròn tách khỏi lưới đề, dính dưới header
// (cách 1.25rem), đáy cách mép màn hình 1.25rem.
const BODY_CLASS =
  "flex-1 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:pl-6";
const SIDEBAR_CLASS =
  "hidden rounded-2xl border border-solid border-disable bg-surface lg:sticky lg:top-[calc(var(--sticky-top)+1.25rem)] lg:mt-5 lg:flex lg:h-[calc(100dvh-var(--sticky-top)-2.5rem)] lg:flex-col lg:p-4";
// PC: hàng "tìm kiếm + sắp xếp + N đề thi" dính ngay dưới header khi cuộn. Lớp ngoài là dải
// nền trang đặc (che đề cuộn qua), lớp trong là khung trắng bo tròn, trên dưới đều nhau,
// đỉnh thẳng với khung bộ lọc bên trái (cùng cách 1.25rem).
const RESULT_BAR_CLASS =
  "lg:sticky lg:top-(--sticky-top) lg:z-(--z-sticky) lg:bg-theme lg:px-5 lg:pt-5 lg:pb-3";
const RESULT_ROW_CLASS =
  "flex flex-wrap items-center gap-2 px-6 pt-5 transition-[border-color,box-shadow] duration-200 lg:gap-0 lg:rounded-2xl lg:border lg:border-solid lg:border-disable lg:bg-surface lg:p-1 lg:focus-within:border-primary/50 lg:focus-within:ring-3 lg:focus-within:ring-primary/10 xsm:px-4 xsm:pt-4";
// Mobile: chừa vùng an toàn đáy (thanh home iOS).
// Phân trang: nằm cuối danh sách, ngay dưới lưới đề (không dính đáy màn hình).
const PAGINATION_CLASS =
  "flex w-full items-center justify-center gap-2 px-5 pt-4 pb-2 xsm:justify-between xsm:px-3 xsm:pb-[max(1.5rem,env(safe-area-inset-bottom))]";

// Nút phân trang: ô vuông bo góc mềm, viền mảnh; trang hiện tại là ô cam đặc.
const pageButtonClass =
  "flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl border border-solid px-3 text-sm font-medium tabular-nums transition-colors disabled:cursor-default";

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
      // Không scale nền khi mở drawer.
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

/**
 * Dãy nút trang: luôn có trang đầu, trang cuối và 1 trang mỗi bên trang hiện tại;
 * khoảng trống ≥ 2 trang thành "…" (bấm để chọn trang), trống đúng 1 trang thì hiện luôn trang đó.
 * Ví dụ (20 trang): [1] 2 3 4 5 … 20 · 1 … 9 [10] 11 … 20 · 1 … 16 17 18 19 [20].
 */
function pageItems(current: number, last: number): (number | "gap")[] {
  // Giữ số ô cố định (7) để thanh không co giãn khi đổi trang.
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  let from = Math.max(2, current - 1);
  let to = Math.min(last - 1, current + 1);
  if (current <= 4) [from, to] = [2, 5];
  else if (current >= last - 3) [from, to] = [last - 4, last - 1];

  const items: (number | "gap")[] = [1];
  if (from > 2) items.push("gap");
  for (let n = from; n <= to; n++) items.push(n);
  if (to < last - 1) items.push("gap");
  items.push(last);
  return items;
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
          "gap-1.5 border-disable bg-surface px-4 text-text/80 hover:border-primary/50 hover:text-primary disabled:opacity-40 disabled:hover:border-disable disabled:hover:text-text/80 xsm:w-10 xsm:px-0",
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
      <div className="flex items-center gap-1.5 xsm:hidden">
        {pageItems(current, last).map((item, index) =>
          item === "gap" ? (
            <PagePicker
              key={`gap-${index}`}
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
                  "border-transparent tracking-widest text-text/45 hover:bg-surface hover:text-primary",
                )}
              >
                …
              </button>
            </PagePicker>
          ) : (
            <button
              key={item}
              type="button"
              disabled={item === current}
              aria-current={item === current ? "page" : undefined}
              onClick={() => onChange(toUrl(item))}
              className={cn(
                pageButtonClass,
                item === current
                  ? "border-primary bg-primary font-semibold text-white"
                  : "border-disable bg-surface text-text/70 hover:border-primary/50 hover:text-primary",
              )}
            >
              {item}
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
          className="hidden h-10 cursor-pointer items-center gap-1 rounded-xl border border-solid border-disable bg-surface px-4 text-sm text-text/60 transition-colors active:bg-theme xsm:flex"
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
/** Độ rộng tên ngành giả trong skeleton cột bộ lọc (dài ngắn xen kẽ cho tự nhiên). */
const SIDEBAR_SKELETON_WIDTHS = [
  "w-20",
  "w-16",
  "w-28",
  "w-24",
  "w-20",
  "w-14",
  "w-24",
  "w-16",
  "w-28",
  "w-20",
  "w-32",
  "w-24",
  "w-16",
  "w-28",
];

/** Lưới card skeleton — đủ 1 trang. */
function ExamGridSkeleton() {
  return (
    <div className={cn(EXAM_GRID_CLASS, "lg:pt-2")}>
      {Array.from({ length: EXAM_PAGE_SIZE }, (_, i) => (
        <CardExample key={i} />
      ))}
    </div>
  );
}

/** Skeleton cả trang danh sách (lúc stream SSR): thanh lọc, dòng kết quả, lưới, phân trang. */
export function ExamListSkeleton() {
  return (
    <div className="flex w-full flex-1 flex-col">
      <div className={FILTER_BAR_CLASS}>
        <div className={cn(SEARCH_BOX_CLASS, "h-11", skeletonBar)} />
        <div
          className={cn(
            "hidden h-11 w-[6.5rem] shrink-0 xsm:block",
            skeletonBar,
          )}
        />
        <div className="flex flex-wrap items-center gap-3 xsm:hidden">
          <div className={cn("h-11 w-52 lg:hidden", skeletonBar)} />
          <div className={cn("h-11 w-44 lg:hidden", skeletonBar)} />
          <div className={cn("h-11 w-48", skeletonBar)} />
        </div>
      </div>
      <div className={BODY_CLASS}>
        <div className={SIDEBAR_CLASS}>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden">
            {/* Ngành: tiêu đề, ô tìm ngành, danh sách (tên + số đề). */}
            <div className="flex min-h-0 flex-col gap-2">
              <div className={cn("h-3 w-12", skeletonBar)} />
              <div className={cn("h-9 w-full", skeletonBar)} />
              <div className="flex flex-col gap-0.5 overflow-hidden">
                {SIDEBAR_SKELETON_WIDTHS.map((w, i) => (
                  <div key={i} className="flex h-8 items-center gap-2 px-2.5">
                    <div className={cn("h-3.5", w, skeletonBar)} />
                    <div className={cn("ml-auto h-3 w-5", skeletonBar)} />
                  </div>
                ))}
              </div>
            </div>
            {/* Số câu hỏi: tiêu đề + 4 lựa chọn. */}
            <div className="flex shrink-0 flex-col gap-2">
              <div className={cn("h-3 w-20", skeletonBar)} />
              {["w-20", "w-24", "w-24", "w-20"].map((w, i) => (
                <div key={i} className="flex h-8 items-center gap-2.5 px-2.5">
                  <div className={cn("h-4 w-4 rounded-full", skeletonBar)} />
                  <div className={cn("h-3.5", w, skeletonBar)} />
                </div>
              ))}
            </div>
          </div>
          <div className={cn("mt-4 h-9 w-full shrink-0", skeletonBar)} />
        </div>
        <div className="min-w-0">
          <div className={RESULT_BAR_CLASS}>
            <div className={RESULT_ROW_CLASS}>
              {/* PC: kính lúp + chữ gợi ý | sắp xếp | số đề — như hàng thật. */}
              <div className="hidden h-11 min-w-0 flex-1 items-center lg:flex">
                <div className="flex flex-1 items-center gap-3 px-3">
                  <div className={cn("h-4 w-4 rounded-full", skeletonBar)} />
                  <div className={cn("h-4 w-44", skeletonBar)} />
                </div>
                <span aria-hidden className="mx-1 h-6 w-px bg-disable" />
                <div className="flex w-48 items-center gap-2 px-3">
                  <div className={cn("h-4 w-4", skeletonBar)} />
                  <div className={cn("h-4 w-24", skeletonBar)} />
                  <div className={cn("ml-auto h-3 w-3", skeletonBar)} />
                </div>
                <span aria-hidden className="mx-1 h-6 w-px bg-disable" />
              </div>
              <div className={cn("h-5 w-20 lg:mx-3", skeletonBar)} />
            </div>
          </div>
          <ExamGridSkeleton />
          <div className={PAGINATION_CLASS}>
            <div className={cn("h-10 w-24 rounded-xl xsm:w-10", skeletonBar)} />
            <div className="flex items-center gap-1.5 xsm:hidden">
              {Array.from({ length: 5 }, (_, i) => (
                <div
                  key={i}
                  className={cn("h-10 w-10 rounded-xl", skeletonBar)}
                />
              ))}
            </div>
            <div
              className={cn(
                "hidden h-10 w-28 rounded-xl xsm:block",
                skeletonBar,
              )}
            />
            <div className={cn("h-10 w-24 rounded-xl xsm:w-10", skeletonBar)} />
          </div>
        </div>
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
    // Bộ lọc không đổi (vd. Select gọi onSelect lúc vừa mount với giá trị sẵn có) → giữ nguyên
    // trang hiện tại; trước đây mở link ?page=3 bị đẩy về trang 1.
    if (queryKey(next, currentPage) === queryKey(query, currentPage)) return;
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

  // PC: khung tìm kiếm trôi cùng cột bộ lọc khi cột này hết dính.
  const sidebarRef = useRef<HTMLElement>(null);
  const resultBarRef = useRef<HTMLDivElement>(null);
  // Đầu khu danh sách (thanh lọc / cột bộ lọc) — mốc cuộn tới khi đổi bộ lọc, đổi trang.
  const listTopRef = useRef<HTMLDivElement>(null);
  useFollowSticky(sidebarRef, resultBarRef);

  // Truy vấn đã có dữ liệu: lúc đầu là truy vấn server đã render (nếu có SSR).
  const key = queryKey(query, currentPage);
  const loadedKey = useRef<string | null>(initialData ? key : null);
  useEffect(() => {
    // Gọi API khi đổi bộ lọc hoặc trang; bỏ qua nếu đã có dữ liệu cho đúng truy vấn đó
    // (dữ liệu SSR, hoặc effect chạy lại 2 lần ở StrictMode).
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    // Đổi bộ lọc / trang → cuộn mượt lên đầu danh sách (ngay dưới header), không lên tận
    // đầu trang; đầu danh sách đang nằm trong màn hình thì thôi.
    scrollToListTop(listTopRef.current);
    getExample(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const handleChangeNumberPage = (pageUrl: string) => {
    if (!isValidUrl(pageUrl)) return;
    const pageNumber = new URL(pageUrl).searchParams.get("page") ?? "1";
    const qs = toSearchParams(query, pageNumber).toString();
    window.history.pushState(null, "", qs ? `${pathname}?${qs}` : pathname);
  };

  // Số đề công khai theo ngành cho cột bộ lọc (chỉ trang /exams — số này không khớp với
  // "Đề của tôi" / "Yêu thích" nên các trang đó không hiện số).
  const [sectorCounts, setSectorCounts] = useState<Record<
    string,
    number
  > | null>(null);
  useEffect(() => {
    if (url !== "examples") return;
    request
      .get<{ sectors: { slug: string; examples_count: number }[] }>("stats")
      .then(({ data }) =>
        setSectorCounts(
          Object.fromEntries(
            data.sectors.map((s) => [s.slug, s.examples_count]),
          ),
        ),
      )
      .catch(() => {});
  }, [url]);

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

  /** Ô tìm kiếm: thanh trên (tablet / mobile) và hàng kết quả (PC) dùng chung trạng thái. */
  const renderSearch = (className: string, inputClassName?: string) => (
    <label className={className}>
      <Search className="pointer-events-none absolute left-3 size-4 text-text/40" />
      <input
        type="search"
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        onKeyDown={(e) => {
          // Enter → tìm ngay, không chờ debounce.
          if (e.key === "Enter") updateQuery({ search: searchText });
        }}
        placeholder="Tìm đề hoặc tác giả..."
        aria-label="Tìm kiếm đề thi"
        className={cn(
          "h-11 w-full rounded-lg border border-solid border-disable bg-surface pr-9 pl-9 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 focus:border-primary focus:ring-3 focus:ring-primary/15 xsm:pr-11 xsm:text-[max(1rem,16px)] xsm:placeholder:text-[0.9375rem] [&::-webkit-search-cancel-button]:hidden",
          inputClassName,
        )}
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
  );

  /** Ô sắp xếp (danh sách cố định thứ tự như "Đề đã làm" thì không có). */
  const renderSort = (
    className: string,
    keyPrefix: string,
    triggerClassName?: string,
  ) =>
    sortable && (
      <Select<SortOption>
        key={`${keyPrefix}-${resetKey}`}
        className={className}
        triggerClassName={triggerClassName}
        icon={<ArrowUpDown className="size-4" />}
        items={[...SORT_OPTIONS]}
        defaultValue={findSort(query.sort)}
        placeholder="Sắp xếp"
        render={(item) => item.name}
        onSelect={(item) => item && updateQuery({ sort: item.key })}
      />
    );

  return (
    <div ref={listTopRef} className="flex w-full flex-1 flex-col">
      {/* ---------- Thanh lọc (tablet / mobile) ---------- */}
      {/* Mobile: 1 hàng gọn (ô tìm kiếm + nút Bộ lọc), các dropdown chuyển vào drawer. */}
      <div className={FILTER_BAR_CLASS}>
        {renderSearch(SEARCH_BOX_CLASS)}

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
              className="w-52 lg:hidden"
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
            <div className="h-11 w-52 animate-pulse rounded-lg bg-theme lg:hidden" />
          )}
          <Select<SizeOption>
            key={`size-${resetKey}`}
            className="w-44 lg:hidden"
            canClose
            items={[...SIZE_OPTIONS]}
            defaultValue={currentSize}
            placeholder="Mọi số câu"
            render={(item) => item.name}
            onSelect={(item) => updateQuery({ size: item?.key ?? "" })}
          />
          {renderSort("w-48", "sort")}
        </div>
      </div>

      <div className={BODY_CLASS}>
        {/* ---------- Cột bộ lọc (desktop) ---------- */}
        <aside
          ref={sidebarRef}
          className={SIDEBAR_CLASS}
          aria-label="Bộ lọc đề thi"
        >
          <ExamFilterSidebar
            query={query}
            sectors={sectorList}
            counts={sectorCounts}
            onChange={(patch) => clearFilter(patch)}
            onClear={() => clearFilter({ sector: "", size: "" })}
          />
        </aside>

        <div className="min-w-0">
          {/* ---------- Kết quả + bộ lọc đang bật (PC: tìm kiếm, sắp xếp bên trái; số đề bên phải) ---------- */}
          <div ref={resultBarRef} className={RESULT_BAR_CLASS}>
            <div
              className={cn(
                RESULT_ROW_CLASS,
                !(filtered || page.total > 0) && "hidden lg:flex",
              )}
            >
              {/* PC: cả khung là ô tìm kiếm — ô nhập không viền | sắp xếp | số đề. */}
              <div className="hidden min-w-0 flex-1 items-center lg:flex">
                {renderSearch(
                  "relative flex min-w-0 flex-1 items-center",
                  "h-11 rounded-xl border-none bg-transparent pl-10 text-[0.9375rem] hover:border-none focus:ring-0 placeholder:text-[0.9375rem]",
                )}
                {sortable && (
                  <span aria-hidden className="mx-1 h-6 w-px bg-disable" />
                )}
                {renderSort(
                  "w-48 min-w-0",
                  "sort-row",
                  "rounded-xl border-none bg-transparent ring-0 hover:bg-theme focus-visible:ring-0",
                )}
                <span aria-hidden className="mx-1 h-6 w-px bg-disable" />
              </div>
              {(filtered || page.total > 0) && (
                <span className="mr-1 text-sm whitespace-nowrap text-text/60 lg:mr-0 lg:px-3 xsm:basis-full">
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
              )}
              {/* Bộ lọc đang bật: tablet / mobile nằm chung hàng; PC xuống 1 dòng riêng dưới vạch. */}
              {filtered && (
                <div className="contents lg:flex lg:basis-full lg:flex-wrap lg:items-center lg:gap-2 lg:border-t lg:border-solid lg:border-disable lg:px-2 lg:pt-2.5 lg:pb-1.5 lg:mt-1">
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
                  <button
                    type="button"
                    onClick={() =>
                      clearFilter({ search: "", sector: "", size: "" })
                    }
                    className="cursor-pointer border-none bg-transparent px-1 text-xs font-medium text-text/60 hover:text-primary hover:underline xsm:h-8 xsm:px-2 xsm:text-sm"
                  >
                    Xoá bộ lọc
                  </button>
                </div>
              )}
            </div>
          </div>

          {isLoading ? (
            <ExamGridSkeleton />
          ) : listMyExample.length === 0 ? (
            <EmptyExamState url={url} filtered={filtered} />
          ) : (
            <div className={cn(EXAM_GRID_CLASS, "lg:pt-2")}>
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
          <Pagination
            links={page.groupPage}
            prevUrl={page.prevPageUrl}
            nextUrl={page.nextPageUrl}
            onChange={handleChangeNumberPage}
          />
        </div>
      </div>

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
