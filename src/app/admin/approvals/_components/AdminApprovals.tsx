"use client";

import {
  faArrowUpRightFromSquare,
  faCheck,
  faClipboardCheck,
  faMagnifyingGlass,
  faPenToSquare,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useEffect, useState } from "react";

import Avatar from "@/components/Avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import useDebounce from "@/hooks/useDebounce";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { Paginated } from "@/types/admin";
import type { Example } from "@/types/exam";
import { isAdministrator } from "@/utils/roleController";

import { REVIEWS_CHANGED_EVENT } from "../../_components/AdminShell";
import {
  fieldClass,
  formatDate,
  formatNumber,
  PageHeader,
  Pagination,
  Panel,
} from "../../_components/ui";

type ReviewExam = Example & { reviewer?: { id: number; name: string } | null };

const TABS = [
  { value: "pending", label: "Chờ duyệt" },
  { value: "rejected", label: "Bị từ chối" },
] as const;

type Tab = (typeof TABS)[number]["value"];

/**
 * Duyệt đề (administrator + manager): đề người dùng thường tạo / sửa khi bật "Duyệt đề trước
 * khi đăng" nằm ở đây cho tới khi được duyệt. Administrator bật / tắt chế độ duyệt ngay trên trang.
 */
export default function AdminApprovals() {
  const { user } = useAuth();
  const { showToast } = useGlobalContext();
  const admin = isAdministrator(user?.role);

  const [tab, setTab] = useState<Tab>("pending");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<Paginated<ReviewExam>>();
  const queryKey = JSON.stringify([tab, debounced, page, reload]);
  const [loadedKey, setLoadedKey] = useState<string>();
  const loading = loadedKey !== queryKey;

  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    request
      .get<Paginated<ReviewExam>>("admin/examples", {
        params: {
          state: tab,
          search: debounced.trim() || undefined,
          // Chờ duyệt: đề gửi sớm nhất lên đầu.
          orderBy: "updated_at",
          sort: tab === "pending" ? "asc" : "desc",
          page,
          per_page: 15,
        },
      })
      .then(({ data }) => !cancelled && setData(data))
      .catch(() => !cancelled && showToast("Không tải được danh sách đề"))
      .finally(() => !cancelled && setLoadedKey(queryKey));
    return () => {
      cancelled = true;
    };
  }, [tab, debounced, page, reload, queryKey, showToast]);

  useEffect(() => {
    request
      .get<{ pending: number; enabled: boolean }>("admin/examples/review-count")
      .then(({ data }) => {
        setEnabled(data.enabled);
        setPendingCount(data.pending);
      })
      .catch(() => {});
  }, [reload]);

  const refresh = () => {
    window.dispatchEvent(new Event(REVIEWS_CHANGED_EVENT));
    setReload((n) => n + 1);
  };

  const toggleApproval = async () => {
    if (enabled === null || toggling) return;
    setToggling(true);
    try {
      await request.put("admin/settings", { exam_approval: !enabled });
      setEnabled(!enabled);
      showToast(
        !enabled
          ? "Đã bật duyệt đề: đề người dùng tạo / sửa sẽ chờ duyệt"
          : "Đã tắt duyệt đề: đề mới được đăng ngay",
        { type: "success" },
      );
    } catch {
      showToast("Không đổi được cài đặt");
    } finally {
      setToggling(false);
    }
  };

  const review = async (
    exam: ReviewExam,
    action: "approve" | "reject",
    note?: string,
  ) => {
    try {
      await request.patch(`admin/examples/${exam.slug}/review`, {
        action,
        note: note?.trim() || null,
      });
      showToast(
        action === "approve"
          ? `Đã duyệt "${exam.name}"`
          : `Đã từ chối "${exam.name}"`,
        { type: "success" },
      );
      refresh();
    } catch {
      showToast("Thao tác thất bại");
    }
  };

  const [rejecting, setRejecting] = useState<ReviewExam | null>(null);
  const [note, setNote] = useState("");

  const exams = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Duyệt đề"
        description="Đề người dùng tạo hoặc sửa khi bật duyệt đề sẽ chờ ở đây; chỉ hiện công khai sau khi được duyệt."
      />

      {/* ---------- Bật / tắt duyệt đề ---------- */}
      <Panel className="mb-5">
        <div className="flex items-center gap-4 px-5 py-4 xsm:flex-col xsm:items-start xsm:px-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Duyệt đề trước khi đăng</p>
            <p className="mt-0.5 text-xs leading-relaxed text-text/60">
              {enabled
                ? "Đang bật — đề người dùng thường tạo hoặc sửa phải được quản trị viên / quản lý duyệt mới hiện công khai."
                : "Đang tắt — đề mới được đăng ngay. Đề đang chờ duyệt (nếu có) vẫn cần duyệt."}{" "}
              Đề do quản trị viên / quản lý tạo luôn được đăng ngay.
            </p>
          </div>
          {admin ? (
            <button
              type="button"
              role="switch"
              aria-checked={!!enabled}
              aria-label="Duyệt đề trước khi đăng"
              disabled={enabled === null || toggling}
              onClick={toggleApproval}
              className={cn(
                "relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-wait disabled:opacity-60",
                enabled ? "bg-primary" : "bg-disable",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform",
                  enabled && "translate-x-5",
                )}
              />
            </button>
          ) : (
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                enabled
                  ? "bg-primary/12 text-primary"
                  : "bg-theme text-text/60",
              )}
            >
              {enabled ? "Đang bật" : "Đang tắt"}
            </span>
          )}
        </div>
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-solid border-disable px-4 py-3 xsm:px-3">
          <div className="flex gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={tab === t.value}
                onClick={() => {
                  setTab(t.value);
                  setPage(1);
                }}
                className={cn(
                  "flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3.5 text-xs font-medium whitespace-nowrap transition-colors",
                  tab === t.value
                    ? "border-primary bg-primary text-white"
                    : "border-disable bg-surface text-text/70 hover:border-primary/50",
                )}
              >
                <span className="text-xs">{t.label}</span>
                {t.value === "pending" && (
                  <span className="text-xs tabular-nums opacity-75">
                    {formatNumber(pendingCount)}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="relative min-w-[14rem] flex-1 xsm:min-w-0 xsm:basis-full">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-text/40"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo tên đề hoặc tác giả..."
              className={cn(fieldClass, "w-full pl-9")}
            />
          </div>
        </div>

        {loading && !data ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl bg-disable/40"
              />
            ))}
          </div>
        ) : exams.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-500">
              <FontAwesomeIcon icon={faClipboardCheck} />
            </span>
            <p className="text-sm font-semibold">
              {tab === "pending"
                ? "Không có đề nào chờ duyệt"
                : "Không có đề bị từ chối"}
            </p>
            <p className="text-xs text-text/55">
              {debounced.trim()
                ? "Thử từ khoá khác."
                : tab === "pending"
                  ? "Đề mới gửi duyệt sẽ hiện ở đây."
                  : "Đề bị từ chối sẽ hiện ở đây kèm lý do."}
            </p>
          </div>
        ) : (
          <ul
            className={cn(
              "divide-y divide-solid divide-disable",
              loading && "opacity-60",
            )}
          >
            {exams.map((exam) => (
              <li
                key={exam.slug}
                className="flex items-center gap-4 px-5 py-4 xsm:flex-col xsm:items-stretch xsm:gap-3 xsm:px-4"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={ROUTES.examDetail(exam.slug)}
                    target="_blank"
                    className="line-clamp-2 text-sm font-semibold hover:text-primary"
                  >
                    {exam.name}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text/55">
                    <span className="flex items-center gap-1.5">
                      <Avatar url={exam.user?.avatar ?? ""} size={18} />
                      <span className="text-xs">
                        {exam.user?.name ?? "Người dùng đã xóa"}
                      </span>
                    </span>
                    {exam.sector?.name && (
                      <span className="text-xs">{exam.sector.name}</span>
                    )}
                    <span className="text-xs">
                      {formatNumber(exam.num_question)} câu
                    </span>
                    <span className="text-xs">
                      Gửi {formatDate(exam.updated_at)}
                    </span>
                  </div>
                  {tab === "rejected" && (
                    <p className="mt-2 rounded-lg bg-rose-500/8 px-3 py-2 text-xs text-rose-700 dark:text-rose-400">
                      <b className="text-xs">Lý do:</b>{" "}
                      {exam.review_note || "Không ghi lý do"}
                      {exam.reviewer?.name && (
                        <span className="text-xs text-text/55">
                          {" "}
                          · {exam.reviewer.name}, {formatDate(exam.reviewed_at)}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Link
                    href={ROUTES.examDetail(exam.slug)}
                    target="_blank"
                    className="flex h-9 items-center justify-center gap-2 rounded-xl border border-solid border-disable px-3 text-xs font-semibold hover:border-primary hover:text-primary"
                  >
                    <FontAwesomeIcon
                      icon={faArrowUpRightFromSquare}
                      className="text-xs"
                    />
                    <span className="text-xs">Xem</span>
                  </Link>
                  <Link
                    href={ROUTES.adminEditExam(exam.slug)}
                    className="flex h-9 items-center justify-center gap-2 rounded-xl border border-solid border-disable px-3 text-xs font-semibold hover:border-primary hover:text-primary xsm:hidden"
                  >
                    <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
                    <span className="text-xs">Sửa</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => review(exam, "approve")}
                    className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:brightness-95"
                  >
                    <FontAwesomeIcon icon={faCheck} className="text-xs" />
                    <span className="text-xs">Duyệt</span>
                  </button>
                  {tab === "pending" && (
                    <button
                      type="button"
                      onClick={() => {
                        setNote("");
                        setRejecting(exam);
                      }}
                      className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-500/12 px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                    >
                      <FontAwesomeIcon icon={faXmark} className="text-xs" />
                      <span className="text-xs">Từ chối</span>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {data && (
          <Pagination
            page={data.current_page}
            lastPage={data.last_page}
            total={data.total}
            onChange={setPage}
          />
        )}
      </Panel>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent className="w-[28rem] max-w-[calc(100%-1.5rem)] gap-4 rounded-2xl border-disable bg-surface p-6 text-text xsm:p-5">
          <DialogTitle className="text-lg font-semibold">
            Từ chối đề
          </DialogTitle>
          <p className="-mt-2 line-clamp-2 text-sm text-text/60">
            {rejecting?.name}
          </p>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">
              Lý do (tác giả sẽ thấy để sửa lại)
            </span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={255}
              rows={3}
              placeholder="Vd: Thiếu đáp án ở nhiều câu, tên đề chưa rõ môn học..."
              className="resize-none rounded-xl border border-solid border-disable bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRejecting(null)}
              className="h-10 cursor-pointer rounded-xl bg-theme text-sm font-semibold hover:brightness-95"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                const target = rejecting;
                setRejecting(null);
                if (target) review(target, "reject", note);
              }}
              className="h-10 cursor-pointer rounded-xl bg-rose-600 text-sm font-semibold text-white hover:brightness-95"
            >
              Từ chối
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
