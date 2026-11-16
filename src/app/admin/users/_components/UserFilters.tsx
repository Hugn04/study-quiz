"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowDownWideShort,
  faCalendarDays,
  faChartLine,
  faCircleHalfStroke,
  faMagnifyingGlass,
  faRotateLeft,
  faUserShield,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { cn } from "@/lib/utils";
import { getMessageRole, ROLES } from "@/utils/roleController";
import SelectField from "@/components/SelectField";

import { formatNumber } from "../../_components/ui";

export type UserFilterState = {
  search: string;
  role: string;
  status: string;
  activity: string;
  joined: string;
  /** "1" = chỉ người đang online. */
  online: string;
  sort: string;
};

export const EMPTY_FILTERS: UserFilterState = {
  search: "",
  role: "",
  status: "",
  activity: "",
  joined: "",
  online: "",
  sort: "role",
};

/** Số người theo nhóm (toàn hệ thống) — `facets` của GET admin/users. */
export type UserFacets = {
  total: number;
  /** Đang online (5 phút). */
  online?: number;
  roles: Record<string, number>;
  status: { active: number; banned: number; restricted: number };
};

type Option = { value: string; label: string; count?: number; tone?: string };

const SORTS: Option[] = [
  { value: "role", label: "Theo quyền" },
  { value: "newest", label: "Mới tham gia" },
  { value: "oldest", label: "Tham gia lâu nhất" },
  { value: "name", label: "Tên A → Z" },
  { value: "exams", label: "Nhiều đề thi nhất" },
  { value: "attempts", label: "Làm bài nhiều nhất" },
  { value: "last_seen", label: "Hoạt động gần nhất" },
];

const ACTIVITY: Option[] = [
  { value: "", label: "Tất cả" },
  { value: "has_exams", label: "Có đề thi" },
  { value: "no_exams", label: "Chưa có đề" },
  { value: "has_attempts", label: "Đã làm bài" },
  { value: "inactive", label: "Chưa hoạt động" },
];

const JOINED: Option[] = [
  { value: "", label: "Mọi lúc" },
  { value: "7d", label: "7 ngày qua" },
  { value: "30d", label: "30 ngày qua" },
  { value: "90d", label: "90 ngày qua" },
  { value: "year", label: "Năm nay" },
];

/** Nhãn ngắn của bộ lọc đang bật (dòng "đang lọc"). */
const LABELS: Record<
  keyof Omit<UserFilterState, "search" | "sort">,
  Record<string, string>
> = {
  online: { "1": "Đang online" },
  role: {
    [ROLES.administrator]: getMessageRole(ROLES.administrator),
    [ROLES.manager]: getMessageRole(ROLES.manager),
    [ROLES.person]: getMessageRole(ROLES.person),
  },
  status: {
    active: "Đang hoạt động",
    banned: "Đã khóa",
    restricted: "Chặn tạo đề",
  },
  activity: Object.fromEntries(
    ACTIVITY.filter((o) => o.value).map((o) => [o.value, o.label]),
  ),
  joined: Object.fromEntries(
    JOINED.filter((o) => o.value).map((o) => [
      o.value,
      `Tham gia ${o.label.toLowerCase()}`,
    ]),
  ),
};

function Chip({
  option,
  active,
  onClick,
}: {
  option: Option;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3 text-xs font-medium whitespace-nowrap transition-colors",
        active
          ? "border-primary bg-primary text-white shadow-[0_0.25rem_0.75rem_color-mix(in_srgb,var(--primary)_30%,transparent)]"
          : "border-disable bg-surface text-text/70 hover:border-primary/50 hover:text-text",
      )}
    >
      {option.tone && !active && (
        <span className={cn("h-1.5 w-1.5 rounded-full", option.tone)} />
      )}
      <span className="text-xs">{option.label}</span>
      {option.count !== undefined && (
        <span
          className={cn(
            "rounded-full px-1.5 text-[0.6875rem] font-semibold tabular-nums",
            active ? "bg-white/25 text-white" : "bg-theme text-text/55",
          )}
        >
          {formatNumber(option.count)}
        </span>
      )}
    </button>
  );
}

