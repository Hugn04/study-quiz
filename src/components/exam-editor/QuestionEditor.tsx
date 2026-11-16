"use client";

import {
  faAlignLeft,
  faArrowDown,
  faArrowUp,
  faCheck,
  faChevronLeft,
  faChevronRight,
  faEquals,
  faListCheck,
  faPlus,
  faRotateLeft,
  faTrashCan,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type ReactNode } from "react";

import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Answer, Question, QuestionType } from "@/types/exam";

import {
  answerLabel,
  changeQuestionType,
  newQuestion,
  QUESTION_TYPES,
  questionFromText,
  questionIssue,
  questionToText,
  questionType,
  typeInfo,
} from "./questionUtils";

const MAX_ANSWERS = 8;

const textareaClass =
  "w-full resize-none rounded-lg border border-solid border-disable bg-surface px-3 py-2.5 font-sans text-sm leading-relaxed text-text outline-none transition-[border-color,box-shadow] duration-200 field-sizing-content placeholder:text-sm placeholder:text-text/40 focus:border-primary focus:ring-3 focus:ring-primary/15";

const correctFieldClass =
  "border-[#2cb44c]/60 bg-[#2cb44c]/5 focus:border-[#2cb44c] focus:ring-[#2cb44c]/15";

const navButtonClass =
  "flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-3 text-text transition-colors hover:bg-theme disabled:cursor-default disabled:opacity-40 disabled:hover:bg-surface";

const iconButtonClass =
  "mt-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-text/40 transition-[opacity,color,background-color] disabled:cursor-default disabled:opacity-30";

/** Ô số thứ tự / ký hiệu đứng trước mỗi dòng đáp án. */
const badgeClass =
  "mt-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-solid border-disable bg-theme text-sm font-semibold text-text/60";

/** Tiêu đề + gợi ý của khung đáp án ở chế độ form, theo dạng câu. */
const ANSWER_SECTION: Record<QuestionType, { title: string; hint: string }> = {
  single_choice: {
    title: "Đáp án",
    hint: "Bấm vào chữ cái để chọn đáp án đúng",
  },
  multiple_choice: {
    title: "Đáp án",
    hint: "Bấm vào chữ cái để chọn / bỏ đáp án đúng (chọn được nhiều)",
  },
  true_false: { title: "Lựa chọn", hint: "Bấm để chọn lựa chọn đúng" },
  fill_blank: {
    title: "Đáp án được chấp nhận",
    hint: "Người làm gõ khớp 1 trong các đáp án là đúng",
  },
  ordering: {
    title: "Các mục theo thứ tự đúng",
    hint: "Khi làm bài các mục sẽ bị xáo trộn",
  },
  matching: {
    title: "Các cặp ghép",
    hint: "Khi làm bài cột vế phải sẽ bị xáo trộn",
  },
};

/** Gợi ý ô văn bản của 1 câu, theo dạng câu. */
const TEXT_PLACEHOLDER: Record<QuestionType, string> = {
  single_choice: "Nội dung câu hỏi\n*Đáp án đúng\nĐáp án sai\nĐáp án sai",
  multiple_choice:
    "[multiple]\nNội dung câu hỏi\n*Đáp án đúng\n*Đáp án đúng\nĐáp án sai",
  true_false: "[true-false]\nNội dung câu hỏi\n*Đúng\nSai",
  fill_blank: "[fill]\nNội dung câu hỏi\nĐáp án được chấp nhận\nCách viết khác",
  ordering:
    "[ordering]\nNội dung câu hỏi\nMục thứ nhất\nMục thứ hai\nMục thứ ba",
  matching:
    "[matching]\nNội dung câu hỏi\nVế trái 1 = Vế phải 1\nVế trái 2 = Vế phải 2",
};

