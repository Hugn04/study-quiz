"use client";

import { faPen, faPlus, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef } from "react";

import { Tooltip } from "@/components/ui/tooltip";

import { cn } from "@/lib/utils";
import type { PartQuestion } from "@/types/exam";

import PartTabs from "./PartTabs";
import { questionIssue, questionType, typeInfo } from "./questionUtils";

/** Bảng chọn phần + lưới số câu; câu chưa hợp lệ được tô cam. */
export default function QuestionNavigator({
  parts,
  partIndex,
  questionIndex,
  onSelectPart,
  onSelectQuestion,
  onAddQuestion,
  onAddPart,
  onRenamePart,
  onDeletePart,
  fill = false,
}: {
  parts: PartQuestion[];
  partIndex: number;
  questionIndex: number;
  onSelectPart: (index: number) => void;
  onSelectQuestion: (index: number) => void;
  /** Không truyền → ẩn nút (chế độ văn bản tự thêm câu bằng cách gõ). */
  onAddQuestion?: () => void;
  onAddPart?: () => void;
  /** Có → tên phần sửa được ngay trên bảng. */
  onRenamePart?: (name: string) => void;
  onDeletePart?: () => void;
  /** Toàn màn hình: cao hết cột, lưới câu tự cuộn. */
  fill?: boolean;
}) {
  const questions = parts[partIndex]?.questions ?? [];
  const gridRef = useRef<HTMLDivElement>(null);

  // Câu đang chọn luôn nằm trong khung lưới (chỉ cuộn lưới, không kéo cả trang).
  useEffect(() => {
    const grid = gridRef.current;
    const cell = grid?.children[questionIndex] as HTMLElement | undefined;
    if (!grid || !cell) return;
    const top = cell.offsetTop;
    const bottom = top + cell.offsetHeight;
    if (top < grid.scrollTop + 8) {
      grid.scrollTo({ top: top - 16, behavior: "smooth" });
    } else if (bottom > grid.scrollTop + grid.clientHeight - 8) {
      grid.scrollTo({
        top: bottom - grid.clientHeight + 16,
        behavior: "smooth",
      });
    }
  }, [partIndex, questionIndex]);

  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-solid border-disable bg-surface",
        fill && "min-h-0 flex-1",
      )}
    >
      {parts.length > 1 && (
        <PartTabs
          parts={parts}
          partIndex={partIndex}
          onSelectPart={onSelectPart}
        />
      )}

      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        {onRenamePart ? (
          <label className="group/name flex min-w-0 flex-1 items-center gap-1.5 rounded-md">
            <input
              value={parts[partIndex]?.name ?? ""}
              onChange={(e) => onRenamePart(e.target.value)}
              aria-label="Tên phần"
              placeholder="Tên phần"
              className="h-7 min-w-0 flex-1 rounded-md border border-solid border-transparent bg-transparent px-1.5 text-sm font-semibold text-text outline-none transition-colors placeholder:text-sm placeholder:text-text/40 hover:border-disable focus:border-primary focus:bg-surface"
            />
            <FontAwesomeIcon
              className="text-[0.625rem] text-text/30 group-focus-within/name:hidden"
              icon={faPen}
            />
          </label>
        ) : (
          <span className="truncate text-sm font-semibold">
            {parts.length > 1 ? parts[partIndex]?.name : "Danh sách câu hỏi"}
          </span>
        )}
        <span className="shrink-0 text-xs text-text/50">
          {questions.length} câu
        </span>
        {onDeletePart && (
          <Tooltip
            content={
              parts.length > 1 ? "Xoá phần này" : "Đề cần ít nhất 1 phần"
            }
            side="bottom"
          >
            <span className="inline-flex">
              <button
                type="button"
                onClick={onDeletePart}
                disabled={parts.length <= 1}
                aria-label="Xoá phần này"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-text/40 transition-colors hover:bg-[#e5484d]/10 hover:text-[#e5484d] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-text/40"
              >
                <FontAwesomeIcon className="text-xs" icon={faTrashCan} />
              </button>
            </span>
          </Tooltip>
        )}
      </div>

      <div
        ref={gridRef}
        className={cn(
          "relative grid grid-cols-6 content-start gap-1.5 overflow-y-auto overscroll-contain p-4 xsm:grid-cols-8",
          fill ? "min-h-0 flex-1" : "max-h-[22rem]",
        )}
      >
        {questions.map((question, index) => {
          const active = index === questionIndex;
          const issue = questionIssue(question);
          const type = questionType(question);
          const label = typeInfo(type).label;
          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelectQuestion(index)}
              aria-current={active ? "true" : undefined}
              title={issue ? `${label} · ${issue}` : label}
              className={cn(
                "relative flex aspect-square cursor-pointer items-center justify-center rounded-lg border border-solid transition-colors",
                active
                  ? "border-primary bg-primary text-white"
                  : issue
                    ? "border-[#f5a623]/60 bg-[#f5a623]/10 text-[#b7791f] hover:border-[#f5a623] dark:text-[#f5c26b]"
                    : "border-disable bg-surface text-text/80 hover:border-primary/60 hover:text-primary",
              )}
            >
              <span className="text-xs font-semibold">{index + 1}</span>
              {/* Dạng khác "một đáp án" → chấm nhỏ ở góc. */}
              {type !== "single_choice" && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-1 right-1 h-1.5 w-1.5 rounded-full",
                    active ? "bg-white/80" : "bg-primary/60",
                  )}
                />
              )}
              <span className="sr-only">, {label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pb-3">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
          <span className="text-xs text-text/60">Đang sửa</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-solid border-[#f5a623]/60 bg-[#f5a623]/10" />
          <span className="text-xs text-text/60">Chưa hoàn chỉnh</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-primary/60" />
          <span className="text-xs text-text/60">Dạng khác</span>
        </span>
      </div>

      {onAddQuestion && (
        <div className="flex gap-2 border-t border-solid border-disable p-3">
          <button
            type="button"
            onClick={onAddQuestion}
            className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 text-primary transition-colors hover:bg-primary/10"
          >
            <FontAwesomeIcon className="text-xs" icon={faPlus} />
            <span className="text-sm font-medium">Thêm câu hỏi</span>
          </button>
          {onAddPart && (
            <button
              type="button"
              onClick={onAddPart}
              title="Thêm phần mới"
              className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-disable bg-transparent px-3 text-text/70 transition-colors hover:border-primary/50 hover:text-primary"
            >
              <FontAwesomeIcon className="text-xs" icon={faPlus} />
              <span className="text-sm font-medium">Phần</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
