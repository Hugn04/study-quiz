"use client";

import {
  faAlignLeft,
  faArrowLeft,
  faCompress,
  faExpand,
  faFloppyDisk,
  faListCheck,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import DropImage, { type DropImageRef } from "@/components/DropImage";
import Select, { type SelectRef } from "@/components/Select";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip } from "@/components/ui/tooltip";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { PartQuestion, Question, Sector } from "@/types/exam";

import QuestionEditor from "./QuestionEditor";
import QuestionNavigator from "./QuestionNavigator";
import {
  countIssues,
  findFirstIssue,
  newQuestion,
  partsFromText,
  partsToText,
  questionType,
} from "./questionUtils";
import TextEditor, { type TextEditorRef } from "./TextEditor";

const cardClass = "rounded-2xl border border-solid border-disable bg-surface";

/** Tiêu đề mỗi phần: số thứ tự trong vòng tròn + tên + mô tả ngắn. */
function StepHeading({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
        {step}
      </span>
      <div className="flex min-w-0 flex-col">
        <h2 className="truncate text-base leading-7 font-semibold">{title}</h2>
        <p className="text-xs text-text/55 xsm:text-sm">{description}</p>
      </div>
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 xsm:text-base xsm:placeholder:text-base focus:border-primary focus:ring-3 focus:ring-primary/15";
const inputErrorClass =
  "border-[#e5484d] focus:border-[#e5484d] focus:ring-[#e5484d]/15";

type InfoErrors = { name?: string; credits?: string };
type Mode = "form" | "text";

export interface ExamEditorInitial {
  name: string;
  credits: string;
  sector?: Sector | null;
  image?: string;
  parts: PartQuestion[];
}

/** Dữ liệu đã kiểm tra hợp lệ, sẵn sàng gửi lên API. */
export interface ExamEditorValues {
  name: string;
  credits: string;
  sector?: string;
  parts: PartQuestion[];
  count_question: number;
  /** URL ảnh bìa sau khi upload (nếu có ảnh). */
  image?: string;
}

const EMPTY_PART: PartQuestion[] = [
  { name: "Phần 1", questions: [newQuestion()] },
];

/**
 * Trình soạn đề dùng chung cho trang tạo đề và sửa đề: thông tin đề + soạn câu hỏi
 * (từng câu hoặc cả đề bằng văn bản) + bảng câu hỏi + kiểm tra trước khi lưu.
 */
export default function ExamEditor({
  initial,
  isNew = false,
  defaultMode = "form",
  onSave,
  textActions,
  backHref = ROUTES.myExams,
}: {
  initial: ExamEditorInitial;
  /** Tạo đề mới: tiêu đề / nhãn nút khác, chế độ văn bản bắt đầu trống. */
  isNew?: boolean;
  defaultMode?: Mode;
  /** Gửi lên API; ném lỗi nếu thất bại. */
  /** Trả về chuỗi → dùng làm thông báo thành công (vd "Đã gửi đề, chờ duyệt"). */
  onSave: (values: ExamEditorValues) => Promise<void | string>;
  /** Nút thêm ở đầu ô văn bản; nhận hàm thay toàn bộ văn bản đề. */
  textActions?: (replaceText: (text: string) => void) => ReactNode;
  /** Trang quay về sau khi lưu / bấm quay lại (mặc định "Đề thi của tôi"). */
  backHref?: string;
}) {
  const { toastPromise, showToast, popupWarning } = useGlobalContext();
  const router = useRouter();

  const startParts = initial.parts.length > 0 ? initial.parts : EMPTY_PART;
  const [sectorList, setSectorList] = useState<Sector[]>([]);
  const [name, setName] = useState(initial.name);
  const [credits, setCredits] = useState(initial.credits);
  const [parts, setParts] = useState<PartQuestion[]>(startParts);
  // Bản gốc để biết còn thay đổi chưa lưu.
  const [original, setOriginal] = useState(() =>
    JSON.stringify({
      name: initial.name,
      credits: initial.credits,
      parts: startParts,
    }),
  );
  const [partIndex, setPartIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [infoErrors, setInfoErrors] = useState<InfoErrors>({});
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<Mode>(defaultMode);
  // Soạn toàn màn hình: chỉ còn phần câu hỏi / đáp án.
  const [focusMode, setFocusMode] = useState(false);
  // Tạo đề mới bằng văn bản → bắt đầu từ ô trống thay vì câu mẫu rỗng.
  const [text, setText] = useState(() =>
    defaultMode === "text" && !isNew ? partsToText(startParts) : "",
  );
  // Đề mới mà chưa gõ gì ở chế độ văn bản → câu rỗng mặc định chưa tính là "câu hỏi".
  const [textTouched, setTextTouched] = useState(!isNew);
  const textEditorRef = useRef<TextEditorRef>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const sectorRef = useRef<SelectRef<Sector>>(null);
  const imageRef = useRef<DropImageRef>(null);

  // Ở chế độ từng câu thì luôn có ít nhất 1 câu để soạn → luôn hiện bảng câu hỏi.
  const hasQuestions = textTouched || mode === "form";
  const dirty = JSON.stringify({ name, credits, parts }) !== original;
  const issues = countIssues(parts);
  const totalQuestions = parts.reduce((t, p) => t + p.questions.length, 0);
  const saveLabel = isNew ? "Tạo đề thi" : "Lưu thay đổi";

  useEffect(() => {
    request
      .get<Sector[]>("/sectors")
      .then(({ data }) => setSectorList(data))
      .catch(console.log);
  }, []);

  // Toàn màn hình: khoá cuộn của trang (body + vùng <main> cuộn riêng của layout).
  useEffect(() => {
    if (!focusMode) return;
    const targets = [
      document.documentElement,
      document.body,
      ...document.querySelectorAll<HTMLElement>("main"),
    ];
    const previous = targets.map((el) => el.style.overflow);
    targets.forEach((el) => (el.style.overflow = "hidden"));
    // Ẩn header của app (xem globals.css: html[data-exam-focus]).
    document.documentElement.setAttribute("data-exam-focus", "");
    return () => {
      targets.forEach((el, i) => (el.style.overflow = previous[i]));
      document.documentElement.removeAttribute("data-exam-focus");
    };
  }, [focusMode]);

  // Cảnh báo khi đóng tab / tải lại trang mà còn thay đổi chưa lưu.
  useEffect(() => {
    if (!dirty || saving) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty, saving]);

  const questions = parts[partIndex].questions;
  const question = questions[questionIndex];

  const goTo = (part: number, index: number) => {
    setPartIndex(part);
    setQuestionIndex(index);
    if (mode === "text") {
      textEditorRef.current?.focusQuestion(part, index);
      return;
    }
    // Đầu khung soạn câu đang khuất (đã cuộn xuống / bảng câu hỏi nằm dưới) → cuộn mượt lên.
    // Toàn màn hình: khung soạn luôn hiện sẵn, trang bị khoá cuộn → không cuộn gì cả.
    const editor = editorRef.current;
    if (!editor || focusMode) return;
    const { top } = editor.getBoundingClientRect();
    if (top < 72 || top > window.innerHeight - 120) {
      editor.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    if (next === "text") {
      setText(textTouched ? partsToText(parts) : "");
    }
    setMode(next);
  };

  const handleTextChange = (value: string) => {
    setText(value);
    // Đề trống → giữ nguyên câu hỏi cũ, tránh lỡ tay xoá hết.
    if (!value.trim()) return;
    const nextParts = partsFromText(value, parts);
    if (nextParts.length === 0) return;
    setTextTouched(true);
    setParts(nextParts);
    const part = Math.min(partIndex, nextParts.length - 1);
    setPartIndex(part);
    setQuestionIndex((i) => Math.min(i, nextParts[part].questions.length - 1));
  };

  const updateQuestion = (next: Question) => {
    setTextTouched(true);
    setParts((prev) =>
      prev.map((p, pi) =>
        pi !== partIndex
          ? p
          : {
              ...p,
              questions: p.questions.map((q, qi) =>
                qi === questionIndex ? next : q,
              ),
            },
      ),
    );
  };

  const addQuestion = () => {
    setTextTouched(true);
    setParts((prev) =>
      prev.map((p, pi) =>
        pi === partIndex
          ? {
              ...p,
              // Câu mới cùng dạng với câu đang sửa (soạn liền nhiều câu cùng dạng).
              questions: [
                ...p.questions,
                newQuestion(
                  questionType(
                    p.questions[questionIndex] ?? { type: undefined },
                  ),
                ),
              ],
            }
          : p,
      ),
    );
    setQuestionIndex(questions.length);
  };

  const addPart = () => {
    setTextTouched(true);
    setParts((prev) => [
      ...prev,
      { name: `Phần ${prev.length + 1}`, questions: [newQuestion()] },
    ]);
    setPartIndex(parts.length);
    setQuestionIndex(0);
  };

  const renamePart = (value: string) =>
    setParts((prev) =>
      prev.map((p, pi) => (pi === partIndex ? { ...p, name: value } : p)),
    );

  const deletePart = () => {
    if (parts.length <= 1) return;
    const part = parts[partIndex];
    popupWarning({
      message: `Xoá "${part.name || `Phần ${partIndex + 1}`}" cùng ${part.questions.length} câu hỏi trong phần này?`,
      accecptM: "Xoá phần",
      accecpt: () => {
        setParts((prev) => prev.filter((_, pi) => pi !== partIndex));
        setPartIndex((i) => Math.max(0, Math.min(i, parts.length - 2)));
        setQuestionIndex(0);
      },
    });
  };

  const deleteQuestion = () => {
    if (questions.length <= 1) return;
    popupWarning({
      message: `Xoá câu ${questionIndex + 1}?`,
      accecptM: "Xoá",
      accecpt: () => {
        setParts((prev) =>
          prev.map((p, pi) =>
            pi === partIndex
              ? {
                  ...p,
                  questions: p.questions.filter(
                    (_, qi) => qi !== questionIndex,
                  ),
                }
              : p,
          ),
        );
        setQuestionIndex((i) => Math.max(0, Math.min(i, questions.length - 2)));
      },
    });
  };

  // Câu trước / sau, nối liền qua các phần.
  const prev =
    questionIndex > 0
      ? () => goTo(partIndex, questionIndex - 1)
      : partIndex > 0
        ? () => goTo(partIndex - 1, parts[partIndex - 1].questions.length - 1)
        : undefined;
  const next =
    questionIndex < questions.length - 1
      ? () => goTo(partIndex, questionIndex + 1)
      : partIndex < parts.length - 1
        ? () => goTo(partIndex + 1, 0)
        : undefined;

  const validateInfo = () => {
    const errors: InfoErrors = {
      name: name.trim() ? undefined : "Vui lòng nhập tên đề thi",
      credits: Number(credits) > 0 ? undefined : "Số tín chỉ phải lớn hơn 0",
    };
    setInfoErrors(errors);
    const sectorError = sectorRef.current?.validate(true);
    return !errors.name && !errors.credits && !sectorError;
  };

  const handleSave = async () => {
    if (saving) return;
    if (!validateInfo()) {
      document.getElementById("exam-name")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }
    if (!textTouched) {
      showToast("Đề thi chưa có câu hỏi nào!");
      return;
    }
    const firstIssue = findFirstIssue(parts);
    if (firstIssue) {
      goTo(firstIssue.part, firstIssue.question);
      showToast(
        `${parts[firstIssue.part].name} – Câu ${firstIssue.question + 1}: ${firstIssue.issue}`,
      );
      return;
    }

    setSaving(true);
    const toastSave = toastPromise(
      isNew ? "Đang tạo đề thi..." : "Đang lưu đề thi...",
    );
    try {
      const uploaded = await imageRef.current?.uploadImage();
      const savedMessage = await onSave({
        name: name.trim(),
        credits,
        sector: sectorRef.current?.getValue()?.slug,
        // Tên phần để trống → đặt tên mặc định.
        parts: parts.map((p, pi) => ({
          ...p,
          name: p.name.trim() || `Phần ${pi + 1}`,
        })),
        count_question: totalQuestions,
        // "" = đã xoá ảnh (bên sửa đề gửi null để server xoá ảnh cũ).
        image: uploaded?.url ?? "",
      });
      toastSave.success(
        savedMessage || (isNew ? "Tạo đề thi thành công!" : "Đã lưu đề thi!"),
      );
      setOriginal(JSON.stringify({ name, credits, parts }));
      router.push(backHref);
    } catch (error) {
      console.log(error);
      // 422 = server từ chối dữ liệu (vd câu hỏi thiếu đáp án) → hiện lý do cụ thể.
      const res = (
        error as { response?: { status?: number; data?: { message?: string } } }
      ).response;
      const fallback = isNew ? "Tạo đề thi thất bại!" : "Lưu đề thi thất bại!";
      toastSave.error(
        (res?.status === 422 || res?.status === 403) && res.data?.message
          ? `${fallback} ${res.data.message}`
          : fallback,
      );
      setSaving(false);
    }
  };

  // Ctrl/Cmd + S để lưu (khi đang gõ trong trang).
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      handleSave();
    }
  };

  const handleBack = () => {
    if (!dirty) return router.push(backHref);
    popupWarning({
      message: isNew
        ? "Đề thi chưa được tạo. Rời trang và bỏ nội dung đã soạn?"
        : "Bạn có thay đổi chưa lưu. Rời trang và bỏ các thay đổi này?",
      accecptM: "Rời trang",
      cancelM: "Ở lại",
      accecpt: () => router.push(backHref),
    });
  };

  const replaceText = (value: string) => {
    if (mode !== "text") setMode("text");
    handleTextChange(value);
  };

  // Chế độ toàn màn hình: Esc để thoát (bỏ qua Esc đang dùng để đóng popup / dialog).
  const handleFocusKeyDown = (e: React.KeyboardEvent) => {
    if (!focusMode || e.key !== "Escape") return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-radix-popper-content-wrapper],[role=dialog]"))
      return;
    setFocusMode(false);
  };

  const saveButton = (
    <button
      type="button"
      onClick={handleSave}
      disabled={saving}
      title={`${saveLabel} (Ctrl + S)`}
      className="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg border-none bg-primary px-4 text-white xsm:h-10 xsm:px-3.5 transition-[filter,opacity] hover:brightness-95 disabled:cursor-default disabled:opacity-70"
    >
      {saving ? (
        <Spinner className="size-3.5" />
      ) : (
        <FontAwesomeIcon className="text-sm" icon={faFloppyDisk} />
      )}
      <span className="text-sm font-semibold">
        {saving ? "Đang lưu..." : saveLabel}
      </span>
    </button>
  );

  // Công tắc Văn bản / Từng câu + nút toàn màn hình (+ nút lưu khi toàn màn hình).
  const controls = (
    <div
      className={cn(
        "flex shrink-0 items-center gap-2",
        focusMode && "flex-wrap justify-between",
        // Mobile: công tắc giãn hết chiều ngang, không chen với tiêu đề.
        "xsm:w-full",
      )}
    >
      <div
        role="tablist"
        aria-label="Cách soạn câu hỏi"
        className="flex shrink-0 rounded-lg border border-solid border-disable bg-surface p-1 xsm:flex-1"
      >
        {(
          [
            { key: "text", label: "Văn bản", icon: faAlignLeft },
            { key: "form", label: "Từng câu", icon: faListCheck },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={mode === tab.key}
            onClick={() => switchMode(tab.key)}
            className={cn(
              "flex h-8 cursor-pointer items-center gap-2 rounded-md border-none px-3 transition-colors xsm:flex-1 xsm:justify-center",
              mode === tab.key
                ? "bg-primary text-white"
                : "bg-transparent text-text/70 hover:bg-theme",
            )}
          >
            <FontAwesomeIcon className="text-xs" icon={tab.icon} />
            <span className="text-sm font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
      <Tooltip
        content={focusMode ? "Thoát toàn màn hình (Esc)" : "Soạn toàn màn hình"}
        side="bottom"
      >
        <button
          type="button"
          onClick={() => setFocusMode((f) => !f)}
          aria-pressed={focusMode}
          aria-label={focusMode ? "Thoát toàn màn hình" : "Soạn toàn màn hình"}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-solid border-disable bg-surface text-text/70 transition-colors hover:bg-theme hover:text-text"
        >
          <FontAwesomeIcon
            className="text-sm"
            icon={focusMode ? faCompress : faExpand}
          />
        </button>
      </Tooltip>
      {focusMode && (
        <div className="ml-auto xsm:w-full [&>button]:xsm:w-full [&>button]:xsm:justify-center">
          {saveButton}
        </div>
      )}
    </div>
  );

  const statusLabel = isNew
    ? dirty
      ? "Bản nháp"
      : "Chưa có nội dung"
    : dirty
      ? "Chưa lưu"
      : "Đã lưu";

  return (
    <div
      className="flex min-h-full flex-col text-text"
      onKeyDown={handleKeyDown}
    >
      {/* Thanh trên cùng: luôn thấy nút Lưu. Dải nền trang đặc (che nội dung cuộn qua) bọc
          khung trắng bo tròn — cùng kiểu thanh tìm kiếm ở danh sách đề, không blur. */}
      <div className="sticky top-(--sticky-top) z-(--z-sticky) bg-theme px-6 pt-5 pb-3 xsm:px-3 xsm:pt-3 xsm:pb-2">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-solid border-disable bg-surface py-2.5 pr-3 pl-2.5 xsm:gap-2 xsm:py-2 xsm:pr-2 xsm:pl-1.5">
          <div className="flex min-w-0 items-center gap-3 xsm:gap-1.5">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Quay lại đề thi của tôi"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-text/70 hover:bg-theme hover:text-text xsm:h-10 xsm:w-10"
            >
              <FontAwesomeIcon className="text-sm" icon={faArrowLeft} />
            </button>
            <div className="flex min-w-0 flex-col">
              <h1 className="truncate text-base font-semibold">
                {name.trim() || (isNew ? "Tạo đề thi mới" : "Sửa đề thi")}
              </h1>
              <span className="truncate text-xs text-text/50 xsm:text-sm">
                {hasQuestions
                  ? `${parts.length} phần · ${totalQuestions} câu`
                  : "Chưa có câu hỏi"}
                {hasQuestions && issues > 0 && (
                  <span className="text-xs text-[#b7791f] xsm:text-sm dark:text-[#f5c26b]">
                    {" "}
                    · {issues} câu chưa hoàn chỉnh
                  </span>
                )}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs xsm:hidden",
                dirty
                  ? "bg-[#f5a623]/10 text-[#b7791f] dark:text-[#f5c26b]"
                  : "bg-theme text-text/55",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  dirty
                    ? "bg-[#f5a623]"
                    : isNew
                      ? "bg-text/30"
                      : "bg-[#2cb44c]",
                )}
              />
              <span className="text-xs">{statusLabel}</span>
            </span>
            {saveButton}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 px-6 pt-2 pb-6 xsm:gap-4 xsm:px-3 xsm:pt-1 xsm:pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {/* Thông tin đề thi */}
        <section className={cn(cardClass, "p-5 xsm:p-4")}>
          <div className="mb-5 xsm:mb-4">
            <StepHeading
              step={1}
              title="Thông tin đề thi"
              description="Tên, số tín chỉ, ngành và ảnh bìa hiển thị trên thẻ đề."
            />
          </div>
          <div className="flex gap-6 xsm:flex-col">
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="exam-name" className="text-sm font-medium">
                  Tên đề thi
                </label>
                <input
                  id="exam-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (infoErrors.name)
                      setInfoErrors((er) => ({ ...er, name: undefined }));
                  }}
                  placeholder="Ví dụ: Mạng máy tính – Đề 1"
                  className={cn(inputClass, infoErrors.name && inputErrorClass)}
                />
                {infoErrors.name && (
                  <p className="text-xs text-[#e5484d] xsm:text-sm">
                    {infoErrors.name}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-[10rem_1fr] gap-4 xsm:grid-cols-1">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="exam-credits" className="text-sm font-medium">
                    Số tín chỉ
                  </label>
                  <input
                    id="exam-credits"
                    type="number"
                    min={1}
                    max={10}
                    value={credits}
                    placeholder="VD: 3"
                    onChange={(e) => {
                      setCredits(e.target.value);
                      if (infoErrors.credits)
                        setInfoErrors((er) => ({ ...er, credits: undefined }));
                    }}
                    className={cn(
                      inputClass,
                      infoErrors.credits && inputErrorClass,
                    )}
                  />
                  {infoErrors.credits && (
                    <p className="text-xs text-[#e5484d] xsm:text-sm">
                      {infoErrors.credits}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Ngành</span>
                  <Select<Sector>
                    searchable
                    validates={{ require: "Vui lòng chọn ngành" }}
                    ref={sectorRef}
                    defaultValue={initial.sector ?? undefined}
                    filter={(items, search) =>
                      items.filter((i) =>
                        i.name.toLowerCase().includes(search.toLowerCase()),
                      )
                    }
                    placeholder="Tìm và chọn ngành"
                    items={sectorList}
                    render={(data) => data.name}
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">
                Ảnh bìa{" "}
                <span className="text-xs font-normal text-text/50 xsm:text-sm">
                  (không bắt buộc)
                </span>
              </span>
              <DropImage
                aspect={16 / 9}
                className="aspect-video h-auto w-[18rem] xsm:w-full"
                url={initial.image || ""}
                ref={imageRef}
              />
            </div>
          </div>
        </section>

        {/* Soạn câu hỏi — chế độ toàn màn hình chỉ giữ lại phần này. */}
        <section
          aria-label="Soạn câu hỏi"
          onKeyDown={handleFocusKeyDown}
          className={cn(
            "flex flex-col gap-5",
            // Toàn màn hình: khoá cuộn, chỉ ô soạn / lưới câu hỏi tự cuộn bên trong.
            focusMode &&
              "fixed inset-0 z-(--z-fullscreen) overflow-hidden overscroll-none bg-theme p-4 xsm:gap-3 xsm:p-3 xsm:pt-[max(0.75rem,env(safe-area-inset-top))] xsm:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          )}
        >
          <div
            className={cn(
              cardClass,
              "flex items-center justify-between gap-3 px-5 py-4 xsm:flex-col xsm:items-stretch xsm:px-4",
              focusMode && "hidden",
            )}
          >
            <StepHeading
              step={2}
              title="Câu hỏi"
              description={
                mode === "text"
                  ? "Dán hoặc gõ cả đề theo cú pháp, có thể nhập từ file Word."
                  : "Soạn lần lượt từng câu, chọn đáp án đúng bằng chữ cái."
              }
            />
            {!focusMode && controls}
          </div>
          <div
            className={cn(
              "grid grid-cols-[1fr_20rem] gap-5 xlg:grid-cols-1",
              focusMode
                ? "h-full min-h-0 gap-4 xsm:gap-3 xlg:grid-rows-[minmax(0,1fr)_auto]"
                : "items-start",
            )}
          >
            {mode === "form" ? (
              <div
                ref={editorRef}
                className={cn("scroll-mt-20", focusMode && "h-full min-h-0")}
              >
                <QuestionEditor
                  question={question}
                  number={questionIndex + 1}
                  total={questions.length}
                  partName={parts[partIndex].name}
                  onChange={updateQuestion}
                  onDelete={deleteQuestion}
                  onPrev={prev}
                  onNext={next}
                  canDelete={questions.length > 1}
                  fill={focusMode}
                />
              </div>
            ) : (
              <TextEditor
                ref={textEditorRef}
                value={text}
                onChange={handleTextChange}
                onCaretQuestion={(part, index) => {
                  if (!parts[part]?.questions[index]) return;
                  setPartIndex(part);
                  setQuestionIndex(index);
                }}
                extraActions={textActions?.(replaceText)}
                keepNotice={!isNew || textTouched}
                fill={focusMode}
              />
            )}
            <div
              className={cn(
                "flex flex-col gap-3",
                focusMode
                  ? "h-full min-h-0 xlg:max-h-[40dvh] xsm:gap-2"
                  : "sticky top-[calc(var(--sticky-top)+6.5rem)] xlg:static",
              )}
            >
              {focusMode && (
                <div className="shrink-0 rounded-2xl border border-solid border-disable bg-surface p-2">
                  {controls}
                </div>
              )}
              {hasQuestions ? (
                <QuestionNavigator
                  fill={focusMode}
                  parts={parts}
                  partIndex={partIndex}
                  questionIndex={questionIndex}
                  onSelectPart={(index) => goTo(index, 0)}
                  onSelectQuestion={(index) => goTo(partIndex, index)}
                  onAddQuestion={mode === "form" ? addQuestion : undefined}
                  onAddPart={mode === "form" ? addPart : undefined}
                  onRenamePart={mode === "form" ? renamePart : undefined}
                  onDeletePart={mode === "form" ? deletePart : undefined}
                />
              ) : (
                <div
                  className={cn(
                    cardClass,
                    "flex flex-col items-center gap-2 px-5 py-8 text-center",
                  )}
                >
                  <FontAwesomeIcon
                    className="text-2xl text-text/25"
                    icon={faListCheck}
                  />
                  <p className="text-sm font-medium">Chưa có câu hỏi</p>
                  <p className="text-xs text-text/50 xsm:text-sm">
                    Gõ hoặc dán đề vào ô văn bản, danh sách câu hỏi sẽ hiện ở
                    đây để bạn kiểm tra.
                  </p>
                </div>
              )}
              {hasQuestions && issues > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const first = findFirstIssue(parts);
                    if (first) goTo(first.part, first.question);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border-none bg-[#f5a623]/10 px-3 py-2.5 text-left text-[#b7791f] hover:bg-[#f5a623]/15 dark:text-[#f5c26b]"
                >
                  <FontAwesomeIcon
                    className="text-xs"
                    icon={faTriangleExclamation}
                  />
                  <span className="text-xs font-medium xsm:text-sm">
                    {issues} câu chưa hoàn chỉnh – bấm để đến câu đầu tiên
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
