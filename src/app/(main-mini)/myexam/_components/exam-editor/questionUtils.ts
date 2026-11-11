import type { PartQuestion, Question } from "@/types/exam";
import convertExampleToText from "@/utils/convertExampleToText";
import convertTextToExample from "@/utils/convertTextToExample";
import {
  oneLine,
  parseQuestionLines,
  questionIssue,
  questionToLines,
} from "@/utils/questionTypes";

/* Tiện ích của trang soạn đề. Logic theo dạng câu nằm ở `@/utils/questionTypes`. */

export {
  changeQuestionType,
  newQuestion,
  questionIssue,
  QUESTION_TYPES,
  questionType,
  typeInfo,
} from "@/utils/questionTypes";

/** Vị trí câu chưa hợp lệ đầu tiên (hoặc null). */
export const findFirstIssue = (parts: PartQuestion[]) => {
  for (let part = 0; part < parts.length; part++) {
    const questions = parts[part].questions;
    for (let question = 0; question < questions.length; question++) {
      const issue = questionIssue(questions[question]);
      if (issue) return { part, question, issue };
    }
  }
  return null;
};

export const countIssues = (parts: PartQuestion[]) =>
  parts.reduce(
    (total, part) =>
      total + part.questions.filter((q) => questionIssue(q)).length,
    0,
  );

export const answerLabel = (index: number) => String.fromCharCode(65 + index);

/** Giữ các trường không biểu diễn được bằng văn bản (id, ảnh) từ câu cũ. */
const carryOver = (next: Question, previous?: Question): Question => ({
  ...next,
  ...(previous?.id !== undefined && { id: previous.id }),
  ...(previous?.img && { img: previous.img }),
});

/**
 * 1 câu → văn bản: [thẻ dạng câu] (tùy chọn), dòng câu hỏi, các dòng đáp án,
 * "Giải thích: ..." (tùy chọn). Xem `parseQuestionLines`.
 */
export const questionToText = (q: Question) => questionToLines(q).join("\n");

/** Văn bản → 1 câu (giữ ảnh của câu cũ). */
export const questionFromText = (text: string, previous: Question): Question =>
  carryOver(parseQuestionLines(text.split("\n")), previous);

/** Đề → văn bản (cùng cú pháp trang tạo đề). Ảnh câu hỏi không đưa vào văn bản. */
export const partsToText = (parts: PartQuestion[]) =>
  convertExampleToText(
    parts.map((part) => ({
      name: oneLine(part.name),
      questions: part.questions.map((q) => {
        const copy: Question = { ...q, name: oneLine(q.name) };
        delete copy.img;
        return copy;
      }),
    })),
  ).trim();

/**
 * Văn bản → đề. `previous` để giữ lại ảnh (`img`) của câu hỏi cũ khi vị trí
 * và nội dung câu không đổi (văn bản không biểu diễn được ảnh).
 */
export const partsFromText = (
  text: string,
  previous: PartQuestion[],
): PartQuestion[] =>
  convertTextToExample(text)
    .map((part, pi) => ({
      name: part.name || `Phần ${pi + 1}`,
      questions: part.questions.map((q, qi) => {
        const old = previous[pi]?.questions[qi];
        return old && oneLine(old.name) === q.name ? carryOver(q, old) : q;
      }),
    }))
    .filter((part) => part.questions.length > 0);
