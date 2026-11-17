import type { QuestionType } from "@/types/exam";

/**
 * Đọc file CSV (mỗi dòng = 1 câu) → nội dung đề giống trang tạo đề (`question` = các
 * phần). Định dạng: xem file mẫu public/templates/mau-nhap-de-thi.csv và phần hướng dẫn trên
 * trang Lấy đề → File CSV.
 *
 * Cột nhận theo TÊN tiêu đề (không phân biệt dấu / hoa thường, thứ tự tuỳ ý):
 *   Phần · Dạng câu · Câu hỏi · Đáp án A, B, C… · Đáp án đúng · Giải thích · Điểm
 * Nhiều đề trong 1 file (không bắt buộc): cột Đề (tên đề) · Ngành · Tín chỉ. Ô Đề / Phần
 * để trống = dùng giá trị của dòng trên; các dòng cùng tên đề gộp vào một đề.
 * Backend vẫn kiểm tra lại toàn bộ (ExampleRequest + quy tắc từng dạng câu).
 */

export type CsvCell = string | null | undefined;

export type CsvAnswer = {
  option: string;
  is_correct: boolean;
  meta?: { match: string };
};

export type CsvQuestion = {
  type: QuestionType;
  name: string;
  explanation?: string;
  points?: number;
  answers: CsvAnswer[];
  /** Dòng trong file (bắt đầu từ 1) — để báo lỗi / xem trước. */
  row: number;
};

export type CsvPart = { name: string; questions: CsvQuestion[] };

export type CsvRowError = { row: number; message: string; exam?: string };

type TypeCount = Partial<Record<QuestionType, number>>;

export type CsvExam = {
  /** Tên đề trong file ("" khi file không có cột Đề → nhập tên trên form). */
  name: string;
  /** Ngành / tín chỉ ghi trong file (chữ thô, trang nhập đề tự đối chiếu). */
  sector?: string;
  credits?: number;
  parts: CsvPart[];
  total: number;
  byType: TypeCount;
  /** Dòng đầu tiên của đề trong file. */
  row: number;
  /** Số dòng lỗi thuộc đề này — đề có lỗi không được tạo. */
  errorCount: number;
};

export type CsvParseResult = {
  exams: CsvExam[];
  /** File có cột Đề / Ngành / Tín chỉ (chế độ nhiều đề). */
  multi: boolean;
  total: number;
  byType: TypeCount;
  errors: CsvRowError[];
};

/** Tối đa số câu mỗi đề / cả file. */
export const MAX_EXAM_QUESTIONS = 2000;
export const MAX_FILE_QUESTIONS = 50000;
export const MAX_FILE_EXAMS = 500;

/** Bỏ dấu, chữ thường, chỉ giữ chữ + số: "Đáp án đúng" → "dapandung". */
const norm = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const TYPE_ALIASES: Record<string, QuestionType> = {
  motdapan: "single_choice",
  single: "single_choice",
  singlechoice: "single_choice",
  nhieudapan: "multiple_choice",
  multiple: "multiple_choice",
  multiplechoice: "multiple_choice",
  dungsai: "true_false",
  truefalse: "true_false",
  diendapan: "fill_blank",
  dien: "fill_blank",
  fillblank: "fill_blank",
  sapxep: "ordering",
  ordering: "ordering",
  ghepcap: "matching",
  matching: "matching",
};

const TRUE_WORDS = new Set(["dung", "d", "true", "t", "a", "1", "yes", "co"]);
const FALSE_WORDS = new Set([
  "sai",
  "s",
  "false",
  "f",
  "b",
  "0",
  "no",
  "khong",
]);

/** Giá trị ô → chuỗi đã gọt khoảng trắng, xuống dòng chuẩn hoá về \n. */
const text = (cell: CsvCell): string =>
  (cell ?? "").replace(/\r\n?/g, "\n").trim();

