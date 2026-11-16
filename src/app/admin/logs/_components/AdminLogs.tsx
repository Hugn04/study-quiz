"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faBan,
  faBolt,
  faEye,
  faEyeSlash,
  faFileCircleXmark,
  faFileExport,
  faCloudArrowDown,
  faFlag,
  faImage,
  faLayerGroup,
  faLockOpen,
  faMagnifyingGlass,
  faPalette,
  faPenToSquare,
  faThumbtack,
  faUserShield,
  faUserSlash,
  faUserCheck,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import Avatar from "@/components/Avatar";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import useDebounce from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { Paginated } from "@/types/admin";
import { getMessageRole, isAdministrator } from "@/utils/roleController";
import SelectField from "@/components/SelectField";

import { PageHeader, Pagination, Panel } from "../../_components/ui";

type LogEntry = {
  id: number;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
  actor: {
    uuid: string | null;
    name: string;
    avatar: string | null;
    role: string | null;
  };
};

type LogsResponse = Paginated<LogEntry> & {
  actors: { uuid: string; name: string; role: string }[];
};

const GROUPS = [
  { value: "", label: "Tất cả" },
  { value: "user.", label: "Người dùng" },
  { value: "exam.", label: "Đề thi" },
  { value: "report.", label: "Báo lỗi" },
  { value: "sector.", label: "Ngành học" },
  { value: "settings.", label: "Giao diện" },
  { value: "images.", label: "Dọn ảnh" },
  { value: "export.", label: "Xuất dữ liệu" },
  { value: "import.", label: "Lấy đề" },
];

const DAYS = [
  { value: "", label: "Mọi lúc" },
  { value: "7", label: "7 ngày" },
  { value: "30", label: "30 ngày" },
  { value: "90", label: "90 ngày" },
];

const FIELD_LABELS: Record<string, string> = {
  primary_color: "màu chủ đạo",
  logo: "logo",
  default_card: "ảnh đề mặc định",
  default_avatar: "avatar mặc định",
  default_banner: "ảnh bìa mặc định",
  avatar_frame: "khung avatar quản trị",
  og_image: "ảnh chia sẻ mạng xã hội",
  announcement: "thông báo",
  site_name: "tên site",
  site_description: "mô tả site",
  contact_email: "email liên hệ",
  facebook_url: "Facebook",
  youtube_url: "YouTube",
  tiktok_url: "TikTok",
};

const b = (text: ReactNode) => <b className="text-sm font-semibold">{text}</b>;

