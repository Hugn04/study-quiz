"use client";

import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";
import { isResponseComplete } from "@/utils/questionTypes";

import SubmitButton from "./SubmitButton";
import {
  CORRECT_CLASS,
  identity,
  isAnswered,
  stripHtml,
  WRONG_CLASS,
  type AnswerProps,
} from "./utils";
import { sanitizeHtml } from "@/lib/sanitizeHtml";

/**
 * Ghép cặp: vế trái theo thứ tự lưu, mỗi vế chọn 1 vế phải (danh sách hiển thị
 * theo `question.order`). Một vế phải chỉ ghép được 1 lần — chọn lại ở dòng khác
 * thì dòng cũ bị bỏ chọn.
 */
export default function MatchingAnswer({ question, onSubmit }: AnswerProps) {
  const id = useId();
  const answered = isAnswered(question);
  const answers = question.answers;
  const rightOrder = question.order ?? identity(answers.length);
  const [pairs, setPairs] = useState<number[]>(() =>
    Array<number>(answers.length).fill(-1),
  );
  const current =
    answered && Array.isArray(question.response) ? question.response : pairs;

  const choose = (left: number, right: number) => {
    setPairs((list) =>
      list.map((value, i) => {
        if (i === left) return right;
        return right >= 0 && value === right ? -1 : value;
      }),
    );
  };

  return (
    <div className="w-full">
      <ul className="flex flex-col gap-2">
        {answers.map((answer, left) => {
          const chosen = current[left] ?? -1;
          const selectId = `${id}-${left}`;
          return (
            <li
              key={left}
              className="grid grid-cols-[1fr_1fr] items-center gap-3 rounded-lg border border-solid border-disable px-3 py-2 xsm:grid-cols-1 xsm:gap-1.5"
            >
              <label
                htmlFor={selectId}
                className="min-w-0 text-base wrap-break-word [&_*]:text-base xsm:[&_img]:h-auto xsm:[&_img]:max-w-full"
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(answer.option),
                }}
              />
              {answered ? (
                <div className="flex flex-col gap-1">
                  <span
                    id={selectId}
                    className={cn(
                      "rounded-lg border border-solid px-3 py-2 text-sm wrap-break-word",
                      chosen === left ? CORRECT_CLASS : WRONG_CLASS,
                    )}
                  >
                    {chosen >= 0
                      ? stripHtml(answers[chosen]?.meta?.match)
                      : "(chưa ghép)"}
                  </span>
                  {chosen !== left && (
                    <span className="text-xs wrap-break-word text-text/70 xsm:text-sm">
                      Đúng:{" "}
                      <b className="text-xs text-[green] xsm:text-sm">
                        {stripHtml(answer.meta?.match)}
                      </b>
                    </span>
                  )}
                </div>
              ) : (
                <span className="relative block w-full min-w-0">
                  <select
                    id={selectId}
                    value={chosen}
                    onChange={(e) => choose(left, Number(e.target.value))}
                    className={cn(
                      // Mobile: cao ≥ 44px, chữ ≥ 16px thật (iOS không zoom khi mở select)
                      "h-10 w-full min-w-0 cursor-pointer appearance-none rounded-xl border border-solid border-disable bg-surface pr-8 pl-3 text-sm font-medium text-text transition-colors outline-none hover:border-primary/50 focus:border-primary focus:ring-3 focus:ring-primary/15 xsm:h-11 xsm:text-[length:max(1rem,16px)]",
                      chosen < 0 && "text-text/60",
                    )}
                  >
                    <option value={-1}>— Chọn vế phải —</option>
                    {rightOrder.map((right) => {
                      const usedBy = current.indexOf(right);
                      return (
                        <option key={right} value={right}>
                          {stripHtml(answers[right]?.meta?.match)}
                          {usedBy >= 0 && usedBy !== left ? " (đã ghép)" : ""}
                        </option>
                      );
                    })}
                  </select>
                  <FontAwesomeIcon
                    icon={faChevronDown}
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[0.625rem] text-text/40"
                  />
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {!answered && (
        <SubmitButton
          disabled={!isResponseComplete(question, pairs)}
          onClick={() => onSubmit(pairs)}
        />
      )}
    </div>
  );
}
