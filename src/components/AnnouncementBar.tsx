"use client";

import {
  faCircleCheck,
  faCircleInfo,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/types/settings";

const STORAGE_KEY = "announcement-dismissed";

const TONES = {
  info: { className: "bg-sky-600 text-white", icon: faCircleInfo },
  success: { className: "bg-emerald-600 text-white", icon: faCircleCheck },
  warning: {
    className: "bg-amber-400 text-black",
    icon: faTriangleExclamation,
  },
  danger: { className: "bg-rose-600 text-white", icon: faTriangleExclamation },
} as const;

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const readDismissed = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/** Thông báo đang trong khung giờ hiển thị không. */
export function isAnnouncementActive(
  a?: Announcement | null,
  now = Date.now(),
) {
  if (!a?.enabled || !a.message) return false;
  if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
  if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
  return true;
}

/**
 * Ghi chiều cao thanh vào biến CSS `--announce-h` (toast, phần tử fixed dựa vào đó để
 * nằm dưới header). Thanh bị tắt / gỡ → xóa biến.
 */
const trackHeight = (el: HTMLDivElement | null) => {
  if (!el) return;
  const root = document.documentElement;
  const set = () =>
    root.style.setProperty("--announce-h", `${el.offsetHeight}px`);
  set();
  const observer = new ResizeObserver(set);
  observer.observe(el);
  return () => {
    observer.disconnect();
    root.style.removeProperty("--announce-h");
  };
};

/** Thanh thông báo trên cùng (administrator đặt trong /admin/site). Tắt được, nhớ theo id. */
export default function AnnouncementBar() {
  const { settings } = useSiteSettings();
  const pathname = usePathname();
  const a = settings?.announcement;
  const key = a?.id ?? a?.message ?? "";
  // Chỉ hiện sau khi mount (localStorage + giờ hiện tại) → không lệch SSR.
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => key);

  if (
    pathname.startsWith("/admin") ||
    // Khi prerender / SSR, dismissed === key → dừng trước Date.now() bên dưới.
    dismissed === key ||
    !isAnnouncementActive(a)
  ) {
    return null;
  }
  const tone = TONES[a!.tone] ?? TONES.info;
  const external = a!.link?.startsWith("http");

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, key);
    } catch {}
    listeners.forEach((cb) => cb());
  };

  return (
    <div
      ref={trackHeight}
      role="status"
      className={cn(
        // Dính đầu trang cùng header (header nằm ngay dưới, top = --announce-h).
        "sticky top-0 z-[calc(var(--z-header)+1)] flex shrink-0 items-center justify-center gap-2 px-10 py-2 text-center text-sm font-medium xsm:px-9 xsm:text-left",
        tone.className,
      )}
    >
      <FontAwesomeIcon icon={tone.icon} className="shrink-0 text-sm" />
      <span className="text-sm">
        {a!.message}
        {a!.link && (
          <Link
            href={a!.link}
            {...(external && { target: "_blank", rel: "noopener noreferrer" })}
            className="ml-2 text-sm font-semibold underline underline-offset-2"
          >
            Xem chi tiết
          </Link>
        )}
      </span>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Tắt thông báo"
        className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full hover:bg-black/10"
      >
        <FontAwesomeIcon icon={faXmark} className="text-sm" />
      </button>
    </div>
  );
}
