"use client";

import { faFileWord } from "@fortawesome/free-regular-svg-icons";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type ReactNode,
  type Ref,
} from "react";
import { toast } from "react-toastify";

import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import {
  EXAM_TEXT_TEMPLATE,
  getPartAndQuestion,
  getQuestionOffset,
} from "@/utils/convertTextToExample";

import TutorialTooltip from "./TutorialTooltip";

/** Toạ độ dọc (px, tính từ đầu nội dung) của vị trí `pos` — đo bằng div ẩn cùng style
 * để tính đúng cả dòng bị xuống dòng tự động. */
function caretTop(el: HTMLTextAreaElement, pos: number) {
  const style = getComputedStyle(el);
  const mirror = document.createElement("div");
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    boxSizing: style.boxSizing,
    width: `${el.clientWidth}px`,
    padding: style.padding,
    font: style.font,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
  });
  mirror.textContent = el.value.slice(0, pos);
  const marker = document.createElement("span");
  marker.textContent = ".";
  mirror.appendChild(marker);
  document.body.appendChild(mirror);
  const top = marker.offsetTop;
  mirror.remove();
  return top;
}

export interface TextEditorRef {
  /** Đưa con trỏ tới đầu câu `question` của phần `part` và cuộn tới đó. */
  focusQuestion: (part: number, question: number) => void;
}

/** Soạn cả đề bằng văn bản (cùng cú pháp với trang tạo đề). */
export default function TextEditor({
  value,
  onChange,
  onCaretQuestion,
  extraActions,
  keepNotice = true,
  fill = false,
  ref,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Con trỏ đang nằm trong câu nào → đồng bộ với bảng câu hỏi. */
  onCaretQuestion: (part: number, question: number) => void;
  /** Nút thêm cạnh "Nhập từ file Word". */
  extraActions?: ReactNode;
  /** Ô trống → nhắc rằng câu hỏi cũ vẫn được giữ (chỉ đúng khi sửa đề). */
  keepNotice?: boolean;
  /** Toàn màn hình → cao hết khung, chỉ textarea tự cuộn. */
  fill?: boolean;
  ref?: Ref<TextEditorRef>;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { popupWarning } = useGlobalContext();

  useImperativeHandle(ref, () => ({
    focusQuestion(part, question) {
      const el = textareaRef.current;
      if (!el) return;
      const pos = getQuestionOffset(el.value, part, question);
      // focus / setSelectionRange đều tự cuộn tức thì → giữ vị trí cũ rồi mới cuộn mượt.
      const prevScroll = el.scrollTop;
      el.focus({ preventScroll: true });
      el.setSelectionRange(pos, pos);
      el.scrollTop = prevScroll;
      el.scrollTo({
        top: Math.max(0, caretTop(el, pos) - 16),
        behavior: "smooth",
      });
    },
  }));

  const syncCaret = () => {
    const el = textareaRef.current;
    if (!el) return;
    const { part, question } = getPartAndQuestion(el.value, el.selectionStart);
    onCaretQuestion(part, question);
  };

  const replaceText = (text: string, what: string) => {
    if (!value.trim()) return onChange(text);
    popupWarning({
      message: `${what} sẽ thay thế toàn bộ câu hỏi hiện tại. Tiếp tục?`,
      accecptM: "Thay thế",
      accecpt: () => onChange(text),
    });
  };

  const handleWordFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // chọn lại cùng file vẫn nhận
    if (!file) return;
    try {
      // Lazy load: package `mammoth` có field "browser" → bundler tự lấy bản trình duyệt.
      const mammoth = (await import("mammoth")).default;
      const result = await mammoth.extractRawText({
        arrayBuffer: await file.arrayBuffer(),
      });
      replaceText(
        result.value.replace(/\n\n/g, "\n").trim(),
        "Nội dung file Word",
      );
    } catch (error) {
      console.error(error);
      toast.error("Không đọc được file Word");
    }
  };

  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-solid border-disable bg-surface",
        fill && "h-full min-h-0",
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-solid border-disable px-5 py-3">
        <div className="flex items-center">
          <h2 className="text-base font-semibold">Soạn bằng văn bản</h2>
          <TutorialTooltip
            template={EXAM_TEXT_TEMPLATE}
            onUseTemplate={() => replaceText(EXAM_TEXT_TEMPLATE, "Đề mẫu")}
          />
        </div>
        <div className="flex items-center gap-2">
          {extraActions}
          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-solid border-disable px-3 text-text transition-colors hover:bg-theme">
            <input
              className="hidden"
              type="file"
              accept=".doc,.docx"
              onChange={handleWordFile}
            />
            <FontAwesomeIcon
              className="text-sm text-[#2b579a]"
              icon={faFileWord}
            />
            <span className="text-sm font-medium">Nhập từ file Word</span>
          </label>
        </div>
      </header>

      <div className={cn("flex flex-col gap-3 p-5", fill && "min-h-0 flex-1")}>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={syncCaret}
          onKeyUp={syncCaret}
          spellCheck={false}
          placeholder={EXAM_TEXT_TEMPLATE}
          className={cn(
            "w-full resize-y rounded-lg border border-solid border-disable bg-surface px-4 py-3 font-mono text-sm leading-6 text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/30 focus:border-primary focus:ring-3 focus:ring-primary/15",
            fill
              ? "min-h-0 flex-1 resize-none overscroll-contain"
              : "h-[32rem]",
          )}
        />
        <ul
          className={cn(
            "flex shrink-0 flex-col gap-1 rounded-lg bg-theme px-4 py-3",
            fill && "xlg:hidden",
          )}
        >
          <li className="text-xs text-text/70">
            <code className="text-xs font-semibold">&apos;Tên phần</code> – bắt
            đầu một phần mới
          </li>
          <li className="text-xs text-text/70">
            Dòng đầu mỗi khối là câu hỏi, các dòng sau là đáp án; thêm{" "}
            <code className="text-xs font-semibold">*</code> trước đáp án đúng
          </li>
          <li className="text-xs text-text/70">
            Các câu hỏi cách nhau bằng <b className="text-xs">một dòng trống</b>
          </li>
          <li className="text-xs text-text/70">
            Dạng câu: thẻ ngay trên câu hỏi –{" "}
            <code className="text-xs font-semibold">[multiple]</code>,{" "}
            <code className="text-xs font-semibold">[true-false]</code>,{" "}
            <code className="text-xs font-semibold">[fill]</code> (mỗi dòng 1
            đáp án chấp nhận),{" "}
            <code className="text-xs font-semibold">[ordering]</code> (ghi đúng
            thứ tự), <code className="text-xs font-semibold">[matching]</code> (
            <code className="text-xs font-semibold">trái = phải</code>); thêm{" "}
            <code className="text-xs font-semibold">2 points</code> vào thẻ để
            đổi điểm
          </li>
          <li className="text-xs text-text/70">
            <code className="text-xs font-semibold">Giải thích: ...</code> –
            dòng giải thích ở cuối câu (tùy chọn)
          </li>
        </ul>
        {keepNotice && !value.trim() && (
          <div className="flex items-center gap-2 rounded-lg bg-[#f5a623]/10 px-3 py-2 text-[#b7791f] dark:text-[#f5c26b]">
            <FontAwesomeIcon className="text-xs" icon={faTriangleExclamation} />
            <span className="text-xs font-medium">
              Đề đang trống – nội dung câu hỏi sẽ giữ như cũ cho tới khi bạn
              nhập lại.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
