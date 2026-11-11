import type {
  Answer,
  PartQuestion,
  Question,
  QuestionResponse,
  QuestionType,
} from "@/types/exam";

/*
 * Lõi xử lý các DẠNG CÂU HỎI ở client (khớp backend app/QuestionTypes):
 *   - metadata từng dạng (tên, cách lưu đáp án)
 *   - cú pháp văn bản: đọc / ghi 1 câu (thẻ [..], đáp án, "Giải thích:")
 *   - kiểm tra lỗi khi soạn, chấm điểm khi làm bài, xáo trộn đề
 *
 * Cách lưu `answers` theo dạng:
 *   single_choice / multiple_choice / true_false : các lựa chọn, is_correct = đáp án đúng
 *   fill_blank : mỗi option là 1 đáp án được chấp nhận (is_correct luôn true)
 *   ordering   : các mục theo THỨ TỰ ĐÚNG (client xáo trộn khi làm bài)
 *   matching   : option = vế trái, meta.match = vế phải đúng
 */

export const DEFAULT_TYPE: QuestionType = "single_choice";

export interface QuestionTypeInfo {
  type: QuestionType;
  /** Tên hiển thị. */
  label: string;
  /** Thẻ (tiếng Anh) ghi trong văn bản, vd `[multiple]` (dạng mặc định không cần thẻ). */
  tag: string;
  /** Mô tả ngắn cho người soạn. */
  hint: string;
}

export const QUESTION_TYPES: QuestionTypeInfo[] = [
  {
    type: "single_choice",
    label: "Một đáp án",
    tag: "single",
    hint: "Chọn 1 đáp án đúng. Thêm * trước đáp án đúng.",
  },
  {
    type: "multiple_choice",
    label: "Nhiều đáp án",
    tag: "multiple",
    hint: "Chọn tất cả đáp án đúng. Thêm * trước mỗi đáp án đúng.",
  },
  {
    type: "true_false",
    label: "Đúng / Sai",
    tag: "true-false",
    hint: "2 lựa chọn Đúng / Sai, thêm * trước lựa chọn đúng.",
  },
  {
    type: "fill_blank",
    label: "Điền đáp án",
    tag: "fill",
    hint: "Người làm tự gõ câu trả lời. Mỗi dòng là 1 đáp án được chấp nhận.",
  },
  {
    type: "ordering",
    label: "Sắp xếp",
    tag: "ordering",
    hint: "Ghi các mục theo thứ tự ĐÚNG, khi làm bài sẽ bị xáo trộn.",
  },
  {
    type: "matching",
    label: "Ghép cặp",
    tag: "matching",
    hint: "Mỗi dòng 1 cặp: vế trái = vế phải.",
  },
];

export const typeInfo = (type?: QuestionType | null): QuestionTypeInfo =>
  QUESTION_TYPES.find((t) => t.type === (type ?? DEFAULT_TYPE)) ??
  QUESTION_TYPES[0];

export const questionType = (q: Pick<Question, "type">): QuestionType =>
  q.type ?? DEFAULT_TYPE;

/** Dạng chọn đáp án (có * đúng/sai), xáo trộn đáp án được. */
export const isChoiceType = (type: QuestionType) =>
  type === "single_choice" ||
  type === "multiple_choice" ||
  type === "true_false";

export const questionPoints = (q: Pick<Question, "points">) =>
  q.points && q.points > 0 ? Number(q.points) : 1;

export const totalPoints = (parts: PartQuestion[]) =>
  parts.reduce(
    (sum, part) =>
      sum + part.questions.reduce((s, q) => s + questionPoints(q), 0),
    0,
  );

/* ------------------------------------------------------------------ */
/* Cú pháp văn bản                                                     */
/* ------------------------------------------------------------------ */

/** Bỏ dấu tiếng Việt + chữ thường + gộp khoảng trắng (để so khớp thẻ). */
export const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/**
 * Tên thẻ → dạng câu. Thẻ chuẩn là tiếng Anh (`QUESTION_TYPES[].tag`); vẫn đọc được
 * thẻ tiếng Việt cũ để văn bản đã soạn trước đây không bị hỏng.
 */
