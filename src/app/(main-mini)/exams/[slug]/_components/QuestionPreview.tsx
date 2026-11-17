"use client";

import { faEye, faEyeSlash } from "@fortawesome/free-regular-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { Question } from "@/types/exam";
import { questionPoints, questionType, typeInfo } from "@/utils/questionTypes";
import SafeHtml from "@/components/SafeHtml";

/** Ảnh câu hỏi lưu đường dẫn tương đối trên S3 của PESTHUBT (giống convertExampleToText). */
const IMAGE_HOST = "https://pesthubt.s3-ap-southeast-1.amazonaws.com";

const label = (index: number) => String.fromCharCode(65 + index);

/** Định dạng HTML trong câu / đáp án: ảnh co vừa khung, bảng / code cuộn ngang, đoạn sát nhau. */
const RICH =
  "[&_img]:my-1 [&_img]:h-auto [&_img]:max-h-56 [&_img]:max-w-full [&_img]:rounded-lg [&_p]:my-0 [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5";

const GREEN_BOX = "border-[#2cb44c]/60 bg-[#2cb44c]/8";
const NEUTRAL_BOX = "border-disable bg-theme/40";
// wrap-anywhere: từ dài không đẩy giãn cột grid (matching) trên mobile.
const box = "min-w-0 rounded-lg border border-solid px-3 py-2 wrap-anywhere";

/** Thứ tự xáo CỐ ĐỊNH (theo chữ cái) để SSR/hydrate khớp và không lộ đáp án. */
const sortedIndices = (values: string[]) =>
  values
    .map((value, i) => ({ value, i }))
    .sort((a, b) => a.value.localeCompare(b.value, "vi"))
    .map(({ i }) => i);

type PreviewProps = { question: Question; showAnswer: boolean };

function ChoicePreview({ question, showAnswer }: PreviewProps) {
  const multiple = questionType(question) === "multiple_choice";
  return (
    <ul className="grid grid-cols-2 gap-2 xsm:grid-cols-1">
      {question.answers.map((answer, ai) => {
        const correct = showAnswer && answer.is_correct;
        return (
          <li
            key={ai}
            className={cn(
              "flex items-start gap-2 transition-colors",
              box,
              correct ? GREEN_BOX : NEUTRAL_BOX,
            )}
          >
            <span
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center",
                multiple ? "rounded" : "rounded-full",
                correct ? "bg-[#2cb44c] text-white" : "bg-surface text-text/60",
              )}
            >
              <span className="text-[0.625rem] font-bold">{label(ai)}</span>
            </span>
            <SafeHtml
              as="span"
              html={answer.option}
              className={cn("min-w-0 text-sm leading-snug", RICH)}
            />
          </li>
        );
      })}
    </ul>
  );
}

function FillPreview({ question, showAnswer }: PreviewProps) {
  if (!showAnswer) {
    return (
      <div className={cn(box, NEUTRAL_BOX, "text-sm text-text/50 italic")}>
        Người làm tự nhập câu trả lời...
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-text/60 xsm:text-sm">
        {question.answers.length > 1 ? "Đáp án được chấp nhận:" : "Đáp án:"}
      </span>
      {question.answers.map((answer, ai) => (
        <span
          key={ai}
          className="max-w-full rounded-md border border-solid border-[#2cb44c]/60 bg-[#2cb44c]/8 px-2 py-0.5 text-sm wrap-break-word"
        >
          <SafeHtml as="span" html={answer.option} className={RICH} />
        </span>
      ))}
      {question.settings?.case_sensitive && (
        <span className="text-xs text-text/50 xsm:text-sm">
          (phân biệt hoa thường)
        </span>
      )}
    </div>
  );
}

function OrderingPreview({ question, showAnswer }: PreviewProps) {
  const answers = question.answers;
  const order = showAnswer
    ? answers.map((_, i) => i)
    : sortedIndices(answers.map((a) => a.option));
  return (
    <ol className="flex flex-col gap-2">
      {order.map((ai, position) => (
        <li
          key={ai}
          className={cn(
            "flex items-center gap-2",
            box,
            showAnswer ? GREEN_BOX : NEUTRAL_BOX,
          )}
        >
          <span
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
              showAnswer
                ? "bg-[#2cb44c] text-white"
                : "bg-surface text-text/60",
            )}
          >
            <span className="text-[0.625rem] font-bold">
              {showAnswer ? position + 1 : "?"}
            </span>
          </span>
          <SafeHtml
            as="span"
            html={answers[ai].option}
            className={cn("min-w-0 text-sm leading-snug", RICH)}
          />
        </li>
      ))}
    </ol>
  );
}