/** Biểu tượng + màu + câu mô tả cho từng loại thao tác. */
function describe(log: LogEntry): {
  icon: IconDefinition;
  tone: string;
  text: ReactNode;
} {
  const target = b(log.target_label ?? "—");
  const meta = log.meta ?? {};
  switch (log.action) {
    case "user.role":
      return {
        icon: faUserShield,
        tone: "bg-violet-500/12 text-violet-500",
        text: (
          <>
            đổi quyền của {target} từ {b(getMessageRole(String(meta.from)))}{" "}
            thành {b(getMessageRole(String(meta.to)))}
          </>
        ),
      };
    case "user.ban":
      return {
        icon: faBan,
        tone: "bg-rose-500/12 text-rose-500",
        text: (
          <>
            khóa tài khoản {target}
            {meta.reason ? <> — lý do: “{String(meta.reason)}”</> : null}
          </>
        ),
      };
    case "user.unban":
      return {
        icon: faLockOpen,
        tone: "bg-emerald-500/12 text-emerald-500",
        text: <>mở khóa tài khoản {target}</>,
      };
    case "user.block_create":
      return {
        icon: faUserSlash,
        tone: "bg-amber-500/15 text-amber-600",
        text: <>chặn {target} tạo đề thi</>,
      };
    case "user.allow_create":
      return {
        icon: faUserCheck,
        tone: "bg-emerald-500/12 text-emerald-500",
        text: <>cho {target} tạo đề thi trở lại</>,
      };
    case "exam.update":
      return {
        icon: faPenToSquare,
        tone: "bg-sky-500/12 text-sky-500",
        text: (
          <>
            sửa đề {target}
            {meta.author ? <> của {String(meta.author)}</> : null}
          </>
        ),
      };
    case "exam.delete":
      return {
        icon: faFileCircleXmark,
        tone: "bg-rose-500/12 text-rose-500",
        text: (
          <>
            xóa đề {target}
            {meta.author ? <> của {String(meta.author)}</> : null}
          </>
        ),
      };
    case "exam.hide":
      return {
        icon: faEyeSlash,
        tone: "bg-amber-500/15 text-amber-600",
        text: (
          <>
            ẩn đề {target}
            {meta.reason ? <> — lý do: “{String(meta.reason)}”</> : null}
          </>
        ),
      };
    case "exam.unhide":
      return {
        icon: faEye,
        tone: "bg-emerald-500/12 text-emerald-500",
        text: <>hiện lại đề {target}</>,
      };
    case "exam.pin":
      return {
        icon: faThumbtack,
        tone: "bg-primary/12 text-primary",
        text: <>ghim đề {target} lên trang chủ</>,
      };
    case "exam.unpin":
      return {
        icon: faThumbtack,
        tone: "bg-theme text-text/60",
        text: <>bỏ ghim đề {target}</>,
      };
    case "report.resolve":
    case "report.dismiss":
      return {
        icon: faFlag,
        tone:
          log.action === "report.resolve"
            ? "bg-emerald-500/12 text-emerald-500"
            : "bg-theme text-text/60",
        text: (
          <>
            {log.action === "report.resolve" ? "đã xử lý" : "bỏ qua"} báo lỗi ở
            đề {target}
          </>
        ),
      };
    case "sector.create":
      return {
        icon: faLayerGroup,
        tone: "bg-sky-500/12 text-sky-500",
        text: <>thêm ngành {target}</>,
      };
    case "sector.update":
      return {
        icon: faLayerGroup,
        tone: "bg-sky-500/12 text-sky-500",
        text: meta.from ? (
          <>
            đổi tên ngành {b(String(meta.from))} thành {target}
          </>
        ) : (
          <>sửa ngành {target}</>
        ),
      };
    case "sector.delete":
      return {
        icon: faLayerGroup,
        tone: "bg-rose-500/12 text-rose-500",
        text: <>xóa ngành {target}</>,
      };
    case "settings.update": {
      const fields = (Array.isArray(meta.fields) ? meta.fields : []).map(
        (f) => FIELD_LABELS[String(f)] ?? String(f),
      );
      return {
        icon: faPalette,
        tone: "bg-primary/12 text-primary",
        text: (
          <>đổi {fields.length ? b(fields.join(", ")) : "cấu hình giao diện"}</>
        ),
      };
    }
    case "export.users":
      return {
        icon: faFileExport,
        tone: "bg-sky-500/12 text-sky-500",
        text: <>xuất danh sách người dùng (CSV)</>,
      };
    case "export.attempts":
      return {
        icon: faFileExport,
        tone: "bg-sky-500/12 text-sky-500",
        text: <>xuất lượt thi của đề {target} (CSV)</>,
      };
    case "import.create":
      return {
        icon: faCloudArrowDown,
        tone: "bg-emerald-500/12 text-emerald-500",
        text: (
          <>
            tạo đề {target} từ {String(meta.source ?? "nguồn ngoài")}
            {meta.questions ? <> ({String(meta.questions)} câu)</> : null}
          </>
        ),
      };
    case "import.fetch":
      return {
        icon: faCloudArrowDown,
        tone: "bg-primary/12 text-primary",
        text: (
          <>
            lấy đề {target} từ nguồn ngoài
            {meta.questions ? <> ({String(meta.questions)} câu)</> : null}
          </>
        ),
      };
    case "images.prune":
      return {
        icon: faImage,
        tone: "bg-amber-500/15 text-amber-600",
        text: <>xóa {b(String(meta.count ?? 0))} link ảnh hỏng</>,
      };
    default:
      return {
        icon: faBolt,
        tone: "bg-theme text-text/60",
        text: (
          <>
            {log.action} {target}
          </>
        ),
      };
  }
}

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** Link tới đối tượng (nếu còn tồn tại / mở được). */
function targetHref(log: LogEntry) {
  if (!log.target_id) return null;
  if (log.target_type === "user") return ROUTES.profile(log.target_id);
  if (log.target_type === "exam" && log.action !== "exam.delete")
    return ROUTES.adminEditExam(log.target_id);
  return null;
}

