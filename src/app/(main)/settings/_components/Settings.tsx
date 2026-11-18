"use client";

import {
  Check,
  ChevronRight,
  KeyRound,
  Monitor,
  Moon,
  Palette,
  Snowflake,
  Sun,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import ROUTES from "@/configs/routes";
import { DEFAULT_PRIMARY } from "@/configs/siteImages";
import { useAccentColor } from "@/hooks/useAccentColor";
import { useAuth } from "@/hooks/useAuth";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import {
  type ThemePreference,
  useThemePreference,
} from "@/hooks/useThemePreference";
import { cn } from "@/lib/utils";

type ThemeOption = {
  value: ThemePreference;
  label: string;
  /** Nhãn ngắn cho mobile (3 ô nằm chung 1 hàng hẹp). */
  shortLabel?: string;
  icon: LucideIcon;
};

const THEME_OPTIONS: ThemeOption[] = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  {
    value: "system",
    label: "Theo hệ thống",
    shortLabel: "Hệ thống",
    icon: Monitor,
  },
];

const noopSubscribe = () => () => {};

/** Ảnh thu nhỏ của giao diện: thanh đầu trang + 2 dòng chữ + 1 nút. */
function ThemePreview({ dark }: { dark: boolean }) {
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col gap-1.5 p-2.5",
        dark ? "bg-[#111827]" : "bg-white",
      )}
    >
      <div
        className={cn(
          "h-2 w-full rounded-full",
          dark ? "bg-white/15" : "bg-black/10",
        )}
      />
      <div
        className={cn(
          "h-1.5 w-3/4 rounded-full",
          dark ? "bg-white/10" : "bg-black/6",
        )}
      />
      <div
        className={cn(
          "h-1.5 w-1/2 rounded-full",
          dark ? "bg-white/10" : "bg-black/6",
        )}
      />
      <div className="mt-auto h-2.5 w-8 rounded-full bg-primary" />
    </div>
  );
}

/** Công tắc bật / tắt (role="switch"). */
function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-primary/25 focus-visible:outline-none",
        checked ? "bg-primary" : "bg-black/15 dark:bg-white/20",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-solid border-disable bg-surface p-6 xsm:p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-text/60">{description}</p>
      <div className="mt-5 xsm:mt-4">{children}</div>
    </section>
  );
}

/** Màu gợi ý (đủ đậm để chữ trắng trên nền màu vẫn đọc được). */
const ACCENT_PRESETS = [
  { name: "Cam", color: "#ff7f48" },
  { name: "Đỏ", color: "#ef4444" },
  { name: "Hồng", color: "#ec4899" },
  { name: "Tím", color: "#8b5cf6" },
  { name: "Xanh dương", color: "#3b82f6" },
  { name: "Xanh ngọc", color: "#14b8a6" },
  { name: "Xanh lá", color: "#22c55e" },
  { name: "Vàng", color: "#f59e0b" },
];

const sameColor = (a?: string | null, b?: string | null) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

/** Ô tròn màu; đang chọn → vòng viền cùng màu + dấu ✓. */
function Swatch({
  color,
  selected,
  label,
  onClick,
}: {
  color: string;
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{ backgroundColor: color, ["--tw-ring-color" as string]: color }}
      className={cn(
        "flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white transition-transform duration-150 hover:scale-110 focus-visible:outline-none",
        selected && "ring-2 ring-offset-2 ring-offset-surface",
      )}
    >
      {selected && <Check className="size-4" strokeWidth={3} />}
    </button>
  );
}

/**
 * Màu chủ đạo riêng — chỉ trên trình duyệt này. "Mặc định" = màu administrator đặt cho web.
 */
