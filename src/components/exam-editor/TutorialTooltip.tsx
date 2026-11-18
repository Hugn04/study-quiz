"use client";

import { BookOpenText, Copy, FileText, HelpCircle } from "lucide-react";

import {
  TooltipContent,
  TooltipRoot,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import copyTextToClipboard from "@/utils/copyTextToClipboard";

import { QUESTION_TYPES } from "./questionUtils";

interface TutorialTooltipProps {
  template: string;
  onUseTemplate: () => void;
}

/** Các bước cơ bản: mã cú pháp + giải thích. */
const STEPS: { code: string; title: string; text: string }[] = [
  { code: "'Tên phần", title: "Chia phần", text: "Dòng bắt đầu bằng dấu '" },
  {
    code: "Câu 1: …",
    title: "Câu hỏi",
    text: "Dòng đầu của mỗi khối; các câu cách nhau 1 dòng trống",
  },
  {
    code: "*Đáp án",
    title: "Đáp án",
    text: "Các dòng ngay dưới câu hỏi, dấu * trước đáp án đúng",
  },
  {
    code: "Giải thích: …",
    title: "Giải thích",
    text: "Dòng cuối câu (không bắt buộc)",
  },
];

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md border border-solid border-disable bg-theme px-1.5 py-0.5 font-mono text-xs font-semibold whitespace-nowrap text-primary">
      {children}
    </code>
  );
}

/** Dấu "?" cạnh tiêu đề ô soạn: rê chuột → khung hướng dẫn cú pháp + đề mẫu. */
export default function TutorialTooltip({
  template,
  onUseTemplate,
}: TutorialTooltipProps) {
  return (
    <TooltipRoot delayDuration={80}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Hướng dẫn cú pháp"
          className="ml-1.5 flex h-6 w-6 cursor-help items-center justify-center rounded-full text-text/40 transition-colors hover:bg-primary/10 hover:text-primary data-[state=delayed-open]:bg-primary/10 data-[state=delayed-open]:text-primary data-[state=instant-open]:bg-primary/10 data-[state=instant-open]:text-primary"
        >
          <HelpCircle className="size-[1.125rem]" />
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        align="start"
        sideOffset={8}
        collisionPadding={12}
        arrow={false}
        className="w-[30rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-solid border-disable bg-surface p-0 text-text shadow-[0_1rem_2.5rem_-1rem_rgb(15_23_42/0.25)] dark:shadow-[0_1rem_2.5rem_-0.75rem_rgb(0_0_0/0.6)]"
      >
        <div className="flex max-h-[min(36rem,var(--radix-tooltip-content-available-height))] flex-col">
          {/* Đầu khung */}
          <div className="flex items-center gap-3 border-b border-solid border-disable px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpenText className="size-[1.125rem]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Cách soạn đề bằng văn bản</p>
              <p className="text-xs text-text/55">
                Gõ theo cú pháp dưới đây, danh sách câu hỏi tự hiện bên phải.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-4">
            {/* Các bước cơ bản */}
            <ol className="flex flex-col gap-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-theme text-[0.6875rem] font-semibold text-text/60">
                    {i + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[0.8125rem] font-semibold">
                        {step.title}
                      </span>
                      <Code>{step.code}</Code>
                    </div>
                    <span className="text-[0.8125rem] leading-snug text-text/65">
                      {step.text}
                    </span>
                  </div>
                </li>
              ))}
            </ol>

            {/* Dạng câu */}
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium tracking-wide text-text/50 uppercase">
                Dạng câu khác — ghi thẻ ở dòng ngay trên câu hỏi
              </p>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 rounded-xl bg-theme/60 p-3">
                {QUESTION_TYPES.filter((t) => t.type !== "single_choice").map(
                  (t) => (
                    <div key={t.type} className="contents">
                      <dt className="pt-px">
                        <Code>[{t.tag}]</Code>
                      </dt>
                      <dd className="text-[0.8125rem] leading-snug text-text/70">
                        <b className="text-[0.8125rem] font-semibold text-text">
                          {t.label}
                        </b>{" "}
                        — {t.hint}
                      </dd>
                    </div>
                  ),
                )}
              </dl>
              <ul className="flex flex-col gap-1.5 text-[0.8125rem] leading-relaxed text-text/65">
                <li className="text-[0.8125rem]">
                  Không ghi thẻ = câu một đáp án.
                </li>
                <li className="text-[0.8125rem]">
                  Đổi điểm: <Code>[multiple, 2 points]</Code>
                </li>
                <li className="text-[0.8125rem]">
                  Phân biệt chữ hoa / thường khi điền:{" "}
                  <Code>[fill, case-sensitive]</Code>
                </li>
              </ul>
            </div>
          </div>

          {/* Chân khung: dùng đề mẫu */}
          <div className="flex items-center justify-end gap-2 border-t border-solid border-disable bg-theme/40 px-5 py-3">
            <button
              type="button"
              onClick={() => copyTextToClipboard(template)}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-disable bg-surface px-3 text-sm font-medium text-text/80 transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Copy className="size-3.5" />
              Sao chép mẫu
            </button>
            <button
              type="button"
              onClick={onUseTemplate}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <FileText className="size-3.5" />
              Dùng đề mẫu
            </button>
          </div>
        </div>
      </TooltipContent>
    </TooltipRoot>
  );
}
