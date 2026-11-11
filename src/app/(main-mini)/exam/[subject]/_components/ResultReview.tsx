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

const STATUS = {
  correct: {
    label: "Đúng",
    icon: faCircleCheck,
    className: "bg-[green]/10 text-[green]",
  },
  wrong: {
    label: "Sai",
    icon: faCircleXmark,
    className: "bg-[red]/10 text-[red]",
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
    <li className="flex min-w-0 flex-col gap-2 rounded-lg border border-solid border-disable p-3 xsm:p-2.5">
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
        dangerouslySetInnerHTML={{ __html: question.name }}
      />
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 xsm:grid-cols-1">
        <dt className="text-sm text-text/60">Bạn trả lời:</dt>
        {answer ? (
          <dd
            className={cn(
              "min-w-0 text-sm wrap-break-word [&_*]:text-sm [&_img]:max-h-24 [&_img]:w-auto xsm:[&_img]:max-w-full",
              question.correct ? "text-[green]" : "text-[red]",
            )}
            dangerouslySetInnerHTML={{ __html: answer }}
          />
        ) : (
          <dd className="text-sm text-text/50 italic">Chưa trả lời</dd>
        )}
        <dt className="text-sm text-text/60">Đáp án đúng:</dt>
        <dd
          className="min-w-0 text-sm font-medium wrap-break-word text-[green] [&_*]:text-sm [&_img]:max-h-24 [&_img]:w-auto xsm:[&_img]:max-w-full"
          dangerouslySetInnerHTML={{ __html: correctAnswerText(question) }}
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

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border border-solid border-black",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-solid border-disable px-4 py-2 xsm:px-3 xsm:py-1">
        <h2 className="text-base font-semibold">Xem lại bài làm</h2>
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
      <div className="flex-1 overflow-y-auto p-4 xsm:p-3">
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