function MatchingPreview({ question, showAnswer }: PreviewProps) {
  const answers = question.answers;
  if (showAnswer) {
    return (
      <ul className="flex flex-col gap-2">
        {answers.map((answer, ai) => (
          <li
            key={ai}
            className={cn(
              "grid grid-cols-[1fr_auto_1fr] items-center gap-2",
              box,
              GREEN_BOX,
            )}
          >
            <SafeHtml
              as="span"
              html={answer.option}
              className={cn("text-sm leading-snug", RICH)}
            />
            <span aria-label="ghép với" className="text-sm text-[#2cb44c]">
              ⟷
            </span>
            <SafeHtml
              as="span"
              html={answer.meta?.match}
              className={cn("text-sm leading-snug", RICH)}
            />
          </li>
        ))}
      </ul>
    );
  }
  const rights = sortedIndices(answers.map((a) => a.meta?.match ?? ""));
  return (
    <div className="grid grid-cols-2 gap-2">
      <ul className="flex flex-col gap-2">
        {answers.map((answer, ai) => (
          <li
            key={ai}
            className={cn(box, NEUTRAL_BOX, "flex gap-1 text-sm leading-snug")}
          >
            <span className="shrink-0 text-sm">{ai + 1}.</span>
            <SafeHtml
              as="span"
              html={answer.option}
              className={cn("min-w-0", RICH)}
            />
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-2">
        {rights.map((ai, position) => (
          <li
            key={ai}
            className={cn(box, NEUTRAL_BOX, "flex gap-1 text-sm leading-snug")}
          >
            <span className="shrink-0 text-sm">{label(position)}.</span>
            <SafeHtml
              as="span"
              html={answers[ai].meta?.match}
              className={cn("min-w-0", RICH)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PreviewAnswers({ question, showAnswer }: PreviewProps) {
  switch (questionType(question)) {
    case "fill_blank":
      return <FillPreview question={question} showAnswer={showAnswer} />;
    case "ordering":
      return <OrderingPreview question={question} showAnswer={showAnswer} />;
    case "matching":
      return <MatchingPreview question={question} showAnswer={showAnswer} />;
    default:
      return <ChoicePreview question={question} showAnswer={showAnswer} />;
  }
}

/** Vài câu đầu của đề, đáp án đúng ẩn cho tới khi bấm "Hiện đáp án". */
export default function QuestionPreview({
  questions,
  total,
  limit = 3,
}: {
  /** Câu hỏi mẫu (API xem trước công khai chỉ trả vài câu đầu). */
  questions: Question[];
  /** Tổng số câu của đề (để báo "còn N câu nữa"). */
  total: number;
  limit?: number;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  const sample = questions.slice(0, limit);
  const remaining = Math.max(0, total - sample.length);

  if (sample.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-text/50">
        Đề thi chưa có câu hỏi.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-text/50 xsm:text-sm">
          {sample.length} / {questions.length} câu đầu tiên
        </span>
        <button
          type="button"
          onClick={() => setShowAnswer((s) => !s)}
          className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-disable bg-surface px-2.5 text-text/70 transition-colors hover:bg-theme hover:text-text xsm:h-10 xsm:px-3"
        >
          <FontAwesomeIcon
            className="text-xs"
            icon={showAnswer ? faEyeSlash : faEye}
          />
          <span className="text-xs font-medium xsm:text-sm">
            {showAnswer ? "Ẩn đáp án" : "Hiện đáp án"}
          </span>
        </button>
      </div>

      <ol className="flex flex-col gap-3">
        {sample.map((question, qi) => (
          <li
            key={qi}
            className="flex flex-col gap-3 rounded-xl border border-solid border-disable p-4 xsm:p-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {typeInfo(questionType(question)).label}
              </span>
              {questionPoints(question) !== 1 && (
                <span className="rounded-full bg-theme px-2.5 py-0.5 text-xs font-medium text-text/70">
                  {questionPoints(question)} điểm
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <span className="shrink-0 text-sm font-semibold text-primary">
                Câu {qi + 1}.
              </span>
              <SafeHtml
                html={question.name}
                className={cn(
                  "min-w-0 text-sm leading-relaxed font-medium wrap-break-word",
                  RICH,
                )}
              />
            </div>
            {question.img?.[0]?.url && (
              // Ảnh ngoài, kích thước không biết trước → dùng <img> thường.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${IMAGE_HOST}/${question.img[0].url.replace(/^\/+/, "")}`}
                alt=""
                className="max-h-56 w-fit max-w-full rounded-lg object-contain"
              />
            )}
            <PreviewAnswers question={question} showAnswer={showAnswer} />
            {showAnswer && question.explanation?.trim() && (
              <div className="rounded-lg bg-theme px-3 py-2 text-sm text-text/80 wrap-break-word">
                <b className="text-sm">Giải thích: </b>
                <SafeHtml
                  html={question.explanation}
                  className={cn(
                    "inline text-sm [&>p:first-child]:inline",
                    RICH,
                  )}
                />
              </div>
            )}
          </li>
        ))}
      </ol>

      {remaining > 0 && (
        <p className="rounded-lg bg-theme px-4 py-3 text-center text-sm text-text/70 xsm:px-3">
          Còn <b className="text-sm">{remaining} câu</b> nữa — bấm{" "}
          <b className="text-sm">Bắt đầu thi</b> để làm toàn bộ đề.
        </p>
      )}
    </div>
  );
}