/** Nội dung câu / đáp án được lưu dạng HTML → escape chữ thuần, giữ xuống dòng. */
const toHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br>");

type Columns = {
  part?: number;
  type?: number;
  question: number;
  /** [chữ cái hiển thị, chỉ số cột] theo thứ tự trong file. */
  answers: [string, number][];
  correct?: number;
  explanation?: number;
  points?: number;
  exam?: number;
  sector?: number;
  credits?: number;
};

/** Tìm dòng tiêu đề (có cột "Câu hỏi") trong 10 dòng đầu. */
function findHeader(
  rows: CsvCell[][],
): { index: number; columns: Columns } | null {
  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const keys = rows[r].map((cell) => norm(text(cell)));
    const question = keys.indexOf("cauhoi");
    if (question < 0) continue;

    const find = (...names: string[]) => {
      const i = keys.findIndex((k) => names.includes(k));
      return i < 0 ? undefined : i;
    };
    const answers: [string, number][] = [];
    keys.forEach((key, i) => {
      // "Đáp án A" / "Đáp án 1" (không lấy "Đáp án đúng").
      const m = key.match(/^dapan([a-z]|\d{1,2})$/);
      if (m) {
        const label = /\d/.test(m[1])
          ? String.fromCharCode(64 + Number(m[1]))
          : m[1].toUpperCase();
        answers.push([label, i]);
      }
    });
    return {
      index: r,
      columns: {
        question,
        answers,
        part: find("phan", "tenphan"),
        type: find("dangcau", "dang", "loaicau", "loai"),
        correct: find("dapandung", "dung"),
        explanation: find("giaithich"),
        points: find("diem"),
        exam: find("de", "tende", "dethi", "tendethi"),
        sector: find("nganh", "tennganh"),
        credits: find("tinchi", "sotinchi"),
      },
    };
  }
  return null;
}

/** 1 dòng (đã tách ô) → câu hỏi, hoặc thông báo lỗi. */
function buildQuestion(
  options: (readonly [string, string])[],
  correctRaw: string,
  typeRaw: string,
  pointsRaw: string,
): { type: QuestionType; answers: CsvAnswer[]; points?: number } | string {
  const correctLetters = correctRaw
    .toUpperCase()
    .split(/[\s,;/+&]+/)
    .filter(Boolean);

  let type: QuestionType | undefined = typeRaw
    ? TYPE_ALIASES[norm(typeRaw)]
    : undefined;
  if (typeRaw && !type) return `Dạng câu "${typeRaw}" không hợp lệ.`;
  // Không ghi dạng: "Đúng/Sai" ở cột đáp án đúng mà không có lựa chọn → câu Đúng / Sai.
  if (!type) {
    const word = norm(correctRaw);
    if (options.length === 0 && (word === "dung" || word === "sai")) {
      type = "true_false";
    } else {
      type = correctLetters.length > 1 ? "multiple_choice" : "single_choice";
    }
  }

  const answers: CsvAnswer[] = [];
  switch (type) {
    case "single_choice":
    case "multiple_choice": {
      if (options.length < 2) return "Cần ít nhất 2 đáp án.";
      if (correctLetters.length === 0)
        return 'Chưa ghi "Đáp án đúng" (vd: A hoặc A, C).';
      const labels = options.map(([label]) => label);
      const unknown = correctLetters.filter((l) => !labels.includes(l));
      if (unknown.length)
        return `Đáp án đúng "${unknown.join(", ")}" không có trong các cột đáp án đã điền.`;
      if (type === "single_choice" && correctLetters.length > 1)
        return 'Câu "Một đáp án" chỉ được có 1 đáp án đúng — đổi Dạng câu thành "Nhiều đáp án".';
      for (const [label, value] of options) {
        answers.push({
          option: toHtml(value),
          is_correct: correctLetters.includes(label),
        });
      }
      break;
    }
    case "true_false": {
      const word = norm(correctRaw);
      const isTrue = TRUE_WORDS.has(word);
      if (!isTrue && !FALSE_WORDS.has(word))
        return 'Câu Đúng/Sai: cột "Đáp án đúng" ghi Đúng hoặc Sai.';
      answers.push(
        { option: "Đúng", is_correct: isTrue },
        { option: "Sai", is_correct: !isTrue },
      );
      break;
    }
    case "fill_blank":
    case "ordering":
      if (type === "fill_blank" && options.length < 1)
        return "Cần ít nhất 1 đáp án được chấp nhận.";
      if (type === "ordering" && options.length < 2)
        return "Cần ít nhất 2 mục để sắp xếp.";
      for (const [, value] of options) {
        answers.push({ option: toHtml(value), is_correct: true });
      }
      break;
    case "matching": {
      if (options.length < 2) return "Cần ít nhất 2 cặp để ghép.";
      for (const [label, value] of options) {
        const cut = value.indexOf("|");
        const left = cut < 0 ? "" : value.slice(0, cut).trim();
        const right = cut < 0 ? "" : value.slice(cut + 1).trim();
        if (!left || !right)
          return `Đáp án ${label}: cặp ghép phải có dạng "vế trái | vế phải".`;
        answers.push({
          option: toHtml(left),
          is_correct: true,
          meta: { match: right },
        });
      }
      break;
    }
  }

  let points: number | undefined;
  if (pointsRaw) {
    points = Number(pointsRaw.replace(",", "."));
    if (!Number.isFinite(points) || points < 0.25 || points > 100)
      return `Điểm "${pointsRaw}" không hợp lệ (từ 0.25 đến 100).`;
  }
  return { type, answers, points };
}

