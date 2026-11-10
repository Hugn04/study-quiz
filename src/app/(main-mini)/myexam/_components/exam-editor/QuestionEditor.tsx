"use client";

import {
  faAlignLeft,
  faChevronLeft,
  faChevronRight,
  faCheck,
  faListCheck,
  faPlus,
  faTrashCan,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Answer, Question } from "@/types/exam";

import {
  answerLabel,
  questionFromText,
  questionIssue,
  questionToText,
} from "./questionUtils";

const MAX_ANSWERS = 8;

const textareaClass =
  "w-full resize-none rounded-lg border border-solid border-disable bg-surface px-3 py-2.5 font-sans text-sm leading-relaxed text-text outline-none transition-[border-color,box-shadow] duration-200 field-sizing-content placeholder:text-sm placeholder:text-text/40 focus:border-primary focus:ring-3 focus:ring-primary/15";

const navButtonClass =
  "flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-3 text-text transition-colors hover:bg-theme disabled:cursor-default disabled:opacity-40 disabled:hover:bg-surface";

export default function QuestionEditor({
  question,
  number,
  total,
  partName,
  onChange,
  onDelete,
  onPrev,
  onNext,
  canDelete,
  fill = false,
}: {
  question: Question;
  /** Số thứ tự câu trong phần (bắt đầu từ 1). */
  number: number;
  total: number;
  partName: string;
  onChange: (question: Question) => void;
  onDelete: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  canDelete: boolean;
  /** Toàn màn hình: cao hết khung, chỉ phần nội dung câu tự cuộn. */
  fill?: boolean;
}) {
  const issue = questionIssue(question);

  // Soạn câu này bằng form hoặc bằng văn bản (giữ lựa chọn khi chuyển câu).
  const [textMode, setTextMode] = useState(false);
  const [draft, setDraft] = useState(() => questionToText(question));
  // Câu do chính ô văn bản vừa gửi lên → không ghi đè draft (giữ dòng trống đang gõ).
  const [emitted, setEmitted] = useState<Question | null>(null);
  const [syncedFrom, setSyncedFrom] = useState(question);
  if (question !== syncedFrom) {
    setSyncedFrom(question);
    if (question !== emitted) setDraft(questionToText(question));
    // `emitted` chỉ dùng cho đúng 1 lần đồng bộ ngay sau khi gõ. Giữ lại thì khi chuyển
    // sang câu khác rồi quay về, câu này vẫn trùng `emitted` → draft không được nạp lại
    // và hiện nhầm nội dung câu trước.
    setEmitted(null);
  }

  const handleDraftChange = (value: string) => {
    setDraft(value);
    const next = questionFromText(value, question);
    setEmitted(next);
    onChange(next);
  };

  const setAnswers = (answers: Answer[]) => onChange({ ...question, answers });

  const updateAnswer = (index: number, option: string) =>
    setAnswers(
      question.answers.map((a, i) => (i === index ? { ...a, option } : a)),
    );

  const markCorrect = (index: number) =>
    setAnswers(
      question.answers.map((a, i) => ({ ...a, is_correct: i === index })),
    );

  const removeAnswer = (index: number) => {
    const removedCorrect = question.answers[index].is_correct;
    const answers = question.answers.filter((_, i) => i !== index);
    // Xoá đúng đáp án đúng → chuyển "đúng" sang đáp án đầu tiên cho khỏi mất.
    if (removedCorrect && answers[0])
      answers[0] = { ...answers[0], is_correct: true };
    setAnswers(answers);
  };

  const addAnswer = () =>
    setAnswers([
      ...question.answers,
      { option: "", is_correct: question.answers.length === 0 },
    ]);

  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-solid border-disable bg-surface",
        fill && "h-full min-h-0",
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-solid border-disable px-5 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-base font-semibold">Câu {number}</h2>
          <span className="truncate text-sm text-text/50">
            / {total} · {partName}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Cách soạn câu này"
            className="flex rounded-lg bg-theme p-0.5"
          >
            {(
              [
                { text: false, label: "Form", icon: faListCheck },
                { text: true, label: "Văn bản", icon: faAlignLeft },
              ] as const
            ).map((tab) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={textMode === tab.text}
                onClick={() => {
                  if (tab.text) setDraft(questionToText(question));
                  setTextMode(tab.text);
                }}
                className={cn(
                  "flex h-7 cursor-pointer items-center gap-1.5 rounded-md border-none px-2.5 transition-colors",
                  textMode === tab.text
                    ? "bg-surface text-text shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "bg-transparent text-text/60 hover:text-text",
                )}
              >
                <FontAwesomeIcon className="text-[0.6875rem]" icon={tab.icon} />
                <span className="text-xs font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
          <Tooltip
            content={canDelete ? "Xoá câu hỏi" : "Mỗi phần cần ít nhất 1 câu"}
            side="bottom"
          >
            <span className="inline-flex">
              <button
                type="button"
                onClick={onDelete}
                disabled={!canDelete}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border-none bg-transparent px-3 text-[#e5484d] transition-colors hover:bg-[#e5484d]/10 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
              >
                <FontAwesomeIcon className="text-sm" icon={faTrashCan} />
                <span className="text-sm font-medium">Xoá câu</span>
              </button>
            </span>
          </Tooltip>
        </div>
      </header>

      <div
        className={cn(
          "flex flex-col gap-5 p-5",
          fill && "min-h-0 flex-1 overflow-y-auto overscroll-contain",
        )}
      >
        {textMode ? (
          <div className="flex flex-col gap-2">
            <textarea
              aria-label={`Câu ${number} dạng văn bản`}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder={
                "Nội dung câu hỏi\n*Đáp án đúng\nĐáp án sai\nĐáp án sai"
              }
              spellCheck={false}
              className={cn(textareaClass, "min-h-48 font-mono leading-6")}
            />
            <p className="text-xs text-text/50">
              Dòng đầu là câu hỏi, mỗi dòng sau là một đáp án. Thêm{" "}
              <code className="text-xs font-semibold text-text">*</code> trước
              đáp án đúng.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="question-name" className="text-sm font-medium">
                Nội dung câu hỏi
              </label>
              <textarea
                id="question-name"
                value={question.name}
                onChange={(e) =>
                  onChange({ ...question, name: e.target.value })
                }
                placeholder="Nhập nội dung câu hỏi..."
                spellCheck={false}
                className={cn(textareaClass, "min-h-28")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Đáp án</span>
                <span className="text-xs text-text/50">
                  Bấm vào chữ cái để chọn đáp án đúng
                </span>
              </div>

              {question.answers.map((answer, index) => (
                <div key={index} className="group flex items-start gap-2.5">
                  <Tooltip
                    content={
                      answer.is_correct ? "Đáp án đúng" : "Đặt làm đáp án đúng"
                    }
                    side="left"
                  >
                    <button
                      type="button"
                      onClick={() => markCorrect(index)}
                      aria-pressed={answer.is_correct}
                      aria-label={`Đặt đáp án ${answerLabel(index)} là đáp án đúng`}
                      className={cn(
                        "mt-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-solid transition-colors",
                        answer.is_correct
                          ? "border-[#2cb44c] bg-[#2cb44c] text-white"
                          : "border-disable bg-surface text-text/60 hover:border-[#2cb44c] hover:text-[#2cb44c]",
                      )}
                    >
                      {answer.is_correct ? (
                        <FontAwesomeIcon className="text-xs" icon={faCheck} />
                      ) : (
                        <span className="text-sm font-semibold">
                          {answerLabel(index)}
                        </span>
                      )}
                    </button>
                  </Tooltip>
                  <textarea
                    value={answer.option}
                    onChange={(e) => updateAnswer(index, e.target.value)}
                    placeholder={`Đáp án ${answerLabel(index)}`}
                    spellCheck={false}
                    rows={1}
                    className={cn(
                      textareaClass,
                      "min-h-11",
                      answer.is_correct &&
                        "border-[#2cb44c]/60 bg-[#2cb44c]/5 focus:border-[#2cb44c] focus:ring-[#2cb44c]/15",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => removeAnswer(index)}
                    aria-label={`Xoá đáp án ${answerLabel(index)}`}
                    className="mt-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-text/40 opacity-0 transition-[opacity,color,background-color] group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-[#e5484d]/10 hover:text-[#e5484d] xsm:opacity-100"
                  >
                    <FontAwesomeIcon className="text-sm" icon={faXmark} />
                  </button>
                </div>
              ))}

              {question.answers.length < MAX_ANSWERS && (
                <button
                  type="button"
                  onClick={addAnswer}
                  className="ml-[2.625rem] flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-disable bg-transparent text-text/60 transition-colors hover:border-primary hover:text-primary"
                >
                  <FontAwesomeIcon className="text-xs" icon={faPlus} />
                  <span className="text-sm font-medium">Thêm đáp án</span>
                </button>
              )}
            </div>
          </>
        )}

        {issue && (
          <div className="flex items-center gap-2 rounded-lg bg-[#f5a623]/10 px-3 py-2 text-[#b7791f] dark:text-[#f5c26b]">
            <FontAwesomeIcon className="text-xs" icon={faTriangleExclamation} />
            <span className="text-xs font-medium">{issue}</span>
          </div>
        )}
      </div>

      <footer className="flex items-center justify-between border-t border-solid border-disable px-5 py-3">
        <button
          type="button"
          onClick={onPrev}
          disabled={!onPrev}
          className={navButtonClass}
        >
          <FontAwesomeIcon className="text-xs" icon={faChevronLeft} />
          <span className="text-sm">Câu trước</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!onNext}
          className={navButtonClass}
        >
          <span className="text-sm">Câu sau</span>
          <FontAwesomeIcon className="text-xs" icon={faChevronRight} />
        </button>
      </footer>
    </section>
  );
}
