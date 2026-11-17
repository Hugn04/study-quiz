import { createElement, type HTMLAttributes } from "react";

import { looksLikeHtml, sanitizeHtml } from "@/lib/sanitizeHtml";
import { cn } from "@/lib/utils";

type SafeHtmlProps = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "dangerouslySetInnerHTML"
> & {
  /** HTML do người dùng nhập (câu hỏi, đáp án...) — luôn được làm sạch trước khi render. */
  html: string | null | undefined;
  as?: "div" | "span" | "p" | "dd" | "label";
};

/**
 * Render HTML người dùng nhập một cách AN TOÀN (đã lọc XSS bằng sanitizeHtml).
 * Chữ thường (không có thẻ khối) giữ xuống dòng bằng whitespace-pre-line.
 */
export default function SafeHtml({
  html,
  as = "div",
  className,
  ...rest
}: SafeHtmlProps) {
  return createElement(as, {
    ...rest,
    className: cn(!looksLikeHtml(html) && "whitespace-pre-line", className),
    dangerouslySetInnerHTML: { __html: sanitizeHtml(html) },
  });
}
