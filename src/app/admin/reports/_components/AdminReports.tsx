"use client";

import {
  faArrowUpRightFromSquare,
  faCheck,
  faFlag,
  faMagnifyingGlass,
  faPenToSquare,
  faRotateLeft,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useEffect, useState } from "react";

import Avatar from "@/components/Avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import useDebounce from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { Paginated } from "@/types/admin";
import SelectField from "@/components/SelectField";

import { REPORTS_CHANGED_EVENT } from "../../_components/AdminShell";
import {
  fieldClass,
  formatDate,
  formatNumber,
  PageHeader,
  Pagination,
  Panel,
} from "../../_components/ui";

type Report = {
  id: number;
  question_position: number | null;
  question_content: string | null;
  question_id: number | null;
  reason: string;
  message: string | null;
  status: "open" | "resolved" | "dismissed";
  handle_note: string | null;
  handled_at: string | null;
  created_at: string;
  example: {
    slug: string;
    name: string;
    user: { uuid: string; name: string } | null;
  } | null;
  user: { uuid: string; name: string; avatar: string | null } | null;
  handler: { uuid: string; name: string } | null;
};

type ReportsResponse = Paginated<Report> & {
  counts: Record<string, number>;
};

const REASONS: Record<string, string> = {
  wrong_answer: "Đáp án sai",
  typo: "Lỗi chính tả",
  unclear: "Khó hiểu",
  image: "Ảnh lỗi",
  other: "Khác",
};

const STATUSES = [
  { value: "open", label: "Đang mở" },
  { value: "resolved", label: "Đã sửa" },
  { value: "dismissed", label: "Bỏ qua" },
  { value: "", label: "Tất cả" },
] as const;

const STATUS_STYLE = {
  open: "bg-rose-500/12 text-rose-600",
  resolved: "bg-emerald-500/12 text-emerald-600",
  dismissed: "bg-theme text-text/60",
};

