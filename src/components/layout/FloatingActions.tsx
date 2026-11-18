"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faFacebookF,
  faTiktok,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ArrowUp, MessageCircle, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import { cn } from "@/lib/utils";

/** Cuộn quá đoạn này (px) mới hiện nút lên đầu trang. */
const SHOW_TOP_AFTER = 400;
/** Bán kính vòng tiến trình (theo viewBox 48×48). */
const RING_R = 22;
const RING_C = 2 * Math.PI * RING_R;

type Channel = {
  label: string;
  href: string;
  icon: IconDefinition;
  /** Màu nền ô icon (thương hiệu). */
  color: string;
};

/** Trang làm bài / soạn đề: nút nổi dễ che nội dung → ẩn. */
const isFocusPage = (pathname: string) =>
  /\/take$/.test(pathname) ||
  /\/edit$/.test(pathname) ||
  pathname.endsWith("/my-exams/new");

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Cụm nút nổi góc phải dưới:
 * - Liên hệ: bấm → bung các kênh admin đã điền (Facebook, email, YouTube, TikTok).
 * - Lên đầu trang: hiện khi đã cuộn xuống, vòng quanh nút = tiến độ cuộn trang.
 */
export default function FloatingActions() {
  const pathname = usePathname();
  const { settings } = useSiteSettings();
  // Menu mở gắn với trang đang xem → đổi trang là tự đóng (không cần effect).
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null);
  // Tiến độ cuộn (0–100, làm tròn → chỉ render lại khi đổi 1%).
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const channels: Channel[] = [
    settings?.facebook_url && {
      label: "Facebook",
      href: settings.facebook_url,
      icon: faFacebookF,
      color: "#1877f2",
    },
    settings?.contact_email && {
      label: "Gửi email",
      href: `mailto:${settings.contact_email}`,
      icon: faEnvelope,
      color: "var(--primary)",
    },
    settings?.youtube_url && {
      label: "YouTube",
      href: settings.youtube_url,
      icon: faYoutube,
      color: "#ff0033",
    },
    settings?.tiktok_url && {
      label: "TikTok",
      href: settings.tiktok_url,
      icon: faTiktok,
      color: "#111111",
    },
  ].filter(Boolean) as Channel[];

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      setShowTop(y > SHOW_TOP_AFTER);
      setProgress(max > 0 ? Math.round((y / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Menu liên hệ: bấm ra ngoài / Esc → đóng.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenPath(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenPath(null);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (isFocusPage(pathname)) return null;

  const scrollTop = () =>
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed right-5 bottom-5 z-(--z-float) flex items-end gap-3 xsm:right-3 xsm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] xsm:gap-2"
    >
      {/* ---------- Lên đầu trang (vòng = tiến độ cuộn) ---------- */}
      <button
        type="button"
        onClick={scrollTop}
        aria-label="Lên đầu trang"
        title="Lên đầu trang"
        tabIndex={showTop ? 0 : -1}
        className={cn(
          "group relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-solid border-disable bg-surface text-text/70 shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(15_23_42/0.3)] transition-[opacity,translate,scale,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-primary motion-reduce:transition-none xsm:h-11 xsm:w-11",
          showTop
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "translate-y-4 scale-75 opacity-0",
        )}
      >
        <svg
          aria-hidden
          viewBox="0 0 48 48"
          className="absolute inset-0 h-full w-full -rotate-90"
        >
          <circle
            cx="24"
            cy="24"
            r={RING_R}
            fill="none"
            strokeWidth="2.5"
            className="stroke-primary transition-[stroke-dashoffset] duration-150"
            strokeLinecap="round"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C * (1 - progress / 100)}
          />
        </svg>
        <ArrowUp className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
      </button>

      {/* ---------- Liên hệ ---------- */}
      {channels.length > 0 && (
        <div className="pointer-events-auto relative flex flex-col items-end">
          {/* Các kênh: bung lên lần lượt */}
          <ul
            aria-label="Kênh liên hệ"
            className={cn(
              "absolute right-0 bottom-full mb-3 flex flex-col items-end gap-2.5",
              !open && "pointer-events-none",
            )}
          >
            {channels.map((c, i) => (
              <li
                key={c.label}
                className={cn(
                  "transition-[opacity,translate,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  open
                    ? "translate-y-0 scale-100 opacity-100"
                    : "translate-y-3 scale-90 opacity-0",
                )}
                // Mở: kênh gần nút hiện trước; đóng: thu về cùng lúc.
                style={{
                  transitionDelay: open
                    ? `${(channels.length - 1 - i) * 50}ms`
                    : "0ms",
                }}
              >
                <a
                  href={c.href}
                  target={c.href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  tabIndex={open ? 0 : -1}
                  className="group flex items-center gap-2.5"
                >
                  <span className="rounded-full border border-solid border-disable bg-surface px-3 py-1.5 text-sm font-medium text-text shadow-[0_0.25rem_1rem_-0.5rem_rgb(15_23_42/0.3)] transition-colors group-hover:text-primary">
                    {c.label}
                  </span>
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-[0_0.5rem_1.25rem_-0.5rem_rgb(15_23_42/0.45)] transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: c.color }}
                  >
                    <FontAwesomeIcon icon={c.icon} className="text-base" />
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Đóng liên hệ" : "Liên hệ"}
            className="group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-[0_0.75rem_1.75rem_-0.5rem_var(--primary)] transition-transform duration-200 hover:scale-105 active:scale-95 motion-reduce:transition-none xsm:h-12 xsm:w-12"
          >
            {/* Vòng sáng lan ra (chỉ khi đóng) để gây chú ý nhẹ. */}
            {!open && (
              <span
                aria-hidden
                className="absolute inset-0 animate-ping rounded-full bg-primary opacity-30 [animation-duration:2.4s] motion-reduce:hidden"
              />
            )}
            <MessageCircle
              className={cn(
                "absolute size-6 transition-[opacity,rotate,scale] duration-300 motion-reduce:transition-none",
                open ? "scale-50 rotate-90 opacity-0" : "opacity-100",
              )}
            />
            <X
              className={cn(
                "absolute size-6 transition-[opacity,rotate,scale] duration-300 motion-reduce:transition-none",
                open ? "opacity-100" : "scale-50 -rotate-90 opacity-0",
              )}
            />
          </button>
        </div>
      )}
    </div>
  );
}
