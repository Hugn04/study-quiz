import type { Question, QuestionResponse, QuestionType } from "@/types/exam";
import { questionType } from "@/utils/questionTypes";

/** Props chung của các khối trả lời theo dạng câu. */
export type AnswerProps = {
  question: Question;
  onSubmit: (response: QuestionResponse) => void;
};

/** Hướng dẫn ngắn cho người làm bài theo dạng câu. */
export const ANSWER_HINT: Record<QuestionType, string> = {
  single_choice: "Chọn 1 đáp án đúng.",
  multiple_choice: "Chọn tất cả đáp án đúng rồi bấm Trả lời.",
  true_false: "Chọn Đúng hoặc Sai.",
  fill_blank: "Nhập câu trả lời rồi bấm Trả lời (hoặc Enter).",
  ordering:
    "Kéo thả hoặc dùng nút mũi tên để sắp xếp đúng thứ tự, rồi bấm Trả lời.",
  matching: "Chọn vế phải tương ứng cho từng vế trái, rồi bấm Trả lời.",
};

/** Màu đúng / sai dùng chung (nền nhạt + viền đậm, đọc được ở cả 2 theme). */
export const CORRECT_CLASS =
  "border-emerald-500 bg-emerald-500/12 text-text hover:bg-emerald-500/12";
export const WRONG_CLASS =
  "border-rose-500 bg-rose-500/12 text-text hover:bg-rose-500/12";

export const identity = (n: number) => Array.from({ length: n }, (_, i) => i);

export const isAnswered = (q: Question) => q.correct !== undefined;

/** Bỏ thẻ HTML (dùng cho <option>, vốn không hiển thị được HTML). */
export const stripHtml = (value: string | number | null | undefined) =>
  String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const asArray = (response: QuestionResponse | undefined) =>
  Array.isArray(response) ? response : [];

/**
 * Câu trả lời của người làm dạng HTML (nội dung đề có thể chứa <img>);
 * chữ người làm tự gõ (điền đáp án) được escape. Rỗng = chưa trả lời.
 */
export function responseHtml(q: Question): string {
  const response = q.response;
  if (response === undefined || response === null) return "";
  const answers = q.answers;
  switch (questionType(q)) {
    case "multiple_choice":
      return asArray(response)
        .map((i) => answers[i]?.option ?? "")
        .join("; ");
    case "fill_blank":
      return typeof response === "string" ? escapeHtml(response) : "";
    case "ordering":
      return asArray(response)
        .map((j, i) => `${i + 1}. ${answers[j]?.option ?? ""}`)
        .join("  →  ");
    case "matching": {
      const pairs = asArray(response);
      return answers
        .map((a, i) => {
          const j = pairs[i] ?? -1;
          const right = j >= 0 ? (answers[j]?.meta?.match ?? "") : "?";
          return `${a.option} = ${right}`;
        })
        .join("; ");
    }
    default:
      return typeof response === "number"
        ? (answers[response]?.option ?? "")
        : "";
  }
}
