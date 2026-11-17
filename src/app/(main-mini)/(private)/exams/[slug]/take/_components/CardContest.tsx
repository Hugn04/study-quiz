"use client";

import { faArrowLeft, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useRef } from "react";

import Button from "@/components/Button";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { answerQuestion, changeQuestion } from "@/redux/slices/contestSlice";
import type { QuestionResponse } from "@/types/exam";
import {
  correctAnswerText,
  questionPoints,
  questionType,
  typeInfo,
} from "@/utils/questionTypes";

import QuestionAnswer from "./answers/QuestionAnswer";
import { ANSWER_HINT, isAnswered } from "./answers/utils";
import ReportQuestionButton from "./ReportQuestionButton";
import { sanitizeHtml } from "@/lib/sanitizeHtml";

type CardContestProps = {
  className?: string;
  /** Đã nộp bài: câu chưa làm không trả lời được nữa, chỉ xem đáp án. */
  locked?: boolean;
  /** Slug đề (cho nút báo lỗi). */
  slug?: string;
};

/** Phím mũi tên không chuyển câu khi đang gõ / chọn trong ô nhập. */
const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest("input, textarea, select, [contenteditable='true']");

export default function CardContest({
  className,
  locked,
  slug,
}: CardContestProps) {
  const dispatch = useAppDispatch();
  const timeSkipQuestion = useAppSelector(
    (state) => state.contest.timeSkipQuestion,
  );
  const curentPart = useAppSelector((state) => state.contest.currentPart);
  const currentQuestion = useAppSelector(
    (state) => state.contest.currentQuestion,
  );
  const partQuestions = useAppSelector((state) => state.contest.partQuestions);
  const question = partQuestions[curentPart]?.questions[currentQuestion];
  const position = `${curentPart}-${currentQuestion}`;

  const isFirst = curentPart === 0 && currentQuestion === 0;
  const isLast =
    curentPart >= partQuestions.length - 1 &&
    currentQuestion >= (partQuestions[curentPart]?.questions.length ?? 0) - 1;

  // Vị trí hiện tại cho hẹn giờ tự chuyển câu (bỏ qua nếu người làm đã tự chuyển).
  const positionRef = useRef(position);
  const skipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    positionRef.current = position;
  }, [position]);
  useEffect(() => () => clearTimeout(skipTimer.current), []);

  const handleChangeQuestion = (type: "prev" | "next" | number) => {
    dispatch(changeQuestion(type));
  };

  const handleSubmit = (response: QuestionResponse) => {
    if (!question || isAnswered(question) || locked) return;
    dispatch(answerQuestion(response));
    // Tự chuyển câu sau khi trả lời (cả đúng lẫn sai), trừ khi người làm đã tự chuyển.
    if (timeSkipQuestion && !isLast) {
      const answeredAt = position;
      clearTimeout(skipTimer.current);
      skipTimer.current = setTimeout(() => {
        if (positionRef.current === answeredAt) {
          dispatch(changeQuestion("next"));
        }
      }, timeSkipQuestion * 1000);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) {
        return;
      }
      if (!isFirst && e.key === "ArrowLeft") {
        dispatch(changeQuestion("prev"));
      }
      if (!isLast && e.key === "ArrowRight") {
        dispatch(changeQuestion("next"));
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFirst, isLast, dispatch]);

  const card = cn(
    "w-full rounded-2xl border border-solid border-disable bg-surface p-6 text-text shadow-app xsm:rounded-xl xsm:p-4",
    className,
  );

  if (!question) {
    return (
      <div className={card}>
        <p className="py-6 text-center text-sm text-text/60">
          Đề thi chưa có câu hỏi.
        </p>
      </div>
    );
  }

  const type = questionType(question);
  const points = questionPoints(question);
  const part = partQuestions[curentPart];
  const answered = isAnswered(question);

  return (
    <div className={card}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-bold xsm:text-base">
          Câu {currentQuestion + 1}
          <span className="text-sm font-normal text-text/50">
            /{part?.questions.length ?? 0}
          </span>
        </span>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          {typeInfo(type).label}
        </span>
        {points !== 1 && (
          <span className="rounded-full bg-theme px-2.5 py-0.5 text-xs font-medium text-text/70">
            {points} điểm
          </span>
        )}
        {partQuestions.length > 1 && part?.name && (
          <span
            className="ml-auto max-w-[40%] truncate text-xs text-text/50 xsm:ml-0 xsm:max-w-full"
            title={part.name}
          >
            {part.name}
          </span>
        )}
        <span
          className={cn(
            !(partQuestions.length > 1 && part?.name) && "ml-auto",
            "xsm:ml-auto",
          )}
        >
          <ReportQuestionButton
            slug={slug}
            questionId={question.id}
            questionNumber={currentQuestion + 1}
          />
        </span>
      </div>

      {/* key đổi theo câu → hiệu ứng vào + remount khối trả lời (reset lựa chọn tạm) */}
      <div
        key={position}
        className="animate-in duration-200 fade-in slide-in-from-right-2"
      >
        {/* Nội dung HTML của đề: mobile ép xuống dòng, bảng / code cuộn ngang riêng */}
        <div
          className="mt-4 text-lg leading-relaxed font-medium wrap-break-word xsm:text-base [&_img]:mx-auto [&_img]:my-2 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg xsm:[&_pre]:overflow-x-auto xsm:[&_table]:block xsm:[&_table]:max-w-full xsm:[&_table]:overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(question.name) }}
        ></div>
        {!answered && !locked && (
          <p className="mt-2 text-xs text-text/50 xsm:text-sm">
            {ANSWER_HINT[type]}
          </p>
        )}
        <div className="mt-5">
          {locked && !answered ? (
            <div className="rounded-xl border border-dashed border-disable bg-theme/50 p-4">
              <p className="text-sm font-semibold text-text/70">
                Bạn chưa làm câu này trước khi nộp bài.
              </p>
              <p className="mt-2 text-sm">
                Đáp án đúng:{" "}
                <span
                  className="font-semibold text-emerald-600 dark:text-emerald-400"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(correctAnswerText(question)),
                  }}
                />
              </p>
              {question.explanation?.trim() && (
                <p className="mt-2 text-sm whitespace-pre-line text-text/80">
                  {question.explanation}
                </p>
              )}
            </div>
          ) : (
            <QuestionAnswer question={question} onSubmit={handleSubmit} />
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-solid border-disable pt-4 xsm:hidden">
        <Button
          onClick={() => handleChangeQuestion("prev")}
          disable={isFirst}
          disabled={isFirst}
          variant="outline"
          leftIcon={faArrowLeft}
          className={cn("h-10", isFirst && "opacity-40")}
        >
          Câu trước
        </Button>
        <span className="text-xs text-text/40">
          Dùng phím ← → để chuyển câu
        </span>
        {/* Chưa trả lời → "Bỏ qua" (nút phụ); đã trả lời → "Câu tiếp" (nút chính). */}
        <Button
          onClick={() => handleChangeQuestion("next")}
          disable={isLast}
          disabled={isLast}
          variant={answered || locked ? "primary" : "outline"}
          rightIcon={faArrowRight}
          className={cn("h-10", isLast && "opacity-40")}
        >
          {answered || locked ? "Câu tiếp" : "Bỏ qua"}
        </Button>
      </div>
    </div>
  );
}
