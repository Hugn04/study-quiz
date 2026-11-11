"use client";

import { faCheck } from "@fortawesome/free-solid-svg-icons";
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
        className="flex flex-col gap-1 xsm:gap-2"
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
                "flex w-full cursor-pointer touch-manipulation items-center gap-3 rounded-lg border border-solid border-transparent px-3 py-2 text-left text-text transition-colors xsm:min-h-11 xsm:py-2.5",
                !answered && "hover:bg-disable",
                // Mobile: viền nhẹ để thấy rõ vùng bấm của từng lựa chọn
                !answered && !isChosen && "xsm:border-disable",
                !answered && isChosen && "border-primary",
                answered && "cursor-default select-text",
                isCorrect && CORRECT_CLASS,
                isWrong && WRONG_CLASS,
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center border-2 border-solid border-current",
                  multiple ? "rounded" : "rounded-full",
                  !answered && isChosen && "border-primary text-primary",
                )}
              >
                {isChosen &&
                  (multiple ? (
                    <FontAwesomeIcon icon={faCheck} className="text-xs" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-current" />
                  ))}
              </span>
              <span
                className="w-full min-w-0 py-1 text-base wrap-break-word [&_*]:text-base xsm:[&_img]:h-auto xsm:[&_img]:max-w-full"
                dangerouslySetInnerHTML={{ __html: answer.option }}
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
