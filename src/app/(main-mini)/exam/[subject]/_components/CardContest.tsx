"use client";

import {
  faCircleArrowLeft,
  faCircleArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect } from "react";

import Button from "@/components/Button";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { changeQuestion, chooseAnswer } from "@/redux/slices/contestSlice";

import AnswerList from "./AnswerList";

type CardContestProps = {
  className?: string;
};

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

  const isFirst = curentPart === 0 && currentQuestion === 0;
  const isLast =
    curentPart === partQuestions.length - 1 &&
    currentQuestion === partQuestions[curentPart].questions.length - 1;

  const handleChangeQuestion = (type: "prev" | "next" | number) => {
    dispatch(changeQuestion(type));
  };

  const handleChooseAnswer = (choose: number) => {
    dispatch(chooseAnswer(choose));
    if (timeSkipQuestion) {
      setTimeout(() => {
        handleChangeQuestion("next");
      }, timeSkipQuestion * 1000);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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

  const question = partQuestions[curentPart]?.questions[currentQuestion];

  return (
    <div className={cn("h-auto w-[43.75rem] xsm:w-full", className)}>
      <div className="px-4 xsm:p-0">
        <div className="text-sm">Câu {currentQuestion + 1}</div>
      </div>
      <div className="p-4 xsm:px-0 xsm:py-2.5 [&_img]:w-full">
        <div dangerouslySetInnerHTML={{ __html: question?.name }}></div>
        <hr className="my-4" />
        {/* key đổi theo câu → remount danh sách đáp án mỗi khi chuyển câu */}
        <AnswerList
          key={`${curentPart}-${currentQuestion}`}
          question={question}
          handleChooseAnswer={handleChooseAnswer}
        />
      </div>
      <div className="flex justify-between px-4 py-2">
        <Button
          onClick={() => handleChangeQuestion("prev")}
          disable={isFirst}
          variant="primary"
          leftIcon={faCircleArrowLeft}
        >
          Trước
        </Button>
        <Button
          onClick={() => handleChangeQuestion("next")}
          disable={isLast}
          variant="primary"
          rightIcon={faCircleArrowRight}
        >
          Sau
        </Button>
      </div>
    </div>
  );
}
