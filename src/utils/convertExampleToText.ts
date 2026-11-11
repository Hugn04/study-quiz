import type { PartQuestion } from "@/types/exam";

import { questionToLines } from "./questionTypes";

/** Ảnh câu hỏi lưu đường dẫn tương đối trên S3 của PESTHUBT. */
const IMAGE_HOST = "https://pesthubt.s3-ap-southeast-1.amazonaws.com";

/**
 * Đề → văn bản (cú pháp của `convertTextToExample`, gồm thẻ dạng câu và "Giải thích:").
 *
 * @param charEnd ký tự xuống dòng ("\n" cho ô soạn thảo, "<br>" khi render HTML)
 * @param num     chỉ lấy `num` câu đầu (của phần đầu tiên); null = toàn bộ
 */
const convertExampleToText = (
  partQuestions: PartQuestion[],
  charEnd: string = "\n",
  num: number | null = null,
) => {
  let result = "";
  partQuestions.some((part) => {
    result += "'" + part.name + charEnd;
    part.questions.some((question, index) => {
      const image = question.img?.[0]?.url
        ? `<img src="${IMAGE_HOST}/${question.img[0].url.replace(/^\/+/, "")}" alt="">`
        : "";
      const lines = questionToLines(question, question.name + image);
      result += (index === 0 ? "" : charEnd) + lines.join(charEnd) + charEnd;
      return num !== null && index > num - 2;
    });
    return !!num;
  });
  return result;
};

export default convertExampleToText;
