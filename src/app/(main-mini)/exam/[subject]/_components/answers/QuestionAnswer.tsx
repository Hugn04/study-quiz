"use client";

import {
  faCircleCheck,
  faCircleXmark,
  faLightbulb,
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
  const explanation = question.explanation?.trim();
  return (
    <div
      className={cn(
        "mt-5 rounded-xl border border-solid p-4 animate-in fade-in slide-in-from-bottom-1 duration-200",
        correct
          ? "border-emerald-500/40 bg-emerald-500/8"
          : "border-rose-500/40 bg-rose-500/8",
      )}
    >
      <div className="flex items-center gap-2">
        <FontAwesomeIcon
          icon={correct ? faCircleCheck : faCircleXmark}
          className={cn(
            "text-lg",
            correct ? "text-emerald-500" : "text-rose-500",
          )}
        />
        <span className="font-semibold">
          {correct ? "Chính xác!" : "Chưa đúng"}
        </span>
      </div>
      {explanation && (
        <div className="mt-2.5 border-t border-solid border-disable pt-2.5">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-text/80">
            <FontAwesomeIcon icon={faLightbulb} className="text-amber-500" />
            Giải thích
          </p>
          <p className="mt-1 text-sm leading-relaxed wrap-break-word whitespace-pre-line">
            {explanation}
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
