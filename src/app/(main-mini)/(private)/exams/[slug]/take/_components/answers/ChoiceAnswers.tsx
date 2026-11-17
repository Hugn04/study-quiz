"use client";

import { faCheck, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { QuestionResponse } from "@/types/exam";
import { isResponseComplete } from "@/utils/questionTypes";

import SubmitButton from "./SubmitButton";
import {
  CORRECT_CLASS,
  isAnswered,
  WRONG_CLASS,
  type AnswerProps,
} from "./utils";
import { sanitizeHtml } from "@/lib/sanitizeHtml";

type ChoiceAnswersProps = AnswerProps & {
  /** Nhiều đáp án: tick nhiều lựa chọn rồi bấm "Trả lời". */
  multiple?: boolean;
};

const toSelection = (response: QuestionResponse | undefined): number[] => {
  if (Array.isArray(response)) return response;
  if (typeof response === "number") return [response];
  return [];
};

/**
 * Một đáp án / Đúng-Sai: bấm lựa chọn = nộp luôn.
 * Nhiều đáp án: tick các lựa chọn rồi bấm "Trả lời".
 * Sau khi nộp: đáp án đúng màu xanh, lựa chọn sai màu đỏ.
 */
export default function ChoiceAnswers({
  question,
  onSubmit,
  multiple = false,
}: ChoiceAnswersProps) {
  const answered = isAnswered(question);
  const [selected, setSelected] = useState<number[]>([]);
  const chosen = answered ? toSelection(question.response) : selected;

  const handleClick = (index: number) => {
    if (answered) return;
    if (!multiple) {
      onSubmit(index);
      return;
    }
    setSelected((s) =>
      s.includes(index)
        ? s.filter((i) => i !== index)
        : [...s, index].sort((a, b) => a - b),
    );
  };

  return (
    <div className="w-full">
      <div
        role="group"
        aria-label="Các lựa chọn"
        className="flex flex-col gap-2.5"
      >
        {question.answers.map((answer, index) => {
          const isChosen = chosen.includes(index);
          const isCorrect = answered && answer.is_correct;
          const isWrong = answered && isChosen && !answer.is_correct;

          return (
            <button
              key={index}
              type="button"
              {...(multiple
                ? { role: "checkbox", "aria-checked": isChosen }
                : { "aria-pressed": isChosen })}
              aria-disabled={answered || undefined}
              onClick={() => handleClick(index)}
              className={cn(
                "group/opt flex w-full cursor-pointer touch-manipulation items-center gap-3 rounded-xl border-2 border-solid border-disable bg-surface px-3.5 py-2.5 text-left text-text transition-[border-color,background-color,transform] duration-150 xsm:min-h-12",
                !answered &&
                  "hover:border-primary/60 hover:bg-primary/5 active:scale-[0.995]",
                !answered && isChosen && "border-primary bg-primary/8",
                answered && "cursor-default select-text",
                answered && !isCorrect && !isWrong && "opacity-60",
                isCorrect && CORRECT_CLASS,
                isWrong && WRONG_CLASS,
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center bg-theme text-sm font-semibold text-text/70 transition-colors",
                  multiple ? "rounded-lg" : "rounded-full",
                  !answered &&
                    "group-hover/opt:bg-primary/15 group-hover/opt:text-primary",
                  !answered && isChosen && "bg-primary! text-white!",
                  isCorrect && "bg-emerald-500 text-white",
                  isWrong && "bg-rose-500 text-white",
                )}
              >
                {isCorrect ? (
                  <FontAwesomeIcon icon={faCheck} className="text-xs" />
                ) : isWrong ? (
                  <FontAwesomeIcon icon={faXmark} className="text-xs" />
                ) : multiple && isChosen ? (
                  <FontAwesomeIcon icon={faCheck} className="text-xs" />
                ) : (
                  String.fromCharCode(65 + index)
                )}
              </span>
              <span
                className="w-full min-w-0 py-0.5 text-base wrap-break-word [&_*]:text-base xsm:[&_img]:h-auto xsm:[&_img]:max-w-full"
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(answer.option),
                }}
              />
            </button>
          );
        })}
      </div>
      {multiple && !answered && (
        <SubmitButton
          disabled={!isResponseComplete(question, selected)}
          onClick={() => onSubmit(selected)}
        />
      )}
    </div>
  );
}
