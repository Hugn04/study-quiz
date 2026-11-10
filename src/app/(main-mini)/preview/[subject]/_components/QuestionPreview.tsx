"use client";

import { faEye, faEyeSlash } from "@fortawesome/free-regular-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { PartQuestion } from "@/types/exam";

/** Ảnh câu hỏi lưu đường dẫn tương đối trên S3 của PESTHUBT (giống convertExampleToText). */
const IMAGE_HOST = "https://pesthubt.s3-ap-southeast-1.amazonaws.com";

const label = (index: number) => String.fromCharCode(65 + index);

/** Vài câu đầu của đề, đáp án đúng ẩn cho tới khi bấm "Hiện đáp án". */
export default function QuestionPreview({
  parts,
  limit = 3,
}: {
  parts: PartQuestion[];
  limit?: number;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  const questions = parts.flatMap((p) => p.questions);
  const sample = questions.slice(0, limit);
  const remaining = questions.length - sample.length;

  if (sample.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-text/50">
        Đề thi chưa có câu hỏi.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-text/50">
          {sample.length} / {questions.length} câu đầu tiên
        </span>
        <button
          type="button"
          onClick={() => setShowAnswer((s) => !s)}
          className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-disable bg-surface px-2.5 text-text/70 transition-colors hover:bg-theme hover:text-text"
        >
          <FontAwesomeIcon
            className="text-xs"
            icon={showAnswer ? faEyeSlash : faEye}
          />
          <span className="text-xs font-medium">
            {showAnswer ? "Ẩn đáp án" : "Hiện đáp án"}
          </span>
        </button>
      </div>

      <ol className="flex flex-col gap-3">
        {sample.map((question, qi) => (
          <li
            key={qi}
            className="flex flex-col gap-3 rounded-xl border border-solid border-disable p-4"
          >
            <div className="flex gap-2">
              <span className="shrink-0 text-sm font-semibold text-primary">
                Câu {qi + 1}.
              </span>
              <p className="text-sm leading-relaxed font-medium whitespace-pre-line">
                {question.name}
              </p>
            </div>
            {question.img?.[0]?.url && (
              // Ảnh ngoài, kích thước không biết trước → dùng <img> thường.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${IMAGE_HOST}/${question.img[0].url.replace(/^\/+/, "")}`}
                alt=""
                className="max-h-56 w-fit rounded-lg object-contain"
              />
            )}
            <ul className="grid grid-cols-2 gap-2 xsm:grid-cols-1">
              {question.answers.map((answer, ai) => {
                const correct = showAnswer && answer.is_correct;
                return (
                  <li
                    key={ai}
                    className={cn(
                      "flex items-start gap-2 rounded-lg border border-solid px-3 py-2 transition-colors",
                      correct
                        ? "border-[#2cb44c]/60 bg-[#2cb44c]/8"
                        : "border-disable bg-theme/40",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                        correct
                          ? "bg-[#2cb44c] text-white"
                          : "bg-surface text-text/60",
                      )}
                    >
                      <span className="text-[0.625rem] font-bold">
                        {label(ai)}
                      </span>
                    </span>
                    <span className="text-sm leading-snug">
                      {answer.option}
                    </span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>

      {remaining > 0 && (
        <p className="rounded-lg bg-theme px-4 py-3 text-center text-sm text-text/70">
          Còn <b className="text-sm">{remaining} câu</b> nữa — bấm{" "}
          <b className="text-sm">Bắt đầu thi</b> để làm toàn bộ đề.
        </p>
      )}
    </div>
  );
}
