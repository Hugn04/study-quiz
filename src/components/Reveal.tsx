"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Trễ (ms) — dùng để các phần tử trong lưới hiện lần lượt. */
  delay?: number;
  /** Hướng trượt vào. */
  from?: "bottom" | "left" | "right" | "scale";
};

const HIDDEN = {
  bottom: "translate-y-8",
  left: "-translate-x-8",
  right: "translate-x-8",
  scale: "scale-95",
};

/**
 * Hiện dần khi cuộn tới (IntersectionObserver, chạy 1 lần).
 * Nội dung vẫn render sẵn ở server (SEO), chỉ ẩn bằng CSS tới khi vào màn hình.
 * Không có JS → `<RevealNoScript />` hiện tất cả.
 * Giảm chuyển động → hiện ngay, không trượt.
 */
export default function Reveal({
  children,
  className,
  delay = 0,
  from = "bottom",
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      // Lề trên rộng: phần tử bị cuộn vượt qua (phím End, link #) vẫn được tính là đã thấy.
      { rootMargin: "300% 0px -8% 0px", threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
      className={cn(
        "js-reveal transition-[opacity,translate,scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:translate-0! motion-reduce:scale-100! motion-reduce:transition-none",
        shown
          ? "translate-0 scale-100 opacity-100"
          : ["opacity-0", HIDDEN[from]],
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Đặt 1 lần trong trang dùng Reveal: trình duyệt tắt JS vẫn thấy nội dung. */
export function RevealNoScript() {
  return (
    <noscript>
      <style>
        {
          ".js-reveal{opacity:1!important;translate:none!important;scale:none!important}"
        }
      </style>
    </noscript>
  );
}
