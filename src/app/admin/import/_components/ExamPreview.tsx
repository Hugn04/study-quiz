"use client";

import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { stripHtml } from "@/configs/seo";
import { cn } from "@/lib/utils";
import type { QuestionType } from "@/types/exam";
import { typeInfo } from "@/utils/questionTypes";

import { formatNumber } from "../../_components/ui";
import type { CsvExam } from "../_lib/parseExamCsv";

const PREVIEW_PER_PART = 5;
const MARKED_TYPES: QuestionType[] = [
  "single_choice",
  "multiple_choice",
  "true_false",
];

/** Thống kê + vài câu đầu mỗi phần của 1 đề đọc từ file. */
export default function ExamPreview({ exam }: { exam: CsvExam }) {
  return (
    <div className="flex flex-col gap-4 p-5 xsm:p-4">
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {formatNumber(exam.parts.length)} phần
        </span>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {formatNumber(exam.total)} câu hợp lệ
        </span>
        {Object.entries(exam.byType).map(([type, count]) => (
          <span
            key={type}
            className="rounded-full bg-theme px-3 py-1 text-xs text-text/70"
          >
            {typeInfo(type as QuestionType).label}: {formatNumber(count)}
          </span>
        ))}
      </div>

      {exam.parts.map((part, pi) => (
        <section key={pi} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">
            {part.name}{" "}
            <span className="text-xs font-normal text-text/50">
              · {formatNumber(part.questions.length)} câu
            </span>
          </h3>
          <ol className="flex flex-col gap-2">
            {part.questions.slice(0, PREVIEW_PER_PART).map((q, qi) => (
              <li
                key={qi}
                className="rounded-xl border border-solid border-disable p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-text/45">
                    Câu {qi + 1} · dòng {q.row}
                  </span>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-medium text-primary">
                    {typeInfo(q.type).label}
                  </span>
                  {q.points !== undefined && (
                    <span className="rounded-full bg-theme px-2 py-0.5 text-[0.6875rem] text-text/70">
                      {q.points} điểm
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-medium whitespace-pre-line">
                  {stripHtml(q.name.replace(/<br>/g, "\n"))}
                </p>
                <ul className="mt-2 grid grid-cols-2 gap-1.5 xsm:grid-cols-1">
                  {q.answers.map((a, ai) => {
                    // Một / Nhiều đáp án, Đúng/Sai: tô đáp án đúng; dạng khác hiện bình thường.
                    const mark = a.is_correct && MARKED_TYPES.includes(q.type);
                    return (
                      <li
                        key={ai}
                        className={cn(
                          "flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-xs",
                          mark
                            ? "bg-emerald-500/12 font-semibold text-emerald-700 dark:text-emerald-400"
                            : "bg-theme text-text/70",
                        )}
                      >
                        {mark && (
                          <FontAwesomeIcon
                            icon={faCheck}
                            className="mt-0.5 text-[0.625rem]"
                          />
                        )}
                        {q.type === "ordering" && (
                          <b className="text-xs">{ai + 1}.</b>
                        )}
                        <span className="text-xs">
                          {stripHtml(a.option)}
                          {a.meta?.match && ` → ${a.meta.match}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && (
                  <p className="mt-2 text-xs whitespace-pre-line text-text/60">
                    <b className="text-xs">Giải thích:</b> {q.explanation}
                  </p>
                )}
              </li>
            ))}
          </ol>
          {part.questions.length > PREVIEW_PER_PART && (
            <p className="text-center text-xs text-text/50">
              … và {formatNumber(part.questions.length - PREVIEW_PER_PART)} câu
              nữa
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
