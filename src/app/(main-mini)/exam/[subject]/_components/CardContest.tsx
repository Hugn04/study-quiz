"use client";

import {
  faCircleArrowLeft,
  faCircleArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useRef } from "react";

import Button from "@/components/Button";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { answerQuestion, changeQuestion } from "@/redux/slices/contestSlice";
import type { QuestionResponse } from "@/types/exam";
import { questionPoints, questionType, typeInfo } from "@/utils/questionTypes";

import QuestionAnswer from "./answers/QuestionAnswer";
import { ANSWER_HINT, isAnswered } from "./answers/utils";

type CardContestProps = {
  className?: string;
};

/** Phím mũi tên không chuyển câu khi đang gõ / chọn trong ô nhập. */
const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest("input, textarea, select, [contenteditable='true']");

export default function CardContest({ className }: CardContestProps) {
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
    if (!question || isAnswered(question)) return;
    dispatch(answerQuestion(response));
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

  if (!question) {
    return (
      <div className={cn("h-auto w-[43.75rem] xsm:w-full", className)}>
        <p className="py-6 text-center text-sm text-text/60">
          Đề thi chưa có câu hỏi.
        </p>
      </div>
    );
  }

  const type = questionType(question);
  const points = questionPoints(question);

  return (
    <div className={cn("h-auto w-[43.75rem] xsm:w-full", className)}>
      <div className="flex flex-wrap items-center gap-2 px-4 xsm:p-0">
        <span className="text-sm">Câu {currentQuestion + 1}</span>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          {typeInfo(type).label}
        </span>
        {points !== 1 && (
          <span className="rounded-full bg-theme px-2.5 py-0.5 text-xs font-medium text-text/70">
            {points} điểm
          </span>
        )}
      </div>
      <div className="p-4 xsm:px-0 xsm:py-2.5 [&_img]:w-full">
        {/* Nội dung HTML của đề: mobile ép xuống dòng, bảng / code cuộn ngang riêng */}
        <div
          className="wrap-break-word xsm:[&_img]:h-auto xsm:[&_img]:max-w-full xsm:[&_pre]:overflow-x-auto xsm:[&_table]:block xsm:[&_table]:max-w-full xsm:[&_table]:overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: question.name }}
        ></div>
        {!isAnswered(question) && (
          <p className="mt-2 text-xs text-text/60 xsm:text-sm">
            {ANSWER_HINT[type]}
          </p>
        )}
        <hr className="my-4" />
        {/* key đổi theo câu → remount khối trả lời (reset lựa chọn tạm) mỗi khi chuyển câu */}
        <QuestionAnswer
          key={position}
          question={question}
          onSubmit={handleSubmit}
        />
      </div>
      <div className="flex justify-between px-4 py-2 xsm:px-0">
        <Button
          onClick={() => handleChangeQuestion("prev")}
          disable={isFirst}
          variant="primary"
          leftIcon={faCircleArrowLeft}
          className="touch-manipulation xsm:h-11"
        >
          Trước
        </Button>
        <Button
          onClick={() => handleChangeQuestion("next")}
          disable={isLast}
          variant="primary"
          rightIcon={faCircleArrowRight}
          className="touch-manipulation xsm:h-11"
        >
          Sau
        </Button>
      </div>
    </div>
  );
}