export default function AdminReports() {
  const { showToast } = useGlobalContext();
  const [status, setStatus] = useState<string>("open");
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReportsResponse>();
  const [reload, setReload] = useState(0);
  const queryKey = JSON.stringify([status, reason, debounced, page, reload]);
  const [loadedKey, setLoadedKey] = useState<string>();
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    let cancelled = false;
    request
      .get<ReportsResponse>("admin/reports", {
        params: {
          status: status || undefined,
          reason: reason || undefined,
          search: debounced.trim() || undefined,
          page,
          per_page: 15,
        },
      })
      .then(({ data }) => !cancelled && setData(data))
      .catch(() => !cancelled && showToast("Không tải được báo lỗi"))
      .finally(() => !cancelled && setLoadedKey(queryKey));
    return () => {
      cancelled = true;
    };
  }, [status, reason, debounced, page, reload, queryKey, showToast]);

  const changeFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const [noteFor, setNoteFor] = useState<{
    report: Report;
    next: "resolved" | "dismissed";
  } | null>(null);
  const [note, setNote] = useState("");

  const handle = async (
    report: Report,
    next: Report["status"],
    noteText?: string,
  ) => {
    try {
      await request.patch(`admin/reports/${report.id}`, {
        status: next,
        note: noteText?.trim() || null,
      });
      showToast(
        next === "resolved"
          ? "Đã đánh dấu đã sửa"
          : next === "dismissed"
            ? "Đã bỏ qua báo lỗi"
            : "Đã mở lại báo lỗi",
        { type: "success" },
      );
      window.dispatchEvent(new Event(REPORTS_CHANGED_EVENT));
      setReload((n) => n + 1);
    } catch {
      showToast("Thao tác thất bại");
    }
  };

  const askNote = (report: Report, next: "resolved" | "dismissed") => {
    setNote("");
    setNoteFor({ report, next });
  };

  const counts = data?.counts ?? {};
  const reports = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Báo lỗi câu hỏi"
        description="Người làm đề báo câu sai đáp án, lỗi chính tả, khó hiểu... Sửa đề rồi đánh dấu đã sửa."
      />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-solid border-disable px-4 py-3 xsm:px-3">
          <div className="relative min-w-[16rem] flex-1 xsm:min-w-0 xsm:basis-full">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-text/40"
            />
            <input
              value={search}
              onChange={(e) => changeFilter(() => setSearch(e.target.value))}
              placeholder="Tìm theo tên đề, nội dung câu, mô tả..."
              className={cn(fieldClass, "w-full pl-9")}
            />
          </div>
          <SelectField
            value={reason}
            onChange={(v) => changeFilter(() => setReason(v))}
            ariaLabel="Loại lỗi"
            align="end"
            className="w-48 xsm:w-auto xsm:flex-1"
            options={[
              { value: "", label: "Mọi loại lỗi" },
              ...Object.entries(REASONS).map(([v, l]) => ({
                value: v,
                label: l,
              })),
            ]}
          />
        </div>
        <div className="flex flex-wrap gap-1.5 border-b border-solid border-disable px-4 py-2.5 xsm:flex-nowrap xsm:overflow-x-auto xsm:px-3">
          {STATUSES.map((st) => (
            <button
              key={st.value || "all"}
              type="button"
              aria-pressed={status === st.value}
              onClick={() => changeFilter(() => setStatus(st.value))}
              className={cn(
                "flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3 text-xs font-medium whitespace-nowrap transition-colors",
                status === st.value
                  ? "border-primary bg-primary text-white"
                  : "border-disable bg-surface text-text/70 hover:border-primary/50",
              )}
            >
              <span className="text-xs">{st.label}</span>
              {st.value && (
                <span className="text-xs tabular-nums opacity-75">
                  {formatNumber(counts[st.value] ?? 0)}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading && !data ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-disable/40"
              />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-500">
              <FontAwesomeIcon icon={faFlag} />
            </span>
            <p className="text-sm font-semibold">Không có báo lỗi nào</p>
            <p className="text-xs text-text/55">
              {status === "open"
                ? "Mọi báo lỗi đã được xử lý."
                : "Thử đổi bộ lọc."}
            </p>
          </div>
        ) : (
          <ul
            className={cn(
              "divide-y divide-solid divide-disable",
              loading && "opacity-60",
            )}
          >
            {reports.map((r) => (
              <li
                key={r.id}
                className="flex gap-4 px-5 py-4 xsm:flex-col xsm:gap-3 xsm:px-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                        STATUS_STYLE[r.status],
                      )}
                    >
                      {STATUSES.find((s) => s.value === r.status)?.label}
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-700 dark:text-amber-400">
                      {REASONS[r.reason] ?? r.reason}
                    </span>
                    {r.example ? (
                      <Link
                        href={ROUTES.previewExample(r.example.slug)}
                        target="_blank"
                        className="truncate text-sm font-semibold hover:text-primary"
                      >
                        {r.example.name}
                      </Link>
                    ) : (
                      <span className="text-sm text-text/50">Đề đã xóa</span>
                    )}
                    {r.question_position && (
                      <span className="text-xs text-text/55">
                        · Câu {r.question_position}
                      </span>
                    )}
                  </div>
                  {r.question_content && (
                    <p className="mt-2 line-clamp-2 rounded-lg bg-theme px-3 py-2 text-sm text-text/80">
                      {r.question_content}
                    </p>
                  )}
                  {r.message && (
                    <p className="mt-2 text-sm whitespace-pre-line">
                      “{r.message}”
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text/55">
                    <span className="flex items-center gap-1.5">
                      <Avatar url={r.user?.avatar ?? ""} size={18} />
                      <span className="text-xs">
                        {r.user?.name ?? "Người dùng đã xóa"}
                      </span>
                    </span>
                    <span className="text-xs">{formatDate(r.created_at)}</span>
                    {r.handler && (
                      <span className="text-xs">
                        · {r.status === "resolved" ? "Sửa" : "Bỏ qua"} bởi{" "}
                        {r.handler.name}
                        {r.handle_note ? `: ${r.handle_note}` : ""}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-stretch gap-1.5 xsm:flex-row xsm:flex-wrap">
                  {r.example && (
                    <Link
                      href={ROUTES.adminEditExam(r.example.slug)}
                      className="flex h-9 items-center justify-center gap-2 rounded-xl border border-solid border-disable px-3 text-xs font-semibold hover:border-primary hover:text-primary"
                    >
                      <FontAwesomeIcon
                        icon={faPenToSquare}
                        className="text-xs"
                      />
                      <span className="text-xs">Sửa đề</span>
                    </Link>
                  )}
                  {r.status === "open" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => askNote(r, "resolved")}
                        className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:brightness-95"
                      >
                        <FontAwesomeIcon icon={faCheck} className="text-xs" />
                        <span className="text-xs">Đã sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => askNote(r, "dismissed")}
                        className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-theme px-3 text-xs font-semibold text-text/70 hover:brightness-95"
                      >
                        <FontAwesomeIcon icon={faXmark} className="text-xs" />
                        <span className="text-xs">Bỏ qua</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handle(r, "open")}
                      className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl bg-theme px-3 text-xs font-semibold text-text/70 hover:brightness-95"
                    >
                      <FontAwesomeIcon
                        icon={faRotateLeft}
                        className="text-xs"
                      />
                      <span className="text-xs">Mở lại</span>
                    </button>
                  )}
                  {r.example && (
                    <Link
                      href={ROUTES.previewExample(r.example.slug)}
                      target="_blank"
                      className="flex h-9 items-center justify-center gap-2 px-3 text-xs text-text/55 hover:text-primary"
                    >
                      <FontAwesomeIcon
                        icon={faArrowUpRightFromSquare}
                        className="text-xs"
                      />
                      <span className="text-xs">Xem đề</span>
                    </Link>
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
      <Dialog open={!!noteFor} onOpenChange={(o) => !o && setNoteFor(null)}>
        <DialogContent className="w-[28rem] max-w-[calc(100%-1.5rem)] gap-4 rounded-2xl border-disable bg-surface p-6 text-text xsm:p-5">
          <DialogTitle className="text-lg font-semibold">
            {noteFor?.next === "resolved"
              ? "Đánh dấu đã sửa"
              : "Bỏ qua báo lỗi"}
          </DialogTitle>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">
              {noteFor?.next === "resolved"
                ? "Đã sửa gì? (không bắt buộc)"
                : "Lý do bỏ qua (không bắt buộc)"}
            </span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              className="resize-none rounded-xl border border-solid border-disable bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setNoteFor(null)}
              className="h-10 cursor-pointer rounded-xl bg-theme text-sm font-semibold hover:brightness-95"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                const target = noteFor;
                setNoteFor(null);
                if (target) handle(target.report, target.next, note);
              }}
              className={cn(
                "h-10 cursor-pointer rounded-xl text-sm font-semibold text-white hover:brightness-95",
                noteFor?.next === "resolved" ? "bg-emerald-600" : "bg-text/70",
              )}
            >
              Xác nhận
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