function Group({
  icon,
  label,
  options,
  value,
  onChange,
}: {
  icon: IconDefinition;
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 xsm:flex-col xsm:items-start xsm:gap-1.5">
      <span className="flex w-[6.5rem] shrink-0 items-center gap-2 text-xs font-semibold text-text/55 xsm:w-auto">
        <FontAwesomeIcon icon={icon} className="w-3.5 text-xs" />
        <span className="text-xs">{label}</span>
      </span>
      {/* Mobile: cuộn ngang thay vì xuống nhiều dòng */}
      <div className="flex min-w-0 flex-wrap gap-1.5 xsm:-mx-3 xsm:w-[calc(100%+1.5rem)] xsm:flex-nowrap xsm:overflow-x-auto xsm:px-3 xsm:pb-1">
        {options.map((option) => (
          <Chip
            key={option.value || "all"}
            option={option}
            active={value === option.value}
            onClick={() => onChange(option.value)}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Thanh lọc người dùng: tìm kiếm + sắp xếp, các nhóm lọc dạng chip (kèm số lượng),
 * dòng tóm tắt bộ lọc đang bật (bấm × để bỏ từng cái).
 */
export default function UserFilters({
  filters,
  facets,
  total,
  onChange,
}: {
  filters: UserFilterState;
  facets?: UserFacets;
  /** Số kết quả khớp bộ lọc hiện tại. */
  total?: number;
  onChange: (patch: Partial<UserFilterState>) => void;
}) {
  const roles: Option[] = [
    { value: "", label: "Tất cả", count: facets?.total },
    {
      value: ROLES.administrator,
      label: getMessageRole(ROLES.administrator),
      count: facets?.roles[ROLES.administrator] ?? 0,
      tone: "bg-primary",
    },
    {
      value: ROLES.manager,
      label: getMessageRole(ROLES.manager),
      count: facets?.roles[ROLES.manager] ?? 0,
      tone: "bg-violet-500",
    },
    {
      value: ROLES.person,
      label: getMessageRole(ROLES.person),
      count: facets?.roles[ROLES.person] ?? 0,
      tone: "bg-sky-500",
    },
  ];
  const statuses: Option[] = [
    { value: "", label: "Tất cả" },
    {
      value: "active",
      label: "Đang hoạt động",
      count: facets?.status.active,
      tone: "bg-emerald-500",
    },
    {
      value: "banned",
      label: "Đã khóa",
      count: facets?.status.banned,
      tone: "bg-rose-500",
    },
    {
      value: "restricted",
      label: "Chặn tạo đề",
      count: facets?.status.restricted,
      tone: "bg-amber-500",
    },
  ];

  const active = (Object.keys(LABELS) as (keyof typeof LABELS)[]).filter(
    (key) => filters[key],
  );
  const hasAny =
    active.length > 0 ||
    filters.search.trim() !== "" ||
    filters.sort !== EMPTY_FILTERS.sort;

  return (
    <div className="border-b border-solid border-disable">
      {/* ---------- Tìm kiếm + sắp xếp ---------- */}
      <div className="flex items-center gap-2.5 p-4 xsm:flex-wrap xsm:p-3">
        <label className="relative min-w-0 flex-1 xsm:basis-full">
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-text/40"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Tìm theo tên hoặc email..."
            aria-label="Tìm người dùng"
            className="h-11 w-full rounded-xl border border-solid border-disable bg-theme/50 pr-3 pl-10 text-sm text-text outline-none transition-colors placeholder:text-text/40 focus:border-primary focus:bg-surface"
          />
        </label>
        {/* Bật / tắt nhanh: chỉ người đang online (hoạt động trong 5 phút) */}
        <button
          type="button"
          aria-pressed={!!filters.online}
          onClick={() => onChange({ online: filters.online ? "" : "1" })}
          className={cn(
            "flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-solid px-3.5 text-sm font-medium whitespace-nowrap transition-colors xsm:min-w-0 xsm:flex-1 xsm:basis-0 xsm:justify-center xsm:px-2.5",
            filters.online
              ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_0.25rem_0.75rem_rgba(16,185,129,0.3)]"
              : "border-disable bg-surface text-text/75 hover:border-emerald-500/60 hover:text-text",
          )}
        >
          <span className="relative flex h-2.5 w-2.5">
            {!filters.online && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
            )}
            <span
              className={cn(
                "relative inline-flex h-2.5 w-2.5 rounded-full",
                filters.online ? "bg-white" : "bg-emerald-500",
              )}
            />
          </span>
          <span className="text-sm">Đang online</span>
          {facets?.online !== undefined && (
            <span
              className={cn(
                "rounded-full px-1.5 text-[0.6875rem] font-semibold tabular-nums",
                filters.online
                  ? "bg-white/25 text-white"
                  : "bg-emerald-500/12 text-emerald-600",
              )}
            >
              {formatNumber(facets.online)}
            </span>
          )}
        </button>
        <SelectField
          value={filters.sort}
          onChange={(sort) => onChange({ sort })}
          ariaLabel="Sắp xếp"
          icon={faArrowDownWideShort}
          size="lg"
          align="end"
          className="w-56 xsm:w-auto xsm:min-w-0 xsm:flex-1 xsm:basis-0"
          options={SORTS.map((o) => ({ value: o.value, label: o.label }))}
        />
        {hasAny && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-text/60 transition-colors hover:bg-theme hover:text-primary xsm:h-9 xsm:basis-full xsm:justify-center"
          >
            <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
            <span className="text-sm">Xóa bộ lọc</span>
          </button>
        )}
      </div>

      {/* ---------- Nhóm lọc ---------- */}
      <div className="flex flex-col gap-3 border-t border-dashed border-disable bg-theme/30 px-4 py-3.5 xsm:gap-3 xsm:px-3">
        <Group
          icon={faUserShield}
          label="Quyền"
          options={roles}
          value={filters.role}
          onChange={(role) => onChange({ role })}
        />
        <Group
          icon={faCircleHalfStroke}
          label="Trạng thái"
          options={statuses}
          value={filters.status}
          onChange={(status) => onChange({ status })}
        />
        <Group
          icon={faChartLine}
          label="Hoạt động"
          options={ACTIVITY}
          value={filters.activity}
          onChange={(activity) => onChange({ activity })}
        />
        <Group
          icon={faCalendarDays}
          label="Tham gia"
          options={JOINED}
          value={filters.joined}
          onChange={(joined) => onChange({ joined })}
        />
      </div>

      {/* ---------- Tóm tắt ---------- */}
      <div className="flex flex-wrap items-center gap-2 border-t border-solid border-disable px-4 py-2.5 xsm:px-3">
        <span className="text-sm text-text/60">
          {total === undefined ? (
            "Đang tải..."
          ) : (
            <>
              Tìm thấy{" "}
              <b className="text-sm text-text">{formatNumber(total)}</b> người
              dùng
            </>
          )}
        </span>
        {active.map((key) => (
          <span
            key={key}
            className="flex h-7 items-center gap-1.5 rounded-full bg-primary/10 pr-1.5 pl-2.5 text-xs font-medium text-primary"
          >
            <span className="text-xs">
              {LABELS[key][filters[key]] ?? filters[key]}
            </span>
            <button
              type="button"
              aria-label={`Bỏ lọc ${LABELS[key][filters[key]] ?? filters[key]}`}
              onClick={() => onChange({ [key]: "" })}
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full hover:bg-primary/20"
            >
              <FontAwesomeIcon icon={faXmark} className="text-[0.625rem]" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
