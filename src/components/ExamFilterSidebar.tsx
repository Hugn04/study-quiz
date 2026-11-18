"use client";

import { Check, Search, X } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { Sector } from "@/types/exam";
import { SIZE_OPTIONS, type ExamQuery } from "@/utils/examFilter";

/** Bỏ dấu + chữ thường để tìm ngành ("cntt", "cong nghe" vẫn ra). */
const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

/** "Mọi số câu" + các mức số câu. */
const SIZE_ITEMS: { key: ExamQuery["size"]; name: string }[] = [
  { key: "", name: "Mọi số câu" },
  ...SIZE_OPTIONS,
];

const sectionTitle =
  "px-1 text-xs font-semibold tracking-wide text-text/50 uppercase";

/**
 * Cột bộ lọc bên trái lưới đề (chỉ desktop ≥ 1025px): danh sách ngành (có ô tìm + số đề),
 * số câu hỏi, xoá bộ lọc. Tablet / mobile dùng dropdown / drawer như cũ.
 */
export default function ExamFilterSidebar({
  query,
  sectors,
  counts,
  onChange,
  onClear,
}: {
  query: ExamQuery;
  sectors: Sector[];
  /** Số đề công khai theo slug ngành (null = không hiện số — vd "Đề của tôi"). */
  counts: Record<string, number> | null;
  onChange: (patch: Partial<ExamQuery>) => void;
  onClear: () => void;
}) {
  const [find, setFind] = useState("");
  const shown = find.trim()
    ? sectors.filter((s) => fold(s.name).includes(fold(find.trim())))
    : sectors;
  const total = counts
    ? Object.values(counts).reduce((sum, n) => sum + n, 0)
    : null;
  const active = !!query.sector || !!query.size;

  const row = (selected: boolean) =>
    cn(
      "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors",
      selected
        ? "bg-primary/10 font-semibold text-primary"
        : "text-text/80 hover:bg-theme hover:text-text",
    );

  return (
    <div className="flex max-h-full flex-col gap-5">
      {/* ---------- Ngành ---------- */}
      <section className="flex min-h-0 flex-col gap-2">
        <h2 className={sectionTitle}>Ngành</h2>
        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 size-3.5 text-text/40" />
          <input
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Tìm ngành..."
            aria-label="Tìm ngành"
            className="h-9 w-full rounded-lg border border-solid border-disable bg-surface pr-8 pl-8 text-sm text-text outline-none placeholder:text-text/40 focus:border-primary [&::-webkit-search-cancel-button]:hidden"
          />
          {find && (
            <button
              type="button"
              onClick={() => setFind("")}
              aria-label="Xoá ô tìm ngành"
              className="absolute right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-text/50 hover:bg-theme hover:text-text"
            >
              <X className="size-3" />
            </button>
          )}
        </label>

        <ul className="-mr-2 flex min-h-0 flex-col gap-0.5 overflow-y-auto pr-2">
          {!find.trim() && (
            <li>
              <button
                type="button"
                aria-pressed={!query.sector}
                onClick={() => onChange({ sector: "" })}
                className={row(!query.sector)}
              >
                <span className="min-w-0 flex-1 truncate text-sm">
                  Tất cả ngành
                </span>
                {total !== null && (
                  <span className="text-xs text-text/45 tabular-nums">
                    {total}
                  </span>
                )}
              </button>
            </li>
          )}
          {shown.map((sector) => {
            const selected = query.sector === sector.slug;
            const count = counts?.[sector.slug];
            return (
              <li key={sector.slug}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChange({ sector: selected ? "" : sector.slug })
                  }
                  title={sector.name}
                  className={cn(
                    row(selected),
                    count === 0 && !selected && "text-text/40",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {sector.name}
                  </span>
                  {count !== undefined && (
                    <span
                      className={cn(
                        "text-xs tabular-nums",
                        selected ? "text-primary" : "text-text/45",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {shown.length === 0 && (
            <li className="px-2.5 py-1.5 text-xs text-text/50">
              Không có ngành nào khớp.
            </li>
          )}
        </ul>
      </section>

      {/* ---------- Số câu hỏi ---------- */}
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>Số câu hỏi</h2>
        <div className="flex flex-col gap-0.5">
          {SIZE_ITEMS.map((o) => {
            const selected = query.size === o.key;
            return (
              <button
                key={o.key || "all"}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ size: o.key })}
                className={row(selected)}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-solid",
                    selected
                      ? "border-primary bg-primary text-white"
                      : "border-text/25",
                  )}
                >
                  {selected && <Check className="size-2.5" strokeWidth={3} />}
                </span>
                <span className="text-sm">{o.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {active && (
        <button
          type="button"
          onClick={onClear}
          className="h-9 shrink-0 cursor-pointer rounded-lg border border-solid border-disable bg-surface text-sm font-medium text-text/70 transition-colors hover:border-primary hover:text-primary"
        >
          Xoá bộ lọc
        </button>
      )}
    </div>
  );
}
