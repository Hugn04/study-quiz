"use client";

import { useEffect, useRef, useState } from "react";

const nf = new Intl.NumberFormat("vi-VN");

/**
 * Số đếm tăng dần từ 0 khi vào màn hình (ease-out ~1.2s).
 * HTML server render sẵn số thật (SEO / chưa có JS); giảm chuyển động → giữ nguyên số.
 */
export default function CountUp({
  value,
  duration = 1200,
  className,
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const start = performance.now();
      const tick = (now: number) => {
        // rAF có thể báo thời điểm hơi trước `start` → kẹp về [0, 1] (tránh hiện "-0").
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        setCurrent(Math.round(value * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className} aria-label={nf.format(value)}>
      {nf.format(current)}
    </span>
  );
}
