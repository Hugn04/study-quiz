"use client";

import Button from "@/components/Button";
import { cn } from "@/lib/utils";
import type { Question } from "@/types/exam";

type AnswerListProps = {
  question: Question;
  handleChooseAnswer: (choose: number) => void;
};

export default function AnswerList({
  question,
  handleChooseAnswer,
}: AnswerListProps) {
  return (
    <div className="w-full [&_*]:text-base!">
      {question.answers.map((answer, index) => {
        const isSelected = question.choose === index;
        const showResult = question.choose !== undefined;
        const isCorrect = showResult && answer.is_correct;
        const isWrong = showResult && isSelected && !answer.is_correct;

        return (
          <Button
            key={index}
            onClick={() => handleChooseAnswer(index)}
            className="m-0 block h-auto w-full rounded-none p-0 [.app-btn+&]:ml-0"
            disable={showResult}
            userselect={showResult}
          >
            <div className="flex w-[35.0625rem] items-center justify-start px-4 py-2 text-left xsm:w-full xsm:pl-0 [&_div]:w-full [&_div]:px-[0.1875rem] [&_div]:py-[0.3125rem] [&_div]:text-sm">
              <input
                type="radio"
                readOnly
                checked={isSelected}
                className="m-2.5 h-5 w-5 border-none text-primary"
              />
              <div
                className={cn(
                  "w-full",
                  isCorrect && "bg-[green] text-white",
                  isWrong && "bg-[red] text-white",
                )}
                dangerouslySetInnerHTML={{ __html: answer.option }}
              />
            </div>
          </Button>
        );
      })}
    </div>
  );
}
