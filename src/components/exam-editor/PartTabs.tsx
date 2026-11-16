"use client";

import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import type { PartQuestion } from "@/types/exam";

import { questionIssue } from "./questionUtils";

const arrowClass =
  "absolute top-1/2 z-1 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-solid border-disable bg-surface text-text/70 shadow-[0_1px_3px_rgba(0,0,0,0.12)] transition-opacity hover:text-text";

/**
 * Thanh chọn phần dạng trượt ngang: ẩn thanh cuộn, có nút ‹ › khi tràn,
 * lăn chuột dọc để trượt ngang, tab đang chọn luôn được kéo vào khung nhìn.
 */
export default function PartTabs({
  parts,
  partIndex,
  onSelectPart,
}: {
  parts: PartQuestion[];
  partIndex: number;
  onSelectPart: (index: number) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > 1,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  };

  // Đo lại khi đổi kích thước khung hoặc số phần / tên phần.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [parts]);

  // Lăn chuột dọc → trượt ngang (React gắn wheel dạng passive nên phải tự addEventListener).
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Tab đang chọn luôn nằm giữa khung (chỉ cuộn ngang thanh này, không kéo cả trang
  // như scrollIntoView).
  useEffect(() => {
    const el = scrollerRef.current;
    const tab = el?.children[partIndex] as HTMLElement | undefined;
    if (!el || !tab) return;
    el.scrollTo({
      left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [partIndex]);

  const scrollBy = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    <div className="relative border-b border-solid border-disable">
      <div
        ref={scrollerRef}
        onScroll={updateEdges}
        className={cn(
          "hidden_scroll relative flex snap-x gap-1 overflow-x-auto scroll-smooth p-2 [scrollbar-width:none]",
          // Mờ dần ở mép đang còn nội dung bị che.
          edges.left &&
            edges.right &&
            "[mask-image:linear-gradient(to_right,transparent,black_2.5rem,black_calc(100%_-_2.5rem),transparent)]",
          edges.left &&
            !edges.right &&
            "[mask-image:linear-gradient(to_right,transparent,black_2.5rem)]",
          !edges.left &&
            edges.right &&
            "[mask-image:linear-gradient(to_left,transparent,black_2.5rem)]",
        )}
      >
        {parts.map((part, index) => {
          const issues = part.questions.filter((q) => questionIssue(q)).length;
          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelectPart(index)}
              title={part.name}
              aria-current={index === partIndex ? "true" : undefined}
              className={cn(
                "flex h-8 max-w-[10rem] shrink-0 snap-start cursor-pointer items-center rounded-lg border-none px-3 transition-colors",
                index === partIndex
                  ? "bg-primary/10 text-primary"
                  : "bg-transparent text-text/70 hover:bg-theme",
              )}
            >
              <span className="truncate text-sm font-medium">{part.name}</span>
              {issues > 0 && (
                <span className="ml-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f5a623]" />
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => scrollBy(-1)}
        aria-label="Phần trước"
        tabIndex={-1}
        className={cn(
          arrowClass,
          "left-1",
          !edges.left && "pointer-events-none opacity-0",
        )}
      >
        <FontAwesomeIcon className="text-[0.625rem]" icon={faChevronLeft} />
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        aria-label="Phần sau"
        tabIndex={-1}
        className={cn(
          arrowClass,
          "right-1",
          !edges.right && "pointer-events-none opacity-0",
        )}
      >
        <FontAwesomeIcon className="text-[0.625rem]" icon={faChevronRight} />
      </button>
    </div>
  );
}
