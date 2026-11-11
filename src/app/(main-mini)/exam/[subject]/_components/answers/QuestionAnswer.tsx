"use client";

import {
  faCircleCheck,
  faCircleXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { cn } from "@/lib/utils";
import type { Question } from "@/types/exam";
import { questionType } from "@/utils/questionTypes";

import ChoiceAnswers from "./ChoiceAnswers";
import FillAnswer from "./FillAnswer";
import MatchingAnswer from "./MatchingAnswer";
import OrderingAnswer from "./OrderingAnswer";
import { isAnswered, type AnswerProps } from "./utils";

function AnswerByType({ question, onSubmit }: AnswerProps) {
  switch (questionType(question)) {
    case "multiple_choice":
      return <ChoiceAnswers question={question} onSubmit={onSubmit} multiple />;
    case "fill_blank":
      return <FillAnswer question={question} onSubmit={onSubmit} />;
    case "ordering":
      return <OrderingAnswer question={question} onSubmit={onSubmit} />;
    case "matching":
      return <MatchingAnswer question={question} onSubmit={onSubmit} />;
    default:
      return <ChoiceAnswers question={question} onSubmit={onSubmit} />;
  }
}

/** Kết quả câu vừa nộp: đúng / sai + giải thích (nếu có). */
function Feedback({ question }: { question: Question }) {
  if (!isAnswered(question)) return null;
  const correct = !!question.correct;
  return (
    <div className="mt-4 flex flex-col gap-2">
      <span
        className={cn(
          "flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-white",
          correct ? "bg-[green]" : "bg-[red]",
        )}
      >
        <FontAwesomeIcon
          icon={correct ? faCircleCheck : faCircleXmark}
          className="text-sm"
        />
        <span className="text-sm font-medium">
          {correct ? "Chính xác" : "Chưa đúng"}
        </span>
      </span>
      {question.explanation?.trim() && (
        <div className="rounded-lg bg-theme px-3 py-2">
          <p className="text-sm font-semibold">Giải thích</p>
          <p className="mt-1 text-sm wrap-break-word whitespace-pre-line">
            {question.explanation}
          </p>
        </div>
      )}
    </div>
  );
}

/** Khối trả lời theo dạng câu + phản hồi sau khi nộp. */
export default function QuestionAnswer({ question, onSubmit }: AnswerProps) {
  return (
    <div className="w-full">
      <AnswerByType question={question} onSubmit={onSubmit} />
      <div aria-live="polite">
        <Feedback question={question} />
      </div>
    </div>
  );
}
