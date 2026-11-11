import type { PartQuestion, Question } from "@/types/exam";

import { parseQuestionLines } from "./questionTypes";

export const splitPart = (text: string): string[] => {
  const delimiter = "\n'";
  const regex = new RegExp(`(${delimiter})`);

  const result = text.split(regex).filter(Boolean);
  const finalResult = result
    .map((item, index) => {
      if (index > 0 && item !== delimiter) {
        return "'" + item;
      }
      return item;
    })
    .filter((item) => item !== delimiter);

  return finalResult;
};

/**
 * Văn bản → đề. Phần bắt đầu bằng dòng `'Tên phần`, các câu cách nhau ≥ 1 dòng trống.
 * Cú pháp từng câu (thẻ dạng câu, đáp án, giải thích): xem `parseQuestionLines`.
 */
const convertTextToExample = (text: string): PartQuestion[] =>
  splitPart(text).map((stringExample) => {
    let namePart = "";
    const blocks = stringExample
      .split(/(\n{2,})/)
      .filter((dong) => dong.trim() !== "");
    const questions: Question[] = blocks.map((value, index) => {
      const lines = value.split("\n").filter((dong) => dong.trim() !== "");
      if (index === 0) {
        namePart =
          lines[0]?.[0] === "'"
            ? lines.splice(0, 1)[0].replace("'", "")
            : "Phần 1";
      }
      return parseQuestionLines(lines);
    });
    return { name: namePart, questions };
  });

/** Mẫu đề dạng văn bản (dùng cho hướng dẫn ở trang tạo / sửa đề). */
export const EXAM_TEXT_TEMPLATE = [
  "'Phần 1: Trắc nghiệm",
  "Câu 1: Câu một đáp án (không cần thẻ), thêm * trước đáp án đúng",
  "*Đáp án A",
  "Đáp án B",
  "Đáp án C",
  "",
  "[multiple, 2 points]",
  "Câu 2: Chọn tất cả số chẵn",
  "*2",
  "3",
  "*4",
  "Giải thích: Số chẵn chia hết cho 2.",
  "",
  "[true-false]",
  "Câu 3: Trái Đất quay quanh Mặt Trời",
  "*Đúng",
  "Sai",
  "",
  "'Phần 2: Tự luận ngắn",
  "[fill]",
  "Câu 1: Thủ đô của Việt Nam là?",
  "Hà Nội",
  "Ha Noi",
  "",
  "[ordering]",
  "Câu 2: Sắp xếp theo thứ tự tăng dần (ghi đúng thứ tự)",
  "1",
  "2",
  "3",
  "",
  "[matching]",
  "Câu 3: Ghép nước với thủ đô",
  "Việt Nam = Hà Nội",
  "Nhật Bản = Tokyo",
  "Pháp = Paris",
  "",
].join("\n");

/** Vị trí con trỏ trong văn bản → đang ở phần / câu nào. */
export function getPartAndQuestion(text: string, caretPos: number) {
  const textParts = splitPart(text);
  let accPos = 0;

  for (let p = 0; p < textParts.length; p++) {
    const partText = textParts[p];
    const partStart = accPos;
    const partEnd = accPos + partText.length;

    if (caretPos >= partStart && caretPos <= partEnd) {
      // tìm question trong part này
      const questions = partText
        .split(/(\n{2,})/)
        .filter((d) => d.trim() !== "");
      let qAcc = partStart;

      for (let q = 0; q < questions.length; q++) {
        const qText = questions[q];
        const qStart = qAcc;
        const qEnd = qAcc + qText.length;
        if (caretPos >= qStart && caretPos <= qEnd) {
          return { part: p, question: q };
        }
        qAcc += qText.length + 2; // \n\n
      }
      return { part: p, question: 0 };
    }
    accPos += partText.length + 1; // \n giữa các part
  }
  return { part: 0, question: 0 };
}

/** Ngược lại: vị trí ký tự bắt đầu câu `question` của phần `part`. */
export function getQuestionOffset(
  text: string,
  part: number,
  question: number,
) {
  const textParts = splitPart(text);
  let pos = 0;
  for (let i = 0; i < part && i < textParts.length; i++) {
    pos += textParts[i].length + 1; // \n giữa các part
  }
  const questions = (textParts[part] ?? "")
    .split(/(\n{2,})/)
    .filter((d) => d.trim() !== "");
  for (let i = 0; i < question && i < questions.length; i++) {
    pos += questions[i].length + 2; // \n\n
  }
  return pos;
}

export default convertTextToExample;