/** Bản sao câu hỏi, gán `key` hoặc xoá hẳn khi `value` là undefined (giữ JSON gọn). */
function withField<K extends keyof Question>(
  question: Question,
  key: K,
  value: Question[K] | undefined,
): Question {
  const next = { ...question };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}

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
  const type = questionType(question);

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
        <TypePicker
          type={type}
          onChange={(next) => onChange(changeQuestionType(question, next))}
        />

        {textMode ? (
          <div className="flex flex-col gap-2">
            <textarea
              aria-label={`Câu ${number} dạng văn bản`}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder={TEXT_PLACEHOLDER[type]}
              spellCheck={false}
              className={cn(textareaClass, "min-h-48 font-mono leading-6")}
            />
            <div className="flex flex-col gap-1 text-xs text-text/50">
              <p className="text-xs">
                Dòng thẻ (tùy chọn) chọn dạng câu và điểm, vd{" "}
                <code className="text-xs font-semibold text-text">
                  [multiple, 2 points]
                </code>
                . Tiếp theo là câu hỏi, rồi các dòng đáp án.
              </p>
              <p className="text-xs">
                {typeInfo(type).label}: {typeInfo(type).hint}
              </p>
              <p className="text-xs">
                Thêm dòng{" "}
                <code className="text-xs font-semibold text-text">
                  Giải thích: ...
                </code>{" "}
                ở cuối nếu cần.
              </p>
            </div>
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
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">
                  {ANSWER_SECTION[type].title}
                </span>
                <span className="text-right text-xs text-text/50">
                  {ANSWER_SECTION[type].hint}
                </span>
              </div>
              <AnswersEditor question={question} onChange={onChange} />
            </div>

            <ExtraFields question={question} onChange={onChange} />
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

/* ------------------------------------------------------------------ */
/* Dạng câu                                                            */
/* ------------------------------------------------------------------ */

function TypePicker({
  type,
  onChange,
}: {
  type: QuestionType;
  onChange: (type: QuestionType) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span id="question-type-label" className="text-sm font-medium">
        Dạng câu hỏi
      </span>
      <div
        role="group"
        aria-labelledby="question-type-label"
        className="flex flex-wrap gap-1.5"
      >
        {QUESTION_TYPES.map((info) => {
          const active = info.type === type;
          return (
            <button
              key={info.type}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(info.type)}
              className={cn(
                "flex h-8 cursor-pointer items-center rounded-lg border border-solid px-3 transition-colors",
                active
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-disable bg-surface text-text/70 hover:border-primary/60 hover:text-primary",
              )}
            >
              <span className="text-xs font-medium">{info.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Đáp án theo dạng câu (chế độ form)                                  */
/* ------------------------------------------------------------------ */

function AnswersEditor({
  question,
  onChange,
}: {
  question: Question;
  onChange: (question: Question) => void;
}) {
  const type = questionType(question);
  const answers = question.answers;
  const setAnswers = (next: Answer[]) =>
    onChange({ ...question, answers: next });

  const updateOption = (index: number, option: string) =>
    setAnswers(answers.map((a, i) => (i === index ? { ...a, option } : a)));

  const updateMatch = (index: number, match: string) =>
    setAnswers(
      answers.map((a, i) =>
        i === index ? { ...a, meta: { ...a.meta, match } } : a,
      ),
    );

  const removeAnswer = (index: number) => {
    const next = answers.filter((_, i) => i !== index);
    // Dạng chọn: xoá mất đáp án đúng cuối cùng → chuyển "đúng" sang đáp án đầu tiên.
    if (
      (type === "single_choice" || type === "multiple_choice") &&
      next[0] &&
      !next.some((a) => a.is_correct)
    )
      next[0] = { ...next[0], is_correct: true };
    setAnswers(next);
  };

  const move = (index: number, offset: number) => {
    const target = index + offset;
    if (target < 0 || target >= answers.length) return;
    const next = [...answers];
    [next[index], next[target]] = [next[target], next[index]];
    setAnswers(next);
  };

  const addAnswer = () => {
    const blank: Answer =
      type === "matching"
        ? { option: "", is_correct: true, meta: { match: "" } }
        : {
            option: "",
            is_correct:
              type === "fill_blank" ||
              type === "ordering" ||
              answers.length === 0,
          };
    setAnswers([...answers, blank]);
  };

  const canAdd = answers.length < MAX_ANSWERS;

  switch (type) {
    case "true_false":
      return (
        <>
          {answers.map((answer, index) => (
            <CorrectToggleRow
              key={index}
              answer={answer}
              index={index}
              shape="circle"
              onToggle={() =>
                setAnswers(
                  answers.map((a, i) => ({ ...a, is_correct: i === index })),
                )
              }
            >
              <div
                className={cn(
                  textareaClass,
                  "flex min-h-11 items-center",
                  answer.is_correct && correctFieldClass,
                )}
              >
                {answer.option}
              </div>
            </CorrectToggleRow>
          ))}
          {answers.length !== 2 && (
            <button
              type="button"
              onClick={() => setAnswers(newQuestion("true_false").answers)}
              className="ml-[2.625rem] flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-disable bg-transparent text-text/60 transition-colors hover:border-primary hover:text-primary"
            >
              <FontAwesomeIcon className="text-xs" icon={faRotateLeft} />
              <span className="text-sm font-medium">Đặt lại Đúng / Sai</span>
            </button>
          )}
        </>
      );

    case "fill_blank":
      return (
        <>
          {answers.map((answer, index) => (
            <AnswerRow
              key={index}
              badge={index + 1}
              onRemove={() => removeAnswer(index)}
              removeLabel={`Xoá đáp án ${index + 1}`}
            >
              <textarea
                value={answer.option}
                onChange={(e) => updateOption(index, e.target.value)}
                aria-label={`Đáp án được chấp nhận ${index + 1}`}
                placeholder={
                  index === 0 ? "Đáp án đúng" : "Cách viết khác được chấp nhận"
                }
                spellCheck={false}
                rows={1}
                className={cn(textareaClass, "min-h-11")}
              />
            </AnswerRow>
          ))}
          {canAdd && <AddButton onClick={addAnswer} label="Thêm đáp án" />}
          <label className="mt-1 flex w-fit cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={!!question.settings?.case_sensitive}
              onChange={(e) =>
                onChange(
                  withField(
                    question,
                    "settings",
                    e.target.checked
                      ? { ...question.settings, case_sensitive: true }
                      : undefined,
                  ),
                )
              }
              className="h-4 w-4 cursor-pointer accent-primary"
            />
            <span className="text-sm">Phân biệt hoa thường</span>
          </label>
        </>
      );

    case "ordering":
      return (
        <>
          {answers.map((answer, index) => (
            <AnswerRow
              key={index}
              badge={index + 1}
              onRemove={() => removeAnswer(index)}
              removeLabel={`Xoá mục ${index + 1}`}
              actions={
                <>
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Đưa mục ${index + 1} lên trên`}
                    className={cn(
                      iconButtonClass,
                      "hover:bg-theme hover:text-text",
                    )}
                  >
                    <FontAwesomeIcon className="text-xs" icon={faArrowUp} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === answers.length - 1}
                    aria-label={`Đưa mục ${index + 1} xuống dưới`}
                    className={cn(
                      iconButtonClass,
                      "hover:bg-theme hover:text-text",
                    )}
                  >
                    <FontAwesomeIcon className="text-xs" icon={faArrowDown} />
                  </button>
                </>
              }
            >
              <textarea
                value={answer.option}
                onChange={(e) => updateOption(index, e.target.value)}
                aria-label={`Mục ${index + 1}`}
                placeholder={`Mục thứ ${index + 1}`}
                spellCheck={false}
                rows={1}
                className={cn(textareaClass, "min-h-11")}
              />
            </AnswerRow>
          ))}
          {canAdd && <AddButton onClick={addAnswer} label="Thêm mục" />}
        </>
      );

    case "matching":
      return (
        <>
          {answers.map((answer, index) => (
            <AnswerRow
              key={index}
              badge={index + 1}
              onRemove={() => removeAnswer(index)}
              removeLabel={`Xoá cặp ${index + 1}`}
            >
              <div className="flex flex-1 items-start gap-2 xsm:flex-col xsm:gap-1.5">
                <textarea
                  value={answer.option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  aria-label={`Vế trái cặp ${index + 1}`}
                  placeholder="Vế trái"
                  spellCheck={false}
                  rows={1}
                  className={cn(textareaClass, "min-h-11")}
                />
                <FontAwesomeIcon
                  className="mt-4 shrink-0 text-xs text-text/40 xsm:hidden"
                  icon={faEquals}
                />
                <textarea
                  value={answer.meta?.match ?? ""}
                  onChange={(e) => updateMatch(index, e.target.value)}
                  aria-label={`Vế phải cặp ${index + 1}`}
                  placeholder="Vế phải"
                  spellCheck={false}
                  rows={1}
                  className={cn(textareaClass, "min-h-11")}
                />
              </div>
            </AnswerRow>
          ))}
          {canAdd && <AddButton onClick={addAnswer} label="Thêm cặp" />}
        </>
      );

    default: {
      const multiple = type === "multiple_choice";
      const toggle = (index: number) =>
        setAnswers(
          answers.map((a, i) =>
            multiple
              ? i === index
                ? { ...a, is_correct: !a.is_correct }
                : a
              : { ...a, is_correct: i === index },
          ),
        );
      return (
        <>
          {answers.map((answer, index) => (
            <CorrectToggleRow
              key={index}
              answer={answer}
              index={index}
              shape={multiple ? "square" : "circle"}
              onToggle={() => toggle(index)}
              onRemove={() => removeAnswer(index)}
            >
              <textarea
                value={answer.option}
                onChange={(e) => updateOption(index, e.target.value)}
                aria-label={`Đáp án ${answerLabel(index)}`}
                placeholder={`Đáp án ${answerLabel(index)}`}
                spellCheck={false}
                rows={1}
                className={cn(
                  textareaClass,
                  "min-h-11",
                  answer.is_correct && correctFieldClass,
                )}
              />
            </CorrectToggleRow>
          ))}
          {canAdd && <AddButton onClick={addAnswer} label="Thêm đáp án" />}
        </>
      );
    }
  }
}

/** Dòng đáp án dạng chọn: nút đánh dấu đúng (tròn = 1 đáp án, vuông = nhiều đáp án). */
function CorrectToggleRow({
  answer,
  index,
  shape,
  onToggle,
  onRemove,
  children,
}: {
  answer: Answer;
  index: number;
  shape: "circle" | "square";
  onToggle: () => void;
  /** Không truyền → không xoá được (Đúng / Sai). */
  onRemove?: () => void;
  children: ReactNode;
}) {
  const label = answerLabel(index);
  const multiple = shape === "square";
  return (
    <div className="group flex items-start gap-2.5">
      <Tooltip
        content={
          answer.is_correct
            ? multiple
              ? "Đáp án đúng – bấm để bỏ"
              : "Đáp án đúng"
            : "Đặt làm đáp án đúng"
        }
        side="left"
      >
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={answer.is_correct}
          aria-label={
            multiple
              ? `Đánh dấu đáp án ${label} là đáp án đúng`
              : `Đặt đáp án ${label} là đáp án đúng`
          }
          className={cn(
            "mt-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-solid transition-colors",
            multiple ? "rounded-md" : "rounded-full",
            answer.is_correct
              ? "border-[#2cb44c] bg-[#2cb44c] text-white"
              : "border-disable bg-surface text-text/60 hover:border-[#2cb44c] hover:text-[#2cb44c]",
          )}
        >
          {answer.is_correct ? (
            <FontAwesomeIcon className="text-xs" icon={faCheck} />
          ) : (
            <span className="text-sm font-semibold">{label}</span>
          )}
        </button>
      </Tooltip>
      {children}
      {onRemove && (
        <RemoveButton onClick={onRemove} label={`Xoá đáp án ${label}`} />
      )}
    </div>
  );
}

/** Dòng đáp án có số thứ tự (điền, sắp xếp, ghép cặp). */
function AnswerRow({
  badge,
  actions,
  onRemove,
  removeLabel,
  children,
}: {
  badge: ReactNode;
  /** Nút phụ trước nút xoá (vd lên / xuống). */
  actions?: ReactNode;
  onRemove: () => void;
  removeLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="group flex items-start gap-2.5">
      <span aria-hidden className={badgeClass}>
        {badge}
      </span>
      {children}
      {actions && <div className="flex shrink-0 gap-0.5">{actions}</div>}
      <RemoveButton onClick={onRemove} label={removeLabel} />
    </div>
  );
}

function RemoveButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        iconButtonClass,
        "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-[#e5484d]/10 hover:text-[#e5484d] xsm:opacity-100",
      )}
    >
      <FontAwesomeIcon className="text-sm" icon={faXmark} />
    </button>
  );
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ml-[2.625rem] flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-disable bg-transparent text-text/60 transition-colors hover:border-primary hover:text-primary"
    >
      <FontAwesomeIcon className="text-xs" icon={faPlus} />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Điểm + giải thích                                                   */
/* ------------------------------------------------------------------ */

function ExtraFields({
  question,
  onChange,
}: {
  question: Question;
  onChange: (question: Question) => void;
}) {
  const points = question.points && question.points > 0 ? question.points : 1;

  // Giữ chữ đang gõ (vd "" hoặc "1.") — chỉ ghi vào câu khi là số hợp lệ.
  const [pointsText, setPointsText] = useState(String(points));
  const [syncedPoints, setSyncedPoints] = useState(points);
  if (points !== syncedPoints) {
    setSyncedPoints(points);
    setPointsText(String(points));
  }

  const handlePoints = (value: string) => {
    setPointsText(value);
    const n = Number(value.replace(",", "."));
    if (!value.trim() || !Number.isFinite(n) || n < 0.25) return;
    setSyncedPoints(n);
    onChange(withField(question, "points", n === 1 ? undefined : n));
  };

  return (
    <div className="flex flex-col gap-4 border-t border-solid border-disable pt-4">
      <div className="flex items-center gap-3">
        <label htmlFor="question-points" className="text-sm font-medium">
          Điểm
        </label>
        <input
          id="question-points"
          type="number"
          inputMode="decimal"
          min={0.25}
          step={0.25}
          value={pointsText}
          onChange={(e) => handlePoints(e.target.value)}
          onBlur={() => setPointsText(String(points))}
          className="h-9 w-24 rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 focus:border-primary focus:ring-3 focus:ring-primary/15"
        />
        <span className="text-xs text-text/50">Mặc định 1 điểm</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="question-explanation" className="text-sm font-medium">
          Giải thích <span className="text-xs text-text/50">(tùy chọn)</span>
        </label>
        <textarea
          id="question-explanation"
          value={question.explanation ?? ""}
          onChange={(e) =>
            onChange(
              withField(
                question,
                "explanation",
                e.target.value.trim() ? e.target.value : undefined,
              ),
            )
          }
          placeholder="Hiện cho người làm khi xem lại đáp án..."
          spellCheck={false}
          rows={2}
          className={cn(textareaClass, "min-h-16")}
        />
      </div>
    </div>
  );
}
