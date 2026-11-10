import type { PartQuestion, Question } from "@/types/exam";
import convertExampleToText from "@/utils/convertExampleToText";
import convertTextToExample from "@/utils/convertTextToExample";

/** Lý do câu hỏi chưa hợp lệ (undefined = hợp lệ). */
export const questionIssue = (q: Question): string | undefined => {
  if (!q.name.trim()) return "Chưa nhập nội dung câu hỏi";
  if (q.answers.length < 2) return "Cần ít nhất 2 đáp án";
  if (q.answers.some((a) => !a.option.trim())) return "Có đáp án đang để trống";
  if (!q.answers.some((a) => a.is_correct)) return "Chưa chọn đáp án đúng";
};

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

export const newQuestion = (): Question => ({
  name: "",
  answers: [
    { option: "", is_correct: true },
    { option: "", is_correct: false },
    { option: "", is_correct: false },
    { option: "", is_correct: false },
  ],
});

// Cú pháp văn bản mỗi câu / đáp án nằm trên một dòng → gộp xuống dòng thành dấu cách.
const oneLine = (value: string) => value.replace(/\s*\n\s*/g, " ").trim();

/** 1 câu → văn bản: dòng đầu là câu hỏi, mỗi dòng sau là 1 đáp án, `*` = đáp án đúng. */
export const questionToText = (q: Question) =>
  [
    oneLine(q.name),
    ...q.answers.map((a) => (a.is_correct ? "*" : "") + oneLine(a.option)),
  ].join("\n");

/** Văn bản → 1 câu (giữ ảnh của câu cũ). */
export const questionFromText = (
  text: string,
  previous: Question,
): Question => {
  const lines = text.split("\n").filter((line) => line.trim() !== "");
  return {
    ...(previous.img && { img: previous.img }),
    name: lines[0]?.trim() ?? "",
    answers: lines.slice(1).map((line) => {
      const value = line.trim();
      return {
        option: value.replace(/^\*\s*/, ""),
        is_correct: value.startsWith("*"),
      };
    }),
  };
};

/** Đề → văn bản (cùng cú pháp trang tạo đề). Ảnh câu hỏi không đưa vào văn bản. */
export const partsToText = (parts: PartQuestion[]) =>
  convertExampleToText(
    parts.map((part) => ({
      name: oneLine(part.name),
      questions: part.questions.map((q) => ({
        name: oneLine(q.name),
        answers: q.answers.map((a) => ({ ...a, option: oneLine(a.option) })),
      })),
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
        // Phần chỉ có tên mà chưa có câu → parser trả name undefined.
        const name = q.name ?? "";
        const old = previous[pi]?.questions[qi];
        return old?.img && oneLine(old.name) === name
          ? { name, answers: q.answers, img: old.img }
          : { name, answers: q.answers };
      }),
    }))
    .filter((part) => part.questions.length > 0);
