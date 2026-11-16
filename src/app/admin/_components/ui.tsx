"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { getMessageRole } from "@/utils/roleController";

const nf = new Intl.NumberFormat("vi-VN");
export const formatNumber = (n?: number | null) => nf.format(n ?? 0);

export const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 xsm:mb-4 xsm:flex-col xsm:items-start">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold xsm:text-xl">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-text/60">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  extra,
  className,
  children,
}: {
  title?: string;
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border border-solid border-disable bg-surface",
        className,
      )}
    >
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-solid border-disable px-5 py-3.5 xsm:px-4">
          <h2 className="text-sm font-semibold">{title}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  orange: "bg-orange-500/12 text-orange-500",
  sky: "bg-sky-500/12 text-sky-500",
  emerald: "bg-emerald-500/12 text-emerald-500",
  violet: "bg-violet-500/12 text-violet-500",
} as const;

export function StatCard({
  icon,
  label,
  value,
  hint,
  tone = "orange",
}: {
  icon: IconDefinition;
  label: string;
  value?: number | null;
  /** Dòng phụ, vd "+12 trong tháng". */
  hint?: ReactNode;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-solid border-disable bg-surface p-5 xsm:gap-3 xsm:p-4">
      <span
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl xsm:h-10 xsm:w-10",
          TONES[tone],
        )}
      >
        <FontAwesomeIcon icon={icon} />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-text/55">{label}</p>
        <p className="mt-0.5 text-2xl font-bold tabular-nums xsm:text-xl">
          {value == null ? (
            <span className="inline-block h-7 w-14 animate-pulse rounded bg-disable/60 align-middle" />
          ) : (
            formatNumber(value)
          )}
        </p>
        {hint && <p className="mt-0.5 text-xs text-text/50">{hint}</p>}
      </div>
    </div>
  );
}

const ROLE_STYLE: Record<string, string> = {
  administrator: "bg-linear-to-r from-primary to-amber-500 text-white",
  manager: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  person: "bg-theme text-text/70",
  ban: "bg-rose-500/12 text-rose-600",
};

export function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        ROLE_STYLE[role] ?? ROLE_STYLE.person,
      )}
    >
      {getMessageRole(role)}
    </span>
  );
}

/** Phân trang: « 1 … 4 5 [6] 7 8 … 20 ». */
export function Pagination({
  page,
  lastPage,
  total,
  onChange,
}: {
  page: number;
  lastPage: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (lastPage <= 1) {
    return (
      <p className="px-5 py-3 text-center text-xs text-text/50">
        {formatNumber(total)} mục
      </p>
    );
  }
  const pages = new Set([1, lastPage, page - 1, page, page + 1]);
  const list = [...pages]
    .filter((p) => p >= 1 && p <= lastPage)
    .sort((a, b) => a - b);

  const btn =
    "flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  return (
    // Căn giữa: các nút trang ở giữa, tổng số mục ngay bên dưới.
    <div className="flex flex-col items-center gap-1.5 px-5 py-3.5 xsm:px-4">
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className={cn(btn, "hover:bg-theme")}
        >
          <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
        </button>
        {list.map((p, i) => (
          <span key={p} className="flex items-center gap-1">
            {i > 0 && p - list[i - 1] > 1 && (
              <span className="px-1 text-xs text-text/40">…</span>
            )}
            <button
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                btn,
                p === page
                  ? "bg-primary text-white"
                  : "text-text/70 hover:bg-theme",
              )}
            >
              {p}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label="Trang sau"
          disabled={page >= lastPage}
          onClick={() => onChange(page + 1)}
          className={cn(btn, "hover:bg-theme")}
        >
          <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
        </button>
      </div>
      <p className="text-xs text-text/50">
        Trang {formatNumber(page)} / {formatNumber(lastPage)} ·{" "}
        {formatNumber(total)} mục
      </p>
    </div>
  );
}

/** Ô tìm kiếm / select dùng chung cho thanh lọc. */
export const fieldClass =
  "h-10 rounded-xl border border-solid border-disable bg-surface px-3 text-sm text-text outline-none transition-colors focus:border-primary";