const TYPE_ALIASES: Record<string, QuestionType> = {
  "single choice": "single_choice",
  "multiple choice": "multiple_choice",
  "true-false": "true_false",
  "true/false": "true_false",
  "fill blank": "fill_blank",
  "fill-blank": "fill_blank",
  "fill in": "fill_blank",
  order: "ordering",
  match: "matching",
  // Thẻ tiếng Việt (cũ)
  "mot dap an": "single_choice",
  "1 dap an": "single_choice",
  "trac nghiem": "single_choice",
  single: "single_choice",
  single_choice: "single_choice",
  "nhieu dap an": "multiple_choice",
  "chon nhieu": "multiple_choice",
  multiple: "multiple_choice",
  multiple_choice: "multiple_choice",
  "dung sai": "true_false",
  "dung/sai": "true_false",
  "dung - sai": "true_false",
  "true false": "true_false",
  true_false: "true_false",
  dien: "fill_blank",
  "dien dap an": "fill_blank",
  "dien tu": "fill_blank",
  "tra loi ngan": "fill_blank",
  fill: "fill_blank",
  fill_blank: "fill_blank",
  "sap xep": "ordering",
  "thu tu": "ordering",
  ordering: "ordering",
  "ghep cap": "matching",
  "ghep noi": "matching",
  matching: "matching",
};

const CASE_SENSITIVE_ALIASES = [
  "case-sensitive",
  "case sensitive",
  "case_sensitive",
  "phan biet hoa thuong",
];

/** Thẻ điểm: "2 points", "1.5 pts", "0,5 point" (và "2 điểm" kiểu cũ). */
const POINTS_RE = /^(\d+(?:[.,]\d+)?)\s*(points?|pts?|diem|d)$/;

interface ParsedTag {
  type?: QuestionType;
  points?: number;
  caseSensitive?: boolean;
}

/**
 * Dòng thẻ `[multiple, 2 points]` ngay trên câu hỏi. Chỉ coi là thẻ khi MỌI mục
 * trong ngoặc đều hiểu được → câu hỏi bình thường bắt đầu bằng "[" không bị đọc nhầm.
 */
export function parseTagLine(line: string): ParsedTag | null {
  const match = line.trim().match(/^\[(.+)\]$/);
  if (!match) return null;
  const tag: ParsedTag = {};
  // Tách theo `,` `;` `|` — trừ dấu phẩy thập phân giữa 2 chữ số ("1,5 points").
  for (const raw of match[1].split(/;|\||(?<!\d),|,(?!\d)/)) {
    const token = normalizeText(raw);
    if (!token) continue;
    if (TYPE_ALIASES[token]) {
      tag.type = TYPE_ALIASES[token];
      continue;
    }
    const points = token.match(POINTS_RE);
    if (points) {
      tag.points = Number(points[1].replace(",", "."));
      continue;
    }
    if (CASE_SENSITIVE_ALIASES.includes(token)) {
      tag.caseSensitive = true;
      continue;
    }
    return null;
  }
  return tag;
}

const EXPLANATION_RE = /^(gi[aả]i th[ií]ch|l[oờ]i gi[aả]i|explanation)\s*:\s*/i;

/** Tách `vế trái = vế phải` (ghép cặp). */
const splitPair = (line: string) => {
  const index = line.indexOf("=");
  if (index < 0) return { left: line.trim(), right: "" };
  return {
    left: line.slice(0, index).trim(),
    right: line.slice(index + 1).trim(),
  };
};

/**
 * Các dòng của 1 câu → câu hỏi. Cú pháp:
 *   [thẻ]            (tùy chọn) dạng câu, điểm, tùy chọn
 *   Nội dung câu hỏi
 *   ...đáp án...      (cách ghi theo dạng, xem QUESTION_TYPES.hint)
 *   Giải thích: ...   (tùy chọn)
 */
export function parseQuestionLines(input: string[]): Question {
  const lines = input.map((l) => l.trim()).filter(Boolean);
  let index = 0;
  const tag = lines[0] ? parseTagLine(lines[0]) : null;
  if (tag) index++;

  const type = tag?.type ?? DEFAULT_TYPE;
  const name = lines[index++] ?? "";
  const explanation: string[] = [];
  const answers: Answer[] = [];

  for (const line of lines.slice(index)) {
    if (EXPLANATION_RE.test(line)) {
      explanation.push(line.replace(EXPLANATION_RE, ""));
      continue;
    }
    const starred = line.startsWith("*");
    const value = line.replace(/^\*\s*/, "");
    if (type === "matching") {
      const { left, right } = splitPair(value);
      answers.push({ option: left, is_correct: true, meta: { match: right } });
    } else if (isChoiceType(type)) {
      answers.push({ option: value, is_correct: starred });
    } else {
      answers.push({ option: value, is_correct: true });
    }
  }

  const question: Question = { name, answers };
  if (type !== DEFAULT_TYPE) question.type = type;
  if (tag?.points && tag.points !== 1) question.points = tag.points;
  if (tag?.caseSensitive) question.settings = { case_sensitive: true };
  if (explanation.length) question.explanation = explanation.join(" ");
  return question;
}

