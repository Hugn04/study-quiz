"use client";

import {
  faArrowDown,
  faArrowUp,
  faGripVertical,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import { cn } from "@/lib/utils";

import SubmitButton from "./SubmitButton";
import {
  CORRECT_CLASS,
  identity,
  isAnswered,
  WRONG_CLASS,
  type AnswerProps,
} from "./utils";
import { sanitizeHtml } from "@/lib/sanitizeHtml";

const moveItem = (list: number[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

const arrowButton =
  "flex h-8 w-8 cursor-pointer touch-manipulation xsm:h-10 xsm:w-10 items-center justify-center rounded-full text-text/70 hover:bg-disable hover:text-text disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

/**
 * Sắp xếp: hiện các mục theo `question.order` (thứ tự xáo), người làm đổi chỗ
 * bằng nút lên / xuống hoặc kéo thả; nộp mảng chỉ số đáp án theo thứ tự đã sắp.
 */
export default function OrderingAnswer({ question, onSubmit }: AnswerProps) {
  const answered = isAnswered(question);
  const answers = question.answers;
  const [arrangement, setArrangement] = useState<number[]>(
    () => question.order ?? identity(answers.length),
  );
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const items =
    answered && Array.isArray(question.response)
      ? question.response
      : arrangement;

  const move = (from: number, to: number) => {
    if (answered || to < 0 || to >= items.length || from === to) return;
    setArrangement((list) => moveItem(list, from, to));
  };

  /*
   * Kéo bằng tay cầm cho cảm ứng / bút (HTML5 drag & drop không chạy trên cảm ứng).
   * Chuột vẫn dùng kéo thả gốc của <li>. Chỉ đổi chỗ khi ngón tay qua nửa mục
   * kế bên → không bị giật qua lại khi các mục cao khác nhau.
   */
  const handlePointerDown = (e: React.PointerEvent, position: number) => {
    if (answered || e.pointerType === "mouse") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragFrom(position);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragFrom === null || e.pointerType === "mouse") return;
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-position]");
    if (!target) return;
    const to = Number(target.dataset.position);
    if (Number.isNaN(to) || to === dragFrom) return;
    const rect = target.getBoundingClientRect();
    const middle = rect.top + rect.height / 2;
    if (to > dragFrom ? e.clientY < middle : e.clientY > middle) return;
    move(dragFrom, to);
    setDragFrom(to);
  };

  const handlePointerEnd = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") setDragFrom(null);
  };

  return (
    <div className="w-full">
      <ol aria-label="Các mục cần sắp xếp" className="flex flex-col gap-2">
        {items.map((answerIndex, position) => {
          const isRight = answerIndex === position;
          return (
            <li
              key={answerIndex}
              data-position={position}
              draggable={!answered}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                setDragFrom(position);
              }}
              onDragOver={(e) => {
                if (dragFrom !== null) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null) move(dragFrom, position);
                setDragFrom(null);
              }}
              onDragEnd={() => setDragFrom(null)}
              className={cn(
                "flex items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-2 py-1.5 text-text",
                !answered && "cursor-grab active:cursor-grabbing",
                dragFrom === position && "opacity-50",
                answered && (isRight ? CORRECT_CLASS : WRONG_CLASS),
              )}
            >
              {!answered && (
                <span
                  aria-hidden
                  onPointerDown={(e) => handlePointerDown(e, position)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  className="flex shrink-0 touch-none items-center justify-center xsm:-ml-1 xsm:h-10 xsm:w-7"
                >
                  <FontAwesomeIcon
                    icon={faGripVertical}
                    className="text-sm text-text/40"
                  />
                </span>
              )}
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-disable text-xs font-semibold text-black">
                {position + 1}
              </span>
              <span
                className="min-w-0 flex-1 py-1 text-base wrap-break-word [&_*]:text-base xsm:[&_img]:h-auto xsm:[&_img]:max-w-full"
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(answers[answerIndex].option),
                }}
              />
              {!answered && (
                <span className="flex shrink-0">
                  <button
                    type="button"
                    className={arrowButton}
                    aria-label={`Đưa mục ${position + 1} lên`}
                    disabled={position === 0}
                    onClick={() => move(position, position - 1)}
                  >
                    <FontAwesomeIcon icon={faArrowUp} className="text-sm" />
                  </button>
                  <button
                    type="button"
                    className={arrowButton}
                    aria-label={`Đưa mục ${position + 1} xuống`}
                    disabled={position === items.length - 1}
                    onClick={() => move(position, position + 1)}
                  >
                    <FontAwesomeIcon icon={faArrowDown} className="text-sm" />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {!answered && (
        <SubmitButton disabled={false} onClick={() => onSubmit(arrangement)} />
      )}
      {answered && !question.correct && (
        <div className="mt-3">
          <p className="text-sm font-medium text-text/70">Thứ tự đúng:</p>
          <ol className="mt-1 flex flex-col gap-1">
            {answers.map((answer, i) => (
              <li key={i} className="flex gap-2">
                <span className="shrink-0 text-sm font-semibold text-[green]">
                  {i + 1}.
                </span>
                <span
                  className="min-w-0 text-sm wrap-break-word [&_*]:text-sm"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(answer.option),
                  }}
                />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