export function parseExamCsv(rows: CsvCell[][]): CsvParseResult {
  const errors: CsvRowError[] = [];
  const exams: CsvExam[] = [];
  const byType: TypeCount = {};

  const header = findHeader(rows);
  if (!header) {
    errors.push({
      row: 1,
      message:
        'Không tìm thấy dòng tiêu đề có cột "Câu hỏi". Hãy dùng file mẫu.',
    });
    return { exams, multi: false, total: 0, byType, errors };
  }
  const { columns } = header;
  if (columns.answers.length === 0) {
    errors.push({
      row: header.index + 1,
      message:
        'Không có cột đáp án nào (tên cột dạng "Đáp án A", "Đáp án B"…).',
    });
  }
  const multi = columns.exam !== undefined;

  /** Đề theo tên (đã chuẩn hoá) + phần hiện tại của từng đề. */
  const byName = new Map<string, { exam: CsvExam; part: string }>();
  let total = 0;
  let currentExam = "";

  for (let r = header.index + 1; r < rows.length; r++) {
    const cells = rows[r] ?? [];
    const rowNo = r + 1;
    const at = (i?: number) => (i === undefined ? "" : text(cells[i]));
    if (cells.every((cell) => text(cell) === "")) continue; // dòng trống

    const examCell = at(columns.exam).replace(/\s+/g, " ").slice(0, 255);
    if (examCell) currentExam = examCell;
    const examName = multi ? currentExam : "";
    const fail = (message: string) =>
      errors.push({ row: rowNo, message, ...(examName && { exam: examName }) });

    if (multi && !examName) {
      fail('Thiếu tên đề ở cột "Đề" (dòng đầu của mỗi đề phải ghi tên).');
      continue;
    }

    const key = norm(examName) || examName;
    let entry = byName.get(key);
    if (!entry) {
      if (exams.length >= MAX_FILE_EXAMS) {
        fail(`Vượt quá ${MAX_FILE_EXAMS} đề — tách thành nhiều file.`);
        break;
      }
      const exam: CsvExam = {
        name: examName,
        parts: [],
        total: 0,
        byType: {},
        row: rowNo,
        errorCount: 0,
      };
      exams.push(exam);
      entry = { exam, part: "" };
      byName.set(key, entry);
    }
    const { exam } = entry;
    const failExam = (message: string) => {
      fail(message);
      exam.errorCount++;
    };

    // Ngành / tín chỉ: ghi ở dòng nào của đề cũng được, nhưng không được mâu thuẫn.
    const sectorCell = at(columns.sector);
    if (sectorCell) {
      if (exam.sector === undefined) exam.sector = sectorCell;
      else if (norm(exam.sector) !== norm(sectorCell))
        failExam(
          `Ngành "${sectorCell}" khác ngành "${exam.sector}" đã ghi cho đề này.`,
        );
    }
    const creditsCell = at(columns.credits);
    if (creditsCell) {
      const credits = Number(creditsCell.replace(",", "."));
      if (!Number.isInteger(credits) || credits < 0 || credits > 100)
        failExam(`Tín chỉ "${creditsCell}" không hợp lệ (số nguyên 0–100).`);
      else if (exam.credits === undefined) exam.credits = credits;
      else if (exam.credits !== credits)
        failExam(
          `Tín chỉ ${credits} khác tín chỉ ${exam.credits} đã ghi cho đề này.`,
        );
    }

    const partName = at(columns.part);
    if (partName) entry.part = partName.slice(0, 255);
    const question = at(columns.question);
    const correctRaw = at(columns.correct);
    const options = columns.answers
      .map(([label, i]) => [label, at(i)] as const)
      .filter(([, value]) => value !== "");

    if (!question) {
      // Dòng chỉ ghi thông tin đề / phần (không có đáp án) thì bỏ qua.
      if (options.length > 0 || correctRaw) failExam("Thiếu nội dung câu hỏi.");
      continue;
    }
    if (exam.total >= MAX_EXAM_QUESTIONS) {
      failExam(`Đề vượt quá ${MAX_EXAM_QUESTIONS} câu — tách thành nhiều đề.`);
      continue;
    }
    if (total >= MAX_FILE_QUESTIONS) {
      fail(`File vượt quá ${MAX_FILE_QUESTIONS} câu — tách thành nhiều file.`);
      break;
    }

    const built = buildQuestion(
      options,
      correctRaw,
      at(columns.type),
      at(columns.points),
    );
    if (typeof built === "string") {
      failExam(built);
      continue;
    }

    const name = entry.part || "Phần 1";
    let part = exam.parts.at(-1);
    if (!part || part.name !== name) {
      part = { name, questions: [] };
      exam.parts.push(part);
    }
    const explanation = at(columns.explanation);
    part.questions.push({
      type: built.type,
      name: toHtml(question),
      ...(explanation && { explanation }),
      ...(built.points !== undefined &&
        built.points !== 1 && { points: built.points }),
      answers: built.answers,
      row: rowNo,
    });
    exam.byType[built.type] = (exam.byType[built.type] ?? 0) + 1;
    byType[built.type] = (byType[built.type] ?? 0) + 1;
    exam.total++;
    total++;
  }

  for (const exam of exams) {
    if (exam.total === 0 && exam.errorCount === 0) {
      exam.errorCount++;
      errors.push({
        row: exam.row,
        message: "Đề chưa có câu hỏi nào.",
        ...(exam.name && { exam: exam.name }),
      });
    }
  }
  if (exams.length === 0 && errors.length === 0) {
    errors.push({
      row: header.index + 2,
      message: "File chưa có câu hỏi nào.",
    });
  }

  return { exams, multi, total, byType, errors };
}

/** Bỏ `row` (chỉ dùng phía trình duyệt) trước khi gửi lên server. */
export const toRequestParts = (parts: CsvPart[]) =>
  parts.map((part) => ({
    name: part.name,
    questions: part.questions.map((question) => {
      const { row, ...rest } = question;
      void row;
      return rest;
    }),
  }));