/** Gộp xuống dòng thành dấu cách (cú pháp văn bản: mỗi mục 1 dòng). */
export const oneLine = (value: unknown) =>
  text(value)
    .replace(/\s*\n\s*/g, " ")
    .trim();

/**
 * Ép về chuỗi: phòng dữ liệu cũ / API trả nội dung dạng số (vd đáp án 2 thay vì "2").
 */
export function text(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

/** Dòng thẻ của câu (rỗng nếu là câu một đáp án, 1 điểm, không tùy chọn). */
export function tagLine(q: Question): string {
  const type = questionType(q);
  const tags: string[] = [];
  if (type !== DEFAULT_TYPE) tags.push(typeInfo(type).tag);
  const points = questionPoints(q);
  if (points !== 1) tags.push(`${points} points`);
  if (q.settings?.case_sensitive) tags.push("case-sensitive");
  return tags.length ? `[${tags.join(", ")}]` : "";
}

/** Dòng đáp án theo dạng câu. */
export function answerLines(q: Question): string[] {
  const type = questionType(q);
  return q.answers.map((a) => {
    const option = oneLine(a.option);
    if (type === "matching") return `${option} = ${oneLine(a.meta?.match)}`;
    if (isChoiceType(type)) return (a.is_correct ? "*" : "") + option;
    return option;
  });
}

/** Câu hỏi → các dòng văn bản (ngược với parseQuestionLines). */
export function questionToLines(q: Question, name = oneLine(q.name)): string[] {
  const lines: string[] = [];
  const tag = tagLine(q);
  if (tag) lines.push(tag);
  lines.push(name);
  lines.push(...answerLines(q));
  if (q.explanation?.trim())
    lines.push(`Giải thích: ${oneLine(q.explanation)}`);
  return lines;
}

/* ------------------------------------------------------------------ */
/* Soạn đề: câu mới, kiểm tra lỗi                                      */
/* ------------------------------------------------------------------ */

/** Câu mới theo dạng (đáp án mẫu để người soạn điền). */
export function newQuestion(type: QuestionType = DEFAULT_TYPE): Question {
  const base = type === DEFAULT_TYPE ? {} : { type };
  switch (type) {
    case "true_false":
      return {
        ...base,
        name: "",
        answers: [
          { option: "Đúng", is_correct: true },
          { option: "Sai", is_correct: false },
        ],
      };
    case "fill_blank":
      return { ...base, name: "", answers: [{ option: "", is_correct: true }] };
    case "ordering":
      return {
        ...base,
        name: "",
        answers: [0, 1, 2].map(() => ({ option: "", is_correct: true })),
      };
    case "matching":
      return {
        ...base,
        name: "",
        answers: [0, 1, 2].map(() => ({
          option: "",
          is_correct: true,
          meta: { match: "" },
        })),
      };
    default:
      return {
        ...base,
        name: "",
        answers: [0, 1, 2, 3].map((i) => ({ option: "", is_correct: i === 0 })),
      };
  }
}

/**
 * Đổi dạng câu, giữ nội dung + chữ đáp án nhiều nhất có thể.
 * (vd một đáp án → nhiều đáp án giữ nguyên lựa chọn và đáp án đúng.)
 */
export function changeQuestionType(q: Question, type: QuestionType): Question {
  if (questionType(q) === type) return q;
  const keep = {
    name: q.name,
    ...(q.img && { img: q.img }),
    ...(q.explanation && { explanation: q.explanation }),
    ...(q.points && q.points !== 1 && { points: q.points }),
    ...(type !== DEFAULT_TYPE && { type }),
  };
  const options = q.answers.map((a) => a.option);
  const fresh = newQuestion(type);

  switch (type) {
    case "true_false":
      return { ...keep, answers: fresh.answers };
    case "fill_blank": {
      const correct = q.answers
        .filter((a) => a.is_correct)
        .map((a) => a.option);
      const list = (correct.length ? correct : options).filter((o) => o.trim());
      return {
        ...keep,
        answers: (list.length ? list : [""]).map((option) => ({
          option,
          is_correct: true,
        })),
      };
    }
    case "ordering":
      return {
        ...keep,
        answers: (options.length >= 2 ? options : ["", "", ""]).map(
          (option) => ({ option, is_correct: true }),
        ),
      };
    case "matching":
      return {
        ...keep,
        answers: (options.length >= 2 ? options : ["", "", ""]).map(
          (option) => ({ option, is_correct: true, meta: { match: "" } }),
        ),
      };
    default: {
      const fromChoice = isChoiceType(questionType(q));
      let answers: Answer[] = fromChoice
        ? q.answers.map((a) => ({ option: a.option, is_correct: a.is_correct }))
        : options.map((option, i) => ({ option, is_correct: i === 0 }));
      if (answers.length < 2) answers = fresh.answers;
      if (type === "single_choice") {
        // Chỉ giữ 1 đáp án đúng (cái đầu tiên).
        const first = Math.max(
          0,
          answers.findIndex((a) => a.is_correct),
        );
        answers = answers.map((a, i) => ({ ...a, is_correct: i === first }));
      }
      return { ...keep, answers };
    }
  }
}

/** Lý do câu hỏi chưa hợp lệ (undefined = hợp lệ). Khớp backend app/QuestionTypes. */
export function questionIssue(q: Question): string | undefined {
  if (!text(q.name).trim()) return "Chưa nhập nội dung câu hỏi";
  const type = questionType(q);
  const answers = q.answers;
  const emptyOption = answers.some((a) => !text(a.option).trim());
  const correct = answers.filter((a) => a.is_correct).length;

  switch (type) {
    case "true_false":
      if (answers.length !== 2) return "Câu Đúng / Sai cần đúng 2 lựa chọn";
      if (emptyOption) return "Có lựa chọn đang để trống";
      if (correct !== 1) return "Chọn 1 lựa chọn đúng";
      return;
    case "fill_blank":
      if (answers.length < 1) return "Cần ít nhất 1 đáp án được chấp nhận";
      if (emptyOption) return "Có đáp án đang để trống";
      return;
    case "ordering":
      if (answers.length < 2) return "Cần ít nhất 2 mục để sắp xếp";
      if (emptyOption) return "Có mục đang để trống";
      return;
    case "matching":
      if (answers.length < 2) return "Cần ít nhất 2 cặp để ghép";
      if (emptyOption) return "Có vế trái đang để trống";
      if (answers.some((a) => !text(a.meta?.match).trim()))
        return "Có cặp chưa nhập vế phải";
      return;
    default:
      if (answers.length < 2) return "Cần ít nhất 2 đáp án";
      if (emptyOption) return "Có đáp án đang để trống";
      if (correct < 1) return "Chưa chọn đáp án đúng";
  }
}

/* ------------------------------------------------------------------ */
/* Làm bài: thứ tự hiển thị, câu trả lời, chấm điểm                    */
/* ------------------------------------------------------------------ */

/** Hoán vị ngẫu nhiên [0..n-1]; n > 1 thì khác thứ tự gốc (để còn gì mà sắp). */
export function randomOrder(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (n > 1 && order.every((v, i) => v === i)) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

/**
 * Chuẩn bị đề để làm bài (bản sao, không sửa input):
 * - xáo câu trong từng phần / xáo đáp án (chỉ dạng chọn, trừ Đúng/Sai)
 * - ordering: `order` = thứ tự xáo ban đầu của các mục
 * - matching: `order` = thứ tự xáo của cột vế phải
 * - xóa trạng thái làm bài cũ (`response`, `correct`)
 */
export function prepareForContest(
  parts: PartQuestion[],
  { shuffleQuestions = false, shuffleAnswers = false } = {},
): PartQuestion[] {
  return parts.map((part) => {
    let questions = part.questions.map((q) => {
      const type = questionType(q);
      const fresh: Question = { ...q, answers: [...q.answers] };
      delete fresh.response;
      delete fresh.correct;
      delete fresh.order;
      if (
        shuffleAnswers &&
        (type === "single_choice" || type === "multiple_choice")
      ) {
        fresh.answers = randomOrder(q.answers.length).map((i) => q.answers[i]);
      }
      if (type === "ordering" || type === "matching") {
        fresh.order = randomOrder(q.answers.length);
      }
      return fresh;
    });
    if (shuffleQuestions) {
      questions = randomOrder(questions.length).map((i) => questions[i]);
    }
    return { ...part, questions };
  });
}

/**
 * Câu trả lời theo dạng:
 *   single_choice / true_false : number   (chỉ số đáp án)
 *   multiple_choice            : number[] (các chỉ số đã chọn)
 *   fill_blank                 : string
 *   ordering                   : number[] (chỉ số đáp án theo thứ tự người làm sắp)
 *   matching                   : number[] (vị trí i = chỉ số đáp án có vế phải được ghép
 *                                          với vế trái i; -1 = chưa ghép)
 */
export function isResponseComplete(
  q: Question,
  response: QuestionResponse | undefined,
): boolean {
  if (response === undefined || response === null) return false;
  switch (questionType(q)) {
    case "multiple_choice":
      return Array.isArray(response) && response.length > 0;
    case "fill_blank":
      return typeof response === "string" && response.trim() !== "";
    case "ordering":
      return Array.isArray(response) && response.length === q.answers.length;
    case "matching":
      return (
        Array.isArray(response) &&
        response.length === q.answers.length &&
        response.every((v) => v >= 0)
      );
    default:
      return typeof response === "number";
  }
}

const normalizeFill = (value: unknown, caseSensitive: boolean) => {
  const result = text(value).normalize("NFC").replace(/\s+/g, " ").trim();
  return caseSensitive ? result : result.toLowerCase();
};

/** Chấm 1 câu (đúng / sai toàn câu). */
export function gradeQuestion(
  q: Question,
  response: QuestionResponse | undefined,
): boolean {
  if (!isResponseComplete(q, response)) return false;
  const answers = q.answers;
  switch (questionType(q)) {
    case "multiple_choice": {
      const chosen = new Set(response as number[]);
      return answers.every((a, i) => a.is_correct === chosen.has(i));
    }
    case "fill_blank": {
      const cs = !!q.settings?.case_sensitive;
      const value = normalizeFill(response as string, cs);
      return answers.some((a) => normalizeFill(a.option, cs) === value);
    }
    // So theo NỘI DUNG (không theo chỉ số) → 2 mục / 2 vế phải trùng chữ vẫn chấm đúng.
    case "ordering":
      return (response as number[]).every(
        (v, i) =>
          text(answers[v]?.option).trim() === text(answers[i].option).trim(),
      );
    case "matching":
      return (response as number[]).every(
        (v, i) =>
          text(answers[v]?.meta?.match).trim() ===
          text(answers[i].meta?.match).trim(),
      );
    default:
      return !!answers[response as number]?.is_correct;
  }
}

/** Đáp án đúng dạng chữ (hiện khi xem lại bài). */
export function correctAnswerText(q: Question): string {
  const answers = q.answers;
  switch (questionType(q)) {
    case "fill_blank":
      return answers.map((a) => a.option).join(" / ");
    case "ordering":
      return answers.map((a, i) => `${i + 1}. ${a.option}`).join("  →  ");
    case "matching":
      return answers
        .map((a) => `${a.option} = ${a.meta?.match ?? ""}`)
        .join("; ");
    default:
      return answers
        .filter((a) => a.is_correct)
        .map((a) => a.option)
        .join("; ");
  }
}

/**
 * Đề để "Làm lại câu sai": giữ câu chưa làm + câu sai (đã xóa câu trả lời),
 * bỏ câu đúng và phần không còn câu nào.
 */
export function getRetryParts(parts: PartQuestion[]): PartQuestion[] {
  return parts
    .map((part) => ({
      ...part,
      questions: part.questions
        .filter((q) => q.correct !== true)
        .map((q) => {
          const fresh: Question = { ...q };
          delete fresh.response;
          delete fresh.correct;
          if (questionType(q) === "ordering" || questionType(q) === "matching")
            fresh.order = randomOrder(q.answers.length);
          return fresh;
        }),
    }))
    .filter((part) => part.questions.length > 0);
}
