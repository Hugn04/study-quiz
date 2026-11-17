"use client";

import { faLightbulb } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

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

/**
 * Sau khi trả lời: chỉ hiện giải thích (nếu đề có). Đúng / sai đã thể hiện bằng màu ngay
 * trên đáp án nên không lặp lại thông báo "Chính xác / Chưa đúng".
 */
function Explanation({ question }: { question: Question }) {
  const explanation = question.explanation?.trim();
  if (!isAnswered(question) || !explanation) return null;
  return (
    <div className="mt-5 rounded-xl border border-solid border-amber-500/30 bg-amber-500/6 p-4 animate-in fade-in slide-in-from-bottom-1 duration-200">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
        <FontAwesomeIcon icon={faLightbulb} />
        Giải thích
      </p>
      <p className="mt-1.5 text-sm leading-relaxed wrap-break-word whitespace-pre-line">
        {explanation}
      </p>
    </div>
  );
}

/** Khối trả lời theo dạng câu + giải thích sau khi nộp. */
export default function QuestionAnswer({ question, onSubmit }: AnswerProps) {
  return (
    <div className="w-full">
      <AnswerByType question={question} onSubmit={onSubmit} />
      <div aria-live="polite">
        <Explanation question={question} />
      </div>
    </div>
  );
}
