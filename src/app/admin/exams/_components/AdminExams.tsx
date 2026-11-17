"use client";

import {
  faArrowDownWideShort,
  faArrowUpRightFromSquare,
  faCircleXmark,
  faClock,
  faEye,
  faEyeSlash,
  faLayerGroup,
  faMagnifyingGlass,
  faPenToSquare,
  faThumbtack,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import FallbackImage from "@/components/FallbackImage";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import useDebounce from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { Paginated } from "@/types/admin";
import type { Example, Sector } from "@/types/exam";
import SelectField from "@/components/SelectField";

import {
  fieldClass,
  formatDate,
  formatNumber,
  PageHeader,
  Pagination,
  Panel,
} from "../../_components/ui";

const SORTS = [
  {
    key: "updated",
    label: "Mới cập nhật",
    orderBy: "updated_at",
    sort: "desc",
  },
  { key: "newest", label: "Mới tạo", orderBy: "created_at", sort: "desc" },
  {
    key: "popular",
    label: "Nhiều lượt thi",
    orderBy: "count_test",
    sort: "desc",
  },
  {
    key: "liked",
    label: "Nhiều lượt thích",
    orderBy: "count_like",
    sort: "desc",
  },
  {
    key: "questions",
    label: "Nhiều câu hỏi",
    orderBy: "num_question",
    sort: "desc",
  },
  { key: "name", label: "Tên A → Z", orderBy: "name", sort: "asc" },
] as const;

const PER_PAGE = 15;

const STATES = [
  { value: "", label: "Tất cả", icon: faLayerGroup },
  { value: "visible", label: "Đang hiện", icon: faEye },
  { value: "hidden", label: "Đã ẩn", icon: faEyeSlash },
  { value: "pinned", label: "Đang ghim", icon: faThumbtack },
  { value: "pending", label: "Chờ duyệt", icon: faClock },
  { value: "rejected", label: "Bị từ chối", icon: faCircleXmark },
];

/** Hộp nhập lý do khi ẩn đề (tác giả sẽ thấy lý do). */
function HideDialog({
  exam,
  onClose,
  onConfirm,
}: {
  exam: Example | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const close = () => {
    setReason("");
    onClose();
  };
  return (
    <Dialog open={!!exam} onOpenChange={(open) => !open && close()}>
      <DialogContent className="w-[28rem] max-w-[calc(100%-1.5rem)] gap-4 rounded-2xl border-disable bg-surface p-6 text-text xsm:p-5">
        <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
          <FontAwesomeIcon icon={faEyeSlash} className="text-amber-500" />
          Ẩn đề &quot;{exam?.name}&quot;?
        </DialogTitle>
        <p className="text-sm text-text/70">
          Đề biến mất khỏi danh sách, trang chủ và tìm kiếm. Tác giả vẫn thấy đề
          kèm lý do; có thể hiện lại bất cứ lúc nào.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Lý do (tác giả sẽ thấy)</span>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={255}
            rows={3}
            placeholder="Vd: Đáp án sai nhiều câu, cần sửa lại"
            className="resize-none rounded-xl border border-solid border-disable bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={close}
            className="h-10 cursor-pointer rounded-xl bg-theme text-sm font-semibold hover:brightness-95"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
            }}
            className="h-10 cursor-pointer rounded-xl bg-amber-500 text-sm font-semibold text-white hover:brightness-95"
          >
            Ẩn đề
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ExamThumb({ exam }: { exam: Example }) {
  const { images: siteImages } = useSiteSettings();
  return (
    <span className="relative block aspect-video w-20 shrink-0 overflow-hidden rounded-lg bg-theme xsm:w-24">
      <FallbackImage
        alt=""
        fill
        sizes="96px"
        className="object-cover"
        src={exam.image}
        fallback={siteImages.defaultCard}
      />
    </span>
  );
}

function RowActions({
  exam,
  onDelete,
  onTogglePin,
  onToggleHide,
}: {
  exam: Example;
  onDelete: (exam: Example) => void;
  onTogglePin: (exam: Example) => void;
  onToggleHide: (exam: Example) => void;
}) {
  const btn =
    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text/55 transition-colors hover:bg-theme";
  return (
    <div className="flex items-center justify-end gap-1">
      <Link
        href={ROUTES.examDetail(exam.slug)}
        target="_blank"
        aria-label={`Xem đề ${exam.name}`}
        title="Xem trang đề"
        className={cn(btn, "hover:text-sky-500")}
      >
        <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-xs" />
      </Link>
      <Link
        href={ROUTES.adminEditExam(exam.slug)}
        aria-label={`Sửa đề ${exam.name}`}
        title="Sửa đề"
        className={cn(btn, "hover:text-primary xsm:hidden")}
      >
        <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
      </Link>
      {!exam.hidden_at && (exam.status ?? "approved") === "approved" && (
        <button
          type="button"
          onClick={() => onTogglePin(exam)}
          aria-label={
            exam.pinned_at
              ? `Bỏ ghim ${exam.name}`
              : `Ghim ${exam.name} lên trang chủ`
          }
          title={exam.pinned_at ? "Bỏ ghim" : "Ghim lên trang chủ"}
          className={cn(
            btn,
            exam.pinned_at
              ? "text-primary hover:bg-primary/10"
              : "hover:text-primary",
          )}
        >
          <FontAwesomeIcon
            icon={faThumbtack}
            className={cn("text-xs", !exam.pinned_at && "rotate-45")}
          />
        </button>
      )}
      <button
        type="button"
        onClick={() => onToggleHide(exam)}
        aria-label={
          exam.hidden_at ? `Hiện lại ${exam.name}` : `Ẩn ${exam.name}`
        }
        title={exam.hidden_at ? "Hiện lại" : "Ẩn đề"}
        className={cn(
          btn,
          exam.hidden_at
            ? "text-amber-600 hover:bg-amber-500/10"
            : "hover:bg-amber-500/10 hover:text-amber-600",
        )}
      >
        <FontAwesomeIcon
          icon={exam.hidden_at ? faEye : faEyeSlash}
          className="text-xs"
        />
      </button>
      <button
        type="button"
        onClick={() => onDelete(exam)}
        aria-label={`Xóa đề ${exam.name}`}
        title="Xóa đề"
        className={cn(btn, "hover:bg-rose-500/10 hover:text-rose-500")}
      >
        <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
      </button>
    </div>
  );
}

/** Quản lý MỌI đề thi (administrator + manager): tìm, lọc, xem, sửa, xóa. */
export default function AdminExams() {
  const { popupWarning, showToast, toastPromise } = useGlobalContext();
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [state, setState] = useState("");
  const [hideTarget, setHideTarget] = useState<Example | null>(null);
  const [sortKey, setSortKey] =
    useState<(typeof SORTS)[number]["key"]>("updated");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Example> | null>(null);
  const [loading, setLoading] = useState(true);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const debouncedSearch = useDebounce(search.trim(), 400);

  useEffect(() => {
    request
      .get<Sector[]>("sectors")
      .then(({ data }) => setSectors(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const sort = SORTS.find((s) => s.key === sortKey) ?? SORTS[0];
    let cancelled = false;
    request
      .get<Paginated<Example>>("admin/examples", {
        params: {
          search: debouncedSearch || undefined,
          sector: sector || undefined,
          state: state || undefined,
          orderBy: sort.orderBy,
          sort: sort.sort,
          page,
          per_page: PER_PAGE,
        },
      })
      .then(({ data }) => {
        if (!cancelled) setData(data);
      })
      .catch(() => {
        if (!cancelled) showToast("Không tải được danh sách đề thi");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, sector, state, sortKey, page, reloadKey, showToast]);

  /** Đổi bộ lọc → về trang 1, hiện trạng thái đang tải. */
  const changeFilter = (apply: () => void) => {
    apply();
    setPage(1);
    setLoading(true);
  };

  const handleDelete = (exam: Example) => {
    popupWarning({
      message: (
        <span className="text-sm">
          Xóa đề <b className="text-sm">&quot;{exam.name}&quot;</b> của{" "}
          {exam.user?.name}? Toàn bộ câu hỏi, ảnh và lịch sử liên quan sẽ bị xóa
          và <b className="text-sm">không khôi phục được</b>.
        </span>
      ),
      accecptM: "Xóa đề",
      cancelM: "Hủy",
      accecpt: async () => {
        const toast = toastPromise("Đang xóa đề...");
        try {
          await request.delete(`admin/examples/${exam.slug}`);
          toast.success("Đã xóa đề thi");
          // Xóa phần tử cuối của trang → lùi 1 trang.
          if (data && data.data.length === 1 && page > 1) setPage(page - 1);
          setLoading(true);
          setReloadKey((k) => k + 1);
        } catch {
          toast.error("Xóa đề thất bại");
        }
      },
    });
  };

  const patchExam = (slug: string, patch: Partial<Example>) =>
    setData((prev) =>
      prev
        ? {
            ...prev,
            data: prev.data.map((e) =>
              e.slug === slug ? { ...e, ...patch } : e,
            ),
          }
        : prev,
    );

  const togglePin = async (exam: Example) => {
    try {
      const { data: res } = await request.patch<Partial<Example>>(
        `admin/examples/${exam.slug}/pin`,
        {
          pinned: !exam.pinned_at,
        },
      );
      patchExam(exam.slug, res);
      showToast(
        res.pinned_at
          ? `Đã ghim "${exam.name}" lên trang chủ`
          : `Đã bỏ ghim "${exam.name}"`,
        { type: "success" },
      );
    } catch {
      showToast("Thao tác thất bại");
    }
  };

  const setHidden = async (exam: Example, hidden: boolean, reason?: string) => {
    try {
      const { data: res } = await request.patch<Partial<Example>>(
        `admin/examples/${exam.slug}/visibility`,
        {
          hidden,
          reason: reason || null,
        },
      );
      patchExam(exam.slug, res);
      showToast(
        hidden ? `Đã ẩn "${exam.name}"` : `Đã hiện lại "${exam.name}"`,
        { type: "success" },
      );
    } catch {
      showToast("Thao tác thất bại");
    }
  };

  const toggleHide = (exam: Example) => {
    if (exam.hidden_at) {
      popupWarning({
        message: (
          <span className="text-sm">
            Hiện lại đề <b className="text-sm">&quot;{exam.name}&quot;</b> cho
            mọi người?
          </span>
        ),
        accecptM: "Hiện lại",
        cancelM: "Hủy",
        accecpt: () => setHidden(exam, false),
      });
    } else {
      setHideTarget(exam);
    }
  };

  const exams = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Đề thi"
        description="Quản lý toàn bộ đề thi trên hệ thống: xem, sửa nội dung hoặc xóa đề của bất kỳ ai."
      />

      <Panel>
        {/* ---------- Bộ lọc ---------- */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-solid border-disable p-4 xsm:p-3">
          <label className="relative min-w-[16rem] flex-1 xsm:min-w-full">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-text/40"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => changeFilter(() => setSearch(e.target.value))}
              placeholder="Tìm theo tên đề hoặc tác giả..."
              aria-label="Tìm đề thi"
              className={cn(fieldClass, "w-full pl-9")}
            />
          </label>
          <SelectField
            value={sector}
            onChange={(v) => changeFilter(() => setSector(v))}
            ariaLabel="Lọc theo ngành"
            icon={faLayerGroup}
            className="w-56 xsm:w-auto xsm:flex-1"
            options={[
              { value: "", label: "Tất cả ngành" },
              ...sectors.map((s) => ({ value: s.slug, label: s.name })),
            ]}
          />
          <SelectField
            value={sortKey}
            onChange={(v) => changeFilter(() => setSortKey(v))}
            ariaLabel="Sắp xếp"
            icon={faArrowDownWideShort}
            align="end"
            className="w-48 xsm:w-auto xsm:flex-1"
            options={SORTS.map((s) => ({ value: s.key, label: s.label }))}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-solid border-disable px-4 py-2.5 xsm:flex-nowrap xsm:overflow-x-auto xsm:px-3">
          {STATES.map((st) => (
            <button
              key={st.value || "all"}
              type="button"
              aria-pressed={state === st.value}
              onClick={() => changeFilter(() => setState(st.value))}
              className={cn(
                "flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3 text-xs font-medium whitespace-nowrap transition-colors",
                state === st.value
                  ? "border-primary bg-primary text-white"
                  : "border-disable bg-surface text-text/70 hover:border-primary/50",
              )}
            >
              <FontAwesomeIcon icon={st.icon} className="text-[0.6875rem]" />
              <span className="text-xs">{st.label}</span>
            </button>
          ))}
        </div>

        {/* ---------- Bảng (desktop) ---------- */}
        <div
          className={cn("overflow-x-auto xsm:hidden", loading && "opacity-60")}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-solid border-disable text-xs text-text/50">
                <th className="px-5 py-3 text-xs font-medium">Đề thi</th>
                <th className="px-3 py-3 text-xs font-medium">Tác giả</th>
                <th className="px-3 py-3 text-right text-xs font-medium">
                  Câu
                </th>
                <th className="px-3 py-3 text-right text-xs font-medium">
                  Lượt thi
                </th>
                <th className="px-3 py-3 text-right text-xs font-medium">
                  Thích
                </th>
                <th className="px-3 py-3 text-xs font-medium">Cập nhật</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr
                  key={exam.slug}
                  className="border-b border-solid border-disable transition-colors last:border-b-0 hover:bg-theme/50"
                >
                  <td className="px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ExamThumb exam={exam} />
                      <div className="min-w-0">
                        <Link
                          href={ROUTES.adminEditExam(exam.slug)}
                          className="line-clamp-1 text-sm font-semibold hover:text-primary"
                        >
                          {exam.name}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-text/50">
                          {exam.sector?.name ?? "Chưa chọn ngành"}
                        </p>
                        {(exam.hidden_at ||
                          exam.pinned_at ||
                          exam.status === "pending" ||
                          exam.status === "rejected") && (
                          <span className="mt-1 flex flex-wrap gap-1">
                            {exam.status === "pending" && (
                              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-sky-600 dark:text-sky-400">
                                Chờ duyệt
                              </span>
                            )}
                            {exam.status === "rejected" && (
                              <span
                                className="rounded-full bg-rose-500/12 px-2 py-0.5 text-[0.6875rem] font-semibold text-rose-600 dark:text-rose-400"
                                title={exam.review_note ?? undefined}
                              >
                                Bị từ chối
                                {exam.review_note
                                  ? ` · ${exam.review_note}`
                                  : ""}
                              </span>
                            )}
                            {exam.hidden_at && (
                              <span
                                className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-600"
                                title={exam.hidden_reason ?? undefined}
                              >
                                Đã ẩn
                                {exam.hidden_reason
                                  ? ` · ${exam.hidden_reason}`
                                  : ""}
                              </span>
                            )}
                            {exam.pinned_at && (
                              <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">
                                Đang ghim
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[10rem] truncate px-3 py-3 text-sm">
                    {exam.user?.name}
                  </td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums">
                    {formatNumber(exam.num_question)}
                  </td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums">
                    {formatNumber(exam.count_test)}
                  </td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums">
                    {formatNumber(exam.count_like)}
                  </td>
                  <td className="px-3 py-3 text-sm whitespace-nowrap text-text/70">
                    {formatDate(exam.updated_at)}
                  </td>
                  <td className="px-5 py-3">
                    <RowActions
                      exam={exam}
                      onDelete={handleDelete}
                      onTogglePin={togglePin}
                      onToggleHide={toggleHide}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ---------- Thẻ (mobile) ---------- */}
        <ul className={cn("hidden flex-col xsm:flex", loading && "opacity-60")}>
          {exams.map((exam) => (
            <li
              key={exam.slug}
              className="flex items-center gap-3 border-b border-solid border-disable p-3 last:border-b-0"
            >
              <ExamThumb exam={exam} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold">
                  {exam.name}
                </p>
                <p className="mt-0.5 truncate text-xs text-text/50">
                  {exam.user?.name} · {formatNumber(exam.num_question)} câu ·{" "}
                  {formatNumber(exam.count_test)} lượt
                </p>
              </div>
              <RowActions
                exam={exam}
                onDelete={handleDelete}
                onTogglePin={togglePin}
                onToggleHide={toggleHide}
              />
            </li>
          ))}
        </ul>

        {!loading && exams.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-text/50">
            Không có đề thi nào khớp bộ lọc.
          </p>
        )}
        {loading && !data && (
          <div className="flex flex-col gap-2 p-5">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-disable/40"
              />
            ))}
          </div>
        )}

        {data && (
          <div className="border-t border-solid border-disable">
            <Pagination
              page={data.current_page}
              lastPage={data.last_page}
              total={data.total}
              onChange={(p) => {
                setLoading(true);
                setPage(p);
              }}
            />
          </div>
        )}
      </Panel>
      <HideDialog
        exam={hideTarget}
        onClose={() => setHideTarget(null)}
        onConfirm={(reason) => {
          const target = hideTarget;
          setHideTarget(null);
          if (target) setHidden(target, true, reason);
        }}
      />
    </>
  );
}
