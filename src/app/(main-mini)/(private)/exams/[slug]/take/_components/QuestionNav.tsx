"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import type { PartQuestion } from "@/types/exam";

type QuestionNavProps = {
  partQuestions: PartQuestion[];
  currentPart: number;
  currentQuestion: number;
  onSelect: (part: number, question: number) => void;
  className?: string;
};

const LEGEND = [
  { label: "Đúng", className: "bg-emerald-500" },
  { label: "Sai", className: "bg-rose-500" },
  {
    label: "Chưa làm",
    className: "border border-solid border-disable bg-surface",
  },
];

/** Mục lục gộp mọi phần: mỗi phần 1 lưới số câu, tô màu theo trạng thái. */
export default function QuestionNav({
  partQuestions,
  currentPart,
  currentQuestion,
  onSelect,
  className,
}: QuestionNavProps) {
  const activeRef = useRef<HTMLButtonElement>(null);

  // Giữ câu hiện tại trong tầm nhìn của khung cuộn (không kéo cả trang).
  useEffect(() => {
    const el = activeRef.current;
    const box = el?.closest<HTMLElement>("[data-nav-scroll]");
    if (!el || !box) return;
    const item = el.getBoundingClientRect();
    const view = box.getBoundingClientRect();
    if (item.top < view.top || item.bottom > view.bottom) {
      box.scrollBy({
        top: item.top - view.top - (view.height - item.height) / 2,
        behavior: "smooth",
      });
    }
  }, [currentPart, currentQuestion]);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div data-nav-scroll className="-m-1 min-h-0 flex-1 overflow-y-auto p-1">
        {partQuestions.map((part, p) => {
          const done = part.questions.filter(
            (q) => q.correct !== undefined,
          ).length;
          return (
            <section key={p} className="mb-4 last:mb-0">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3
                  className={cn(
                    "min-w-0 truncate text-sm font-semibold",
                    p === currentPart ? "text-primary" : "text-text/80",
                  )}
                  title={part.name}
                >
                  {part.name || `Phần ${p + 1}`}
                </h3>
                <span className="shrink-0 text-xs text-text/50 tabular-nums">
                  {done}/{part.questions.length}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5 xsm:grid-cols-7">
                {part.questions.map((q, i) => {
                  const active = p === currentPart && i === currentQuestion;
                  const correct = q.correct === true;
                  const wrong = q.correct === false;
                  return (
                    <button
                      key={i}
                      ref={active ? activeRef : undefined}
                      type="button"
                      onClick={() => onSelect(p, i)}
                      aria-label={`Câu ${i + 1}${correct ? " (đúng)" : wrong ? " (sai)" : ""}`}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "flex aspect-square cursor-pointer touch-manipulation items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-[background-color,box-shadow,transform] duration-150 active:scale-95",
                        !correct &&
                          !wrong &&
                          "border border-solid border-disable bg-surface text-text hover:border-primary/60 hover:text-primary",
                        correct && "bg-emerald-500 text-white",
                        wrong && "bg-rose-500 text-white",
                        active &&
                          "ring-2 ring-primary ring-offset-2 ring-offset-surface",
                      )}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-solid border-disable pt-3">
        {LEGEND.map((item) => (
          <span
            key={item.label}
            className="flex items-center gap-1.5 text-xs text-text/60"
          >
            <span className={cn("h-3 w-3 rounded", item.className)} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
