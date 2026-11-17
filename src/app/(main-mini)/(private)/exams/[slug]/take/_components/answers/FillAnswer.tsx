"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { isResponseComplete } from "@/utils/questionTypes";

import SubmitButton from "./SubmitButton";
import { isAnswered, type AnswerProps } from "./utils";

/** Điền đáp án: ô nhập + "Trả lời" (Enter để nộp). */
export default function FillAnswer({ question, onSubmit }: AnswerProps) {
  const answered = isAnswered(question);
  const [value, setValue] = useState("");
  const shown = answered ? String(question.response ?? "") : value;
  const accepted = question.answers.map((a) => a.option).filter(Boolean);

  return (
    <form
      className="w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (!answered && isResponseComplete(question, value)) onSubmit(value);
      }}
    >
      <input
        type="text"
        value={shown}
        readOnly={answered}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Câu trả lời của bạn"
        aria-invalid={answered ? !question.correct : undefined}
        placeholder="Nhập câu trả lời..."
        autoComplete="off"
        className={cn(
          // Mobile: chữ ≥ 16px thật để iOS không tự zoom khi focus
          "h-11 w-full rounded-lg border border-solid border-disable bg-surface px-3 text-base text-text outline-none focus:border-primary xsm:h-12 xsm:text-[length:max(1rem,16px)]",
          answered && question.correct && "border-2 border-emerald-500",
          answered && !question.correct && "border-2 border-rose-500",
        )}
      />
      {question.settings?.case_sensitive && !answered && (
        <p className="mt-1 text-xs text-text/60 xsm:text-sm">
          Có phân biệt chữ hoa / thường.
        </p>
      )}
      {answered ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-text/70">
            {accepted.length > 1 ? "Các đáp án được chấp nhận:" : "Đáp án:"}
          </span>
          {accepted.map((option, i) => (
            <span
              key={i}
              className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-sm font-medium wrap-anywhere text-emerald-600 dark:text-emerald-400"
            >
              {option}
            </span>
          ))}
        </div>
      ) : (
        <SubmitButton
          type="submit"
          disabled={!isResponseComplete(question, value)}
        />
      )}
    </form>
  );
}
