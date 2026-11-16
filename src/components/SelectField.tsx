"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCheck,
  faChevronDown,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type SelectOption<V extends string = string> = {
  value: V;
  label: string;
  /** Dòng phụ nhỏ bên dưới nhãn (vd vai trò). */
  hint?: string;
  /** Số đếm bên phải (vd số người trong nhóm). */
  count?: number;
  /** Chấm màu bên trái (class bg-*). */
  dot?: string;
};

type SelectFieldProps<V extends string> = {
  value: V;
  onChange: (value: V) => void;
  options: SelectOption<V>[];
  /** Nhãn cho trình đọc màn hình. */
  ariaLabel: string;
  /** Icon trước nhãn trên nút. */
  icon?: IconDefinition;
  /** Chữ trước giá trị trên nút, vd "Sắp xếp:". */
  prefix?: ReactNode;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  /** Class thêm cho nút (vd đổi màu theo giá trị). */
  triggerClassName?: string;
  /** Độ rộng menu tối thiểu = nút (mặc định) hoặc tự co. */
  menuClassName?: string;
  align?: "start" | "end";
  /** false → render menu tại chỗ (trong Dialog / Drawer). */
  portal?: boolean;
};

const SIZES = {
  sm: "h-9 rounded-lg px-2.5 text-sm",
  md: "h-10 rounded-xl px-3 text-sm",
  lg: "h-11 rounded-xl px-3.5 text-sm",
};

/**
 * Ô chọn dùng chung (thay <select> mặc định của trình duyệt): nút + menu thả xuống,
 * có dấu ✓ ở mục đang chọn, đi bằng phím ↑ ↓ Home End, Enter để chọn, Esc để đóng,
 * gõ chữ cái đầu để nhảy tới mục. Danh sách dài (> SEARCH_MIN mục) có ô tìm kiếm
 * (không phân biệt dấu).
 */
/** Từ số mục này trở lên thì menu có ô tìm kiếm. */
const SEARCH_MIN = 11;

const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export default function SelectField<V extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  icon,
  prefix,
  disabled,
  size = "md",
  className,
  triggerClassName,
  menuClassName,
  align = "start",
  portal = true,
}: SelectFieldProps<V>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchable = options.length >= SEARCH_MIN;
  const q = fold(query.trim());
  const shown = q
    ? options.filter((o) => fold(`${o.label} ${o.hint ?? ""}`).includes(q))
    : options;
  const listId = useId();
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  const openMenu = (open: boolean) => {
    setOpen(open);
    if (open) {
      setQuery("");
      setActive(selectedIndex);
    }
  };

  const pick = (index: number) => {
    const option = shown[index];
    if (!option) return;
    if (option.value !== value) onChange(option.value);
    setOpen(false);
  };

  const move = (index: number) => {
    if (!shown.length) return;
    const next = (index + shown.length) % shown.length;
    setActive(next);
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${next}"]`)
      ?.scrollIntoView({ block: "nearest" });
  };

  const onListKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") move(active + 1);
    else if (e.key === "ArrowUp") move(active - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(shown.length - 1);
    else if (e.key === "Enter" || (e.key === " " && !searchable)) pick(active);
    else if (!searchable && e.key.length === 1 && /\S/.test(e.key)) {
      // Gõ chữ cái → nhảy tới mục kế tiếp bắt đầu bằng chữ đó.
      const ch = e.key.toLowerCase();
      for (let i = 1; i <= shown.length; i++) {
        const idx = (active + i) % shown.length;
        if (shown[idx].label.toLowerCase().startsWith(ch)) {
          move(idx);
          break;
        }
      }
    } else return;
    e.preventDefault();
  };

  return (
    <Popover open={open} onOpenChange={openMenu}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              openMenu(true);
            }
          }}
          className={cn(
            "group flex min-w-0 cursor-pointer items-center gap-2 border border-solid border-disable bg-surface text-left font-medium text-text transition-colors outline-none hover:border-primary/50 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50 data-[state=open]:border-primary data-[state=open]:ring-3 data-[state=open]:ring-primary/15",
            SIZES[size],
            className,
            triggerClassName,
          )}
        >
          {icon && (
            <FontAwesomeIcon
              icon={icon}
              className="shrink-0 text-xs text-text/45"
            />
          )}
          {selected?.dot && (
            <span
              className={cn("h-2 w-2 shrink-0 rounded-full", selected.dot)}
            />
          )}
          <span className="min-w-0 flex-1 truncate text-sm">
            {prefix && <span className="text-sm text-text/50">{prefix} </span>}
            {selected?.label ?? ""}
          </span>
          <FontAwesomeIcon
            icon={faChevronDown}
            className="shrink-0 text-[0.625rem] text-text/40 transition-transform duration-200 group-data-[state=open]:rotate-180"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={6}
        portal={portal}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (searchRef.current ?? listRef.current)?.focus();
          listRef.current
            ?.querySelector<HTMLElement>(`[data-index="${selectedIndex}"]`)
            ?.scrollIntoView({ block: "nearest" });
        }}
        className={cn(
          "min-w-(--radix-popover-trigger-width) overflow-hidden rounded-xl border border-solid border-disable bg-surface p-1 text-text shadow-[0_0.75rem_2rem_-0.5rem_rgba(0,0,0,0.22)]",
          menuClassName,
        )}
      >
        {searchable && (
          <label className="relative mb-1 block">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-text/40"
            />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onListKey}
              placeholder="Tìm..."
              aria-label={`Tìm trong ${ariaLabel}`}
              aria-controls={listId}
              className="h-9 w-full rounded-lg bg-theme pr-2.5 pl-8 text-sm text-text outline-none placeholder:text-text/40"
            />
          </label>
        )}
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={ariaLabel}
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKey}
          className="max-h-64 overflow-y-auto outline-none"
        >
          {shown.length === 0 && (
            <li className="px-2.5 py-3 text-center text-sm text-text/50">
              Không có kết quả
            </li>
          )}
          {shown.map((option, i) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value || "__empty"}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                  i === active && "bg-theme",
                  isSelected && "font-semibold text-primary",
                )}
              >
                {option.dot && (
                  <span
                    className={cn("h-2 w-2 shrink-0 rounded-full", option.dot)}
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{option.label}</span>
                  {option.hint && (
                    <span className="block truncate text-xs font-normal text-text/50">
                      {option.hint}
                    </span>
                  )}
                </span>
                {option.count !== undefined && (
                  <span className="shrink-0 text-xs font-normal text-text/45 tabular-nums">
                    {option.count}
                  </span>
                )}
                <FontAwesomeIcon
                  icon={faCheck}
                  className={cn(
                    "w-3 shrink-0 text-xs text-primary",
                    !isSelected && "invisible",
                  )}
                />
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