function AccentPicker({ mounted }: { mounted: boolean }) {
  const [accent, setAccent] = useAccentColor();
  const { settings } = useSiteSettings();
  const siteColor = settings?.primary_color || DEFAULT_PRIMARY;
  // Chưa hydrate: chưa biết lựa chọn thật → chưa đánh dấu ô nào.
  const current = mounted ? accent : undefined;
  const isCustom =
    !!current && !ACCENT_PRESETS.some((p) => sameColor(p.color, current));

  return (
    <div className="flex flex-col gap-4">
      <div
        role="radiogroup"
        aria-label="Màu chủ đạo"
        className="flex flex-wrap items-center gap-3"
      >
        {/* Mặc định: theo administrator. */}
        <button
          type="button"
          role="radio"
          aria-checked={current === null}
          onClick={() => setAccent(null)}
          className={cn(
            "flex h-9 cursor-pointer items-center gap-2 rounded-full border border-solid pr-3.5 pl-1.5 text-sm font-medium transition-colors",
            current === null
              ? "border-primary bg-primary/8 text-primary"
              : "border-disable text-text/75 hover:border-text/30",
          )}
        >
          <span
            className="h-6 w-6 rounded-full"
            style={{ backgroundColor: siteColor }}
          />
          Mặc định
        </button>
        <span aria-hidden className="h-6 w-px bg-disable" />
        {ACCENT_PRESETS.map((p) => (
          <Swatch
            key={p.color}
            color={p.color}
            label={p.name}
            selected={sameColor(current, p.color)}
            onClick={() => setAccent(p.color)}
          />
        ))}
        {/* Tự chọn màu bất kỳ. */}
        <label
          title="Màu khác"
          className={cn(
            "relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[conic-gradient(#ef4444,#f59e0b,#22c55e,#14b8a6,#3b82f6,#8b5cf6,#ec4899,#ef4444)] text-white transition-transform duration-150 hover:scale-110",
            isCustom && "ring-2 ring-offset-2 ring-offset-surface",
          )}
          style={
            isCustom
              ? {
                  backgroundImage: "none",
                  backgroundColor: current ?? undefined,
                  ["--tw-ring-color" as string]: current ?? undefined,
                }
              : undefined
          }
        >
          {isCustom ? (
            <Check className="size-4" strokeWidth={3} />
          ) : (
            <Palette className="size-4 drop-shadow" />
          )}
          <input
            type="color"
            aria-label="Chọn màu khác"
            value={isCustom && current ? current : siteColor}
            onChange={(e) => setAccent(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>

      {/* Xem trước với màu đang dùng. */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-theme px-4 py-3">
        <span className="text-xs text-text/55">Xem trước:</span>
        <span className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white">
          Bắt đầu làm bài
        </span>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          Công nghệ thông tin
        </span>
        <span className="text-sm font-medium text-primary">Xem tất cả</span>
      </div>
    </div>
  );
}

/** Trang Cài đặt: giao diện sáng / tối / theo hệ thống, màu chủ đạo, tuyết rơi, tài khoản. */
export default function Settings() {
  const [theme, setTheme] = useThemePreference();
  const [snow, setSnow] = useLocalStorage<boolean>("snow", true);
  const { user } = useAuth();
  // Lựa chọn nằm ở localStorage → server chưa biết; chưa hydrate thì chưa đánh dấu ô nào.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  return (
    <div className="mx-auto flex w-full max-w-[48rem] flex-col gap-5 px-6 py-8 xsm:gap-4 xsm:px-3 xsm:py-5">
      <header>
        <nav aria-label="Đường dẫn">
          <ol className="flex items-center gap-1 text-sm text-text/50">
            <li>
              <Link
                href={ROUTES.home}
                className="transition-colors hover:text-primary"
              >
                Trang chủ
              </Link>
            </li>
            <li className="flex items-center gap-1">
              <ChevronRight className="size-3.5 text-text/30" />
              <span aria-current="page" className="font-medium text-text/80">
                Cài đặt
              </span>
            </li>
          </ol>
        </nav>
        <h1 className="mt-2 text-[1.75rem] leading-tight font-bold tracking-tight xsm:text-xl">
          Cài đặt
        </h1>
        <p className="mt-1 text-sm text-text/60">
          Lựa chọn được lưu trên trình duyệt này, không cần đăng nhập.
        </p>
      </header>

      <Section
        title="Giao diện"
        description="Chọn nền sáng, nền tối hoặc tự đổi theo cài đặt của thiết bị."
      >
        <div
          role="radiogroup"
          aria-label="Giao diện"
          className="grid grid-cols-3 gap-3 xsm:gap-2"
        >
          {THEME_OPTIONS.map(({ value, label, shortLabel, icon: Icon }) => {
            const selected = mounted && theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTheme(value)}
                className={cn(
                  "group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-solid text-left transition-[border-color,box-shadow] duration-200 focus-visible:outline-none",
                  selected
                    ? "border-primary ring-3 ring-primary/15"
                    : "border-disable hover:border-text/30 focus-visible:border-primary",
                )}
              >
                <span className="relative block aspect-[16/10] w-full border-b border-solid border-disable">
                  {value === "system" ? (
                    // Nửa sáng / nửa tối.
                    <span className="absolute inset-0 grid grid-cols-2">
                      <ThemePreview dark={false} />
                      <ThemePreview dark />
                    </span>
                  ) : (
                    <span className="absolute inset-0">
                      <ThemePreview dark={value === "dark"} />
                    </span>
                  )}
                  {selected && (
                    <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 text-sm font-medium xsm:px-2 xsm:text-[0.8125rem]",
                    selected ? "text-primary" : "text-text/80",
                  )}
                >
                  <Icon className="size-4 shrink-0 xsm:hidden" />
                  <span className="truncate xsm:hidden">{label}</span>
                  <span className="hidden truncate xsm:inline">
                    {shortLabel ?? label}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="Màu chủ đạo"
        description="Đổi màu nút, đường dẫn, điểm nhấn — chỉ trên trình duyệt này. Chọn Mặc định để dùng màu chung của web."
      >
        <AccentPicker mounted={mounted} />
      </Section>

      <Section
        title="Hiệu ứng"
        description="Tắt bớt hiệu ứng nếu máy chạy chậm hoặc thấy rối mắt."
      >
        <div className="flex items-center gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
            <Snowflake className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Tuyết rơi</p>
            <p className="text-xs text-text/55">
              Hiệu ứng tuyết rơi trên đầu trang.
            </p>
          </div>
          <Switch
            checked={mounted && snow}
            onChange={setSnow}
            label="Tuyết rơi"
          />
        </div>
      </Section>

      {mounted && user && (
        <Section title="Tài khoản" description="Thông tin cá nhân và bảo mật.">
          <div className="-mx-2 flex flex-col">
            {[
              {
                title: "Thông tin tài khoản",
                to: ROUTES.profile("this"),
                icon: UserRound,
              },
              {
                title: "Đổi mật khẩu",
                to: ROUTES.changePassword,
                icon: KeyRound,
              },
            ].map(({ title, to, icon: Icon }) => (
              <Link
                key={to}
                href={to}
                className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm transition-colors hover:bg-theme"
              >
                <Icon className="size-4 text-text/50" />
                <span className="flex-1">{title}</span>
                <ChevronRight className="size-4 text-text/30" />
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