/** Nhật ký quản trị (CHỈ administrator): dòng thời gian, lọc theo nhóm / thời gian / người làm. */
export default function AdminLogs() {
  const { user } = useAuth();
  const { showToast } = useGlobalContext();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const [days, setDays] = useState("");
  const [actor, setActor] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const debounced = useDebounce(search.trim(), 400);
  const allowed = isAdministrator(user?.role);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    request
      .get<LogsResponse>("admin/logs", {
        params: {
          search: debounced || undefined,
          action: group || undefined,
          days: days || undefined,
          actor: actor || undefined,
          page,
          per_page: 30,
        },
      })
      .then(({ data }) => !cancelled && setData(data))
      .catch(() => !cancelled && showToast("Không tải được nhật ký"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [allowed, debounced, group, days, actor, page, showToast]);

  if (!allowed) {
    return (
      <h1 className="py-16 text-center text-sm font-normal text-text/60">
        Chỉ quản trị viên xem được nhật ký quản trị.
      </h1>
    );
  }

  const change = (apply: () => void) => {
    apply();
    setPage(1);
    setLoading(true);
  };

  const logs = data?.data ?? [];
  const chip = (active: boolean) =>
    cn(
      "h-8 shrink-0 cursor-pointer rounded-full border border-solid px-3 text-xs font-medium whitespace-nowrap transition-colors",
      active
        ? "border-primary bg-primary text-white"
        : "border-disable bg-surface text-text/70 hover:border-primary/50",
    );

  return (
    <>
      <PageHeader
        title="Nhật ký quản trị"
        description="Ai đã làm gì trong trang quản trị: đổi quyền, khóa tài khoản, sửa / ẩn / xóa đề, đổi giao diện..."
      />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-solid border-disable p-4 xsm:p-3">
          <div className="flex gap-2.5 xsm:flex-col">
            <label className="relative flex-1">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-text/40"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => change(() => setSearch(e.target.value))}
                placeholder="Tìm theo người làm hoặc đối tượng..."
                aria-label="Tìm trong nhật ký"
                className="h-11 w-full rounded-xl border border-solid border-disable bg-theme/50 pr-3 pl-10 text-sm outline-none focus:border-primary focus:bg-surface"
              />
            </label>
            <SelectField
              value={actor}
              onChange={(v) => change(() => setActor(v))}
              ariaLabel="Người làm"
              size="lg"
              align="end"
              className="w-60 xsm:w-auto xsm:flex-1"
              options={[
                { value: "", label: "Mọi người làm" },
                ...(data?.actors ?? []).map((a) => ({
                  value: a.uuid,
                  label: a.name,
                  hint: getMessageRole(a.role),
                })),
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 xsm:flex-nowrap xsm:overflow-x-auto">
            {GROUPS.map((g) => (
              <button
                key={g.value || "all"}
                type="button"
                className={chip(group === g.value)}
                onClick={() => change(() => setGroup(g.value))}
              >
                {g.label}
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-disable xsm:hidden" />
            {DAYS.map((d) => (
              <button
                key={d.value || "all"}
                type="button"
                className={chip(days === d.value)}
                onClick={() => change(() => setDays(d.value))}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dòng thời gian, nhóm theo ngày */}
        <ol className={cn("px-5 py-2 xsm:px-3", loading && "opacity-60")}>
          {logs.map((log, i) => {
            const { icon, tone, text } = describe(log);
            const href = targetHref(log);
            const newDay =
              i === 0 ||
              dayKey(logs[i - 1].created_at) !== dayKey(log.created_at);
            return (
              <li key={log.id}>
                {newDay && (
                  <p className="pt-4 pb-2 text-xs font-semibold tracking-wide text-text/45 uppercase">
                    {dayKey(log.created_at)}
                  </p>
                )}
                <div className="flex items-start gap-3 rounded-xl px-2 py-2.5 hover:bg-theme/50">
                  <span
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm",
                      tone,
                    )}
                  >
                    <FontAwesomeIcon icon={icon} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-relaxed wrap-break-word">
                      {b(log.actor.name)}{" "}
                      <span className="text-xs text-text/45">
                        ({getMessageRole(log.actor.role)})
                      </span>{" "}
                      {text}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-text/45">
                      <span className="text-xs">{timeOf(log.created_at)}</span>
                      {href && (
                        <Link
                          href={href}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Xem
                        </Link>
                      )}
                    </p>
                  </div>
                  <Avatar url={log.actor.avatar ?? ""} size={28} />
                </div>
              </li>
            );
          })}
        </ol>
        {!loading && logs.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-text/50">
            Chưa có thao tác nào khớp bộ lọc.
          </p>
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
    </>
  );
}
