"use client";

import {
  faCircleCheck,
  faCircleMinus,
  faCircleXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { PartQuestion, Question } from "@/types/exam";
import {
  correctAnswerText,
  questionPoints,
  questionType,
  typeInfo,
} from "@/utils/questionTypes";

import { responseHtml } from "./answers/utils";
import { sanitizeHtml } from "@/lib/sanitizeHtml";

const STATUS = {
  correct: {
    label: "Đúng",
    icon: faCircleCheck,
    className: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  },
  wrong: {
    label: "Sai",
    icon: faCircleXmark,
    className: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
  },
  skipped: {
    label: "Chưa làm",
    icon: faCircleMinus,
    className: "bg-disable text-text/70",
  },
} as const;

const statusOf = (q: Question) =>
  q.correct === true ? "correct" : q.correct === false ? "wrong" : "skipped";

function ReviewItem({
  question,
  index,
}: {
  question: Question;
  index: number;
}) {
  const status = STATUS[statusOf(question)];
  const answer = responseHtml(question);
  const points = questionPoints(question);

  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-xl border border-solid border-disable p-3.5 xsm:p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-primary">
          Câu {index + 1}
        </span>
        <span className="rounded-full bg-theme px-2 py-0.5 text-xs text-text/70">
          {typeInfo(questionType(question)).label}
        </span>
        {points !== 1 && (
          <span className="rounded-full bg-theme px-2 py-0.5 text-xs text-text/70">
            {points} điểm
          </span>
        )}
        <span
          className={cn(
            "ml-auto flex items-center gap-1 rounded-full px-2 py-0.5",
            status.className,
          )}
        >
          <FontAwesomeIcon icon={status.icon} className="text-xs" />
          <span className="text-xs font-semibold">{status.label}</span>
        </span>
      </div>
      <div
        className="text-sm wrap-break-word [&_*]:text-sm [&_img]:max-h-48 [&_img]:w-auto xsm:[&_img]:max-w-full xsm:[&_table]:block xsm:[&_table]:overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(question.name) }}
      />
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 xsm:grid-cols-1">
        <dt className="text-sm text-text/60">Bạn trả lời:</dt>
        {answer ? (
          <dd
            className={cn(
              "min-w-0 text-sm wrap-break-word [&_*]:text-sm [&_img]:max-h-24 [&_img]:w-auto xsm:[&_img]:max-w-full",
              question.correct
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400",
            )}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(answer) }}
          />
        ) : (
          <dd className="text-sm text-text/50 italic">Chưa trả lời</dd>
        )}
        <dt className="text-sm text-text/60">Đáp án đúng:</dt>
        <dd
          className="min-w-0 text-sm font-medium wrap-break-word text-emerald-600 dark:text-emerald-400 [&_*]:text-sm [&_img]:max-h-24 [&_img]:w-auto xsm:[&_img]:max-w-full"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(correctAnswerText(question)),
          }}
        />
      </dl>
      {question.explanation?.trim() && (
        <p className="rounded-md bg-theme px-3 py-2 text-sm wrap-break-word whitespace-pre-line">
          <b className="text-sm">Giải thích: </b>
          {question.explanation}
        </p>
      )}
    </li>
  );
}

/** Xem lại bài: từng câu với câu trả lời, đáp án đúng, đúng/sai, giải thích. */
export default function ResultReview({
  partQuestions,
  className,
}: {
  partQuestions: PartQuestion[];
  className?: string;
}) {
  const [onlyWrong, setOnlyWrong] = useState(false);
  const wrongCount = partQuestions.reduce(
    (n, p) => n + p.questions.filter((q) => q.correct !== true).length,
    0,
  );

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Dính trên đầu cột khi cuộn (desktop); chừa chỗ nút đóng của dialog bên phải. */}
      <div className="sticky top-0 -mx-5 mb-3 flex items-center justify-between gap-2 border-b border-solid border-disable bg-surface/95 px-5 py-3.5 pr-14 backdrop-blur-sm xsm:static xsm:mx-0 xsm:border-b-0 xsm:bg-transparent xsm:px-0 xsm:pt-3 xsm:pb-0 xsm:backdrop-blur-none">
        <h2 className="text-base font-semibold">
          Xem lại bài làm
          {wrongCount > 0 && (
            <span className="ml-2 text-sm font-normal text-text/60 xsm:hidden">
              {wrongCount} câu sai / chưa làm
            </span>
          )}
        </h2>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 xsm:min-h-11">
          <input
            type="checkbox"
            checked={onlyWrong}
            onChange={(e) => setOnlyWrong(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          <span className="text-sm">Chỉ câu sai</span>
        </label>
      </div>
      <div>
        {partQuestions.map((part, pi) => {
          const items = part.questions
            .map((question, index) => ({ question, index }))
            .filter(({ question }) => !onlyWrong || question.correct !== true);
          if (items.length === 0) return null;
          return (
            <section key={pi} className="mb-4 last:mb-0">
              {partQuestions.length > 1 && (
                <h3 className="mb-2 text-sm font-semibold">
                  {part.name || `Phần ${pi + 1}`}
                </h3>
              )}
              <ol className="flex flex-col gap-2">
                {items.map(({ question, index }) => (
                  <ReviewItem key={index} question={question} index={index} />
                ))}
              </ol>
            </section>
          );
        })}
        {onlyWrong &&
          partQuestions.every((p) => p.questions.every((q) => q.correct)) && (
            <p className="py-6 text-center text-sm text-text/60">
              Bạn không làm sai câu nào.
            </p>
          )}
      </div>
    </div>
  );
}
