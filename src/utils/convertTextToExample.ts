import type { Answer, PartQuestion, Question } from "@/types/exam";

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

const convertTextToExample = (text: string): PartQuestion[] => {
  const objExample = splitPart(text);
  const result = objExample.reduce((total: PartQuestion[], stringExample) => {
    //console.log(index, 'example', objExample);
    let namePart = "";
    const example = stringExample
      .split(/(\n{2,})/)
      .filter((dong) => dong.trim() !== "");
    const questions = example.reduce((total: Question[], value, index) => {
      const arrExample = value.split("\n").filter((dong) => dong.trim() !== "");
      //console.log(index, arrExample);
      if (index === 0) {
        namePart =
          arrExample[0][0] === "'"
            ? arrExample.splice(0, 1)[0].replace("'", "")
            : "Phần 1";
      }
      const nameQuestion = arrExample.splice(0, 1)[0];

      const answers = arrExample.reduce((total: Answer[], value) => {
        const answer = value.replace("*", "");
        total.push({ option: answer, is_correct: value[0] === "*" });
        return total;
      }, []);
      total.push({ name: nameQuestion, answers: answers });
      return total;
    }, []);

    total.push({ name: namePart, questions: questions });
    return total;
  }, []);
  return result;
};

/** Mẫu đề dạng văn bản (dùng cho hướng dẫn ở trang tạo / sửa đề). */
export const EXAM_TEXT_TEMPLATE =
  "'Phần 1\nCâu 1:\n*Đáp án A\nĐáp án B\nĐáp án C\n\nCâu 2:\nĐáp án A\n*Đáp án B\nĐáp án C\n\nCâu 3:\nĐáp án A\n*Đáp án B\nĐáp án C\n\n'Phần 2\nCâu 1:\n*Đáp án A\nĐáp án B\nĐáp án C\n\nCâu 2:\n*Đáp án A\nĐáp án B\nĐáp án C\n\n";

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
