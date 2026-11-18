"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent,
  type Ref,
} from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useDebounce from "@/hooks/useDebounce";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";

export interface SelectRef<T> {
  getValue: () => T | null;
  validate: (isClick?: boolean) => string | false;
}

interface ValidateRules {
  require?: string;
  email?: string;
  showMessage?: string;
}

interface SelectProps<T> {
  /** Hiện nút × để bỏ chọn. */
  canClose?: boolean;
  style?: CSSProperties;
  className?: string;
  /** Ghi đè style nút mở (ví dụ bỏ viền khi nằm trong một khung khác). */
  triggerClassName?: string;
  /** Icon nhỏ đứng trước chữ trong nút mở (ví dụ icon sắp xếp). */
  icon?: ReactNode;
  validates?: ValidateRules;
  debouncedTime?: number;
  placeholder: string;
  items: T[];
  /** Có `filter` (và đủ nhiều lựa chọn) → hiện ô tìm kiếm trong dropdown. */
  filter?: (items: T[], searchQuery: string) => T[];
  /** true → luôn có ô tìm kiếm (kể cả khi ít lựa chọn); false → không bao giờ. */
  searchable?: boolean;
  render: (item: T) => string;
  onSelect?: (item: T | null) => void;
  defaultValue?: T;
  /** Nhãn nằm trên viền ô (giống Input). */
  title?: string;
  /** Render dropdown tại chỗ thay vì portal — dùng khi Select nằm trong Drawer / Dialog. */
  inline?: boolean;
  ref?: Ref<SelectRef<T>>;
}

/** Ít lựa chọn hơn số này thì không cần ô tìm kiếm. */
const SEARCH_MIN_ITEMS = 6;

/**
 * Dropdown kiểu combobox của shadcn (Popover + danh sách + tìm kiếm).
 * Giữ nguyên API cũ: `ref.getValue()` / `ref.validate()`, `onSelect`, `filter`, `render`.
 */
export default function Select<T>({
  items,
  filter,
  searchable,
  render,
  validates,
  defaultValue,
  title,
  debouncedTime = 0,
  onSelect,
  placeholder,
  canClose,
  style,
  className,
  triggerClassName,
  icon,
  inline,
  ref,
}: SelectProps<T>) {
  const { showToast } = useGlobalContext();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<T | null>(defaultValue ?? null);
  const [highlight, setHighlight] = useState(0);
  const [error, setError] = useState("");
  const debouncedQuery = useDebounce(query, debouncedTime);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const showSearch =
    !!filter && (searchable ?? items.length >= SEARCH_MIN_ITEMS);
  const options = showSearch && filter ? filter(items, debouncedQuery) : items;
  // So theo nhãn: defaultValue thường là object khác tham chiếu với phần tử trong items.
  const isSelected = (item: T) =>
    !!selected && render(item) === render(selected);

  const validate = (isClick = false): string | false => {
    if (!validates) return false;
    if (validates.require && !selected) {
      setError(validates.require);
      if (isClick) showToast(validates.require);
      return validates.require;
    }
    setError("");
    return false;
  };

  useImperativeHandle(ref, () => ({
    getValue() {
      return selected;
    },
    validate,
  }));

  useEffect(() => {
    if (onSelect) onSelect(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setQuery("");
      const index = options.findIndex(isSelected);
      setHighlight(index >= 0 ? index : 0);
    } else if (validates) {
      // Đóng dropdown mà chưa chọn → báo lỗi như blur của bản cũ.
      validate();
    }
  };

  const choose = (item: T) => {
    setSelected(item);
    setError("");
    setOpen(false);
  };

  const scrollToIndex = (index: number) => {
    const el = listRef.current?.children[index] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (options.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = (highlight + step + options.length) % options.length;
      setHighlight(next);
      scrollToIndex(next);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = options[highlight];
      if (item) choose(item);
    }
  };

  return (
    <div className={cn("flex min-w-44 flex-col", className)} style={style}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <div className="relative w-full">
          {title && (
            <span className="pointer-events-none absolute -top-2 left-3 z-1 bg-surface px-1 text-xs leading-4 font-medium text-text/70">
              {title}
            </span>
          )}
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-invalid={!!error}
              onKeyDown={(e) => {
                // Mở bằng phím mũi tên như <select> thường.
                if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                  e.preventDefault();
                  handleOpenChange(true);
                }
              }}
              className={cn(
                "flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-solid border-disable bg-surface pr-2.5 pl-3 text-left text-text outline-none transition-[border-color,box-shadow] duration-200 hover:border-text/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15",
                open && "border-primary ring-3 ring-primary/15",
                error &&
                  "border-[#e5484d] hover:border-[#e5484d] focus-visible:border-[#e5484d] focus-visible:ring-[#e5484d]/15",
                triggerClassName,
              )}
            >
              {icon && (
                <span aria-hidden className="flex shrink-0 text-text/50">
                  {icon}
                </span>
              )}
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  !selected && "text-text/40",
                )}
              >
                {selected ? render(selected) : placeholder}
              </span>
              {canClose && selected ? (
                <span
                  role="button"
                  tabIndex={-1}
                  aria-label="Bỏ chọn"
                  // Chặn để không mở dropdown khi bấm ×.
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(null);
                  }}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-text/50 hover:bg-theme hover:text-text xsm:h-8 xsm:w-8"
                >
                  <X className="size-3.5" />
                </span>
              ) : (
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-text/50 transition-transform duration-200",
                    open && "rotate-180",
                  )}
                />
              )}
            </button>
          </PopoverTrigger>
        </div>

        <PopoverContent
          portal={!inline}
          // vaul: kéo trong danh sách là cuộn, không kéo đóng drawer.
          data-vaul-no-drag={inline ? "" : undefined}
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onKeyDown={handleKeyDown}
          // Có ô tìm kiếm thì để Radix focus vào nó; không có thì giữ focus ở danh sách.
          onOpenAutoFocus={(e) => {
            if (!showSearch) {
              e.preventDefault();
              listRef.current?.focus();
            }
          }}
          className="w-(--radix-popover-trigger-width) min-w-44 overflow-hidden rounded-lg border border-solid border-disable bg-surface p-0 text-text shadow-[0_8px_24px_-6px_rgba(0,0,0,0.18)]"
        >
          {showSearch && (
            <div className="flex items-center gap-2 border-b border-solid border-disable px-3">
              <Search className="size-4 shrink-0 text-text/40" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                placeholder="Tìm kiếm..."
                className="h-10 w-full border-none bg-transparent text-sm text-text outline-none placeholder:text-sm placeholder:text-text/40 xsm:h-11 xsm:text-base xsm:placeholder:text-base"
              />
            </div>
          )}

          <div
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            className="max-h-64 overflow-y-auto overscroll-contain p-1 outline-none"
          >
            {options.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-text/50">
                Không tìm thấy kết quả
              </p>
            ) : (
              options.map((item, index) => {
                const active = isSelected(item);
                return (
                  <div
                    key={render(item) + index}
                    role="option"
                    aria-selected={active}
                    onClick={() => choose(item)}
                    onMouseMove={() => setHighlight(index)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 transition-colors xsm:py-2.5",
                      index === highlight && "bg-theme",
                    )}
                  >
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-sm",
                        active && "font-medium text-primary",
                      )}
                    >
                      {render(item)}
                    </span>
                    {active && (
                      <Check className="size-4 shrink-0 text-primary" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {error && <p className="mt-1 text-xs text-[#e5484d]">{error}</p>}
    </div>
  );
}
