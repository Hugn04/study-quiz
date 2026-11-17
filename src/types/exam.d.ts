import type { User, UserAction } from "./auth";

export interface BaseExample {
  id: number;
  /** Định danh trên URL / API: /exams/<slug> (web), /examples/<slug> (API) */
  slug: string;
  name: string;
  count_test: number;
  count_like: number;
  sector: Sector | null;
  image: string | null;
  credits: number;
  num_question: number;
  created_at: string;
  updated_at: string;
  user_id: number;
  question_id: number;
  user_action: UserAction;
  /** Đề bị quản trị ẩn (chỉ tác giả / quản trị thấy). */
  hidden_at?: string | null;
  /**
   * Trạng thái duyệt: chờ duyệt / bị từ chối → chỉ tác giả và quản trị thấy.
   * Thiếu = đã duyệt (API cũ).
   */
  status?: "approved" | "pending" | "rejected";
  /** Lý do từ chối (quản trị ghi cho tác giả). */
  review_note?: string | null;
  reviewed_at?: string | null;
  hidden_reason?: string | null;
  /** Đề được ghim lên trang chủ. */
  pinned_at?: string | null;
}

export interface Example extends BaseExample {
  user: User;
}
export interface Contest extends Example {
  question: PartQuestion[];
  /** Vé bắt đầu làm bài (server cấp khi mở đề) — gửi kèm khi nộp để được tính điểm. */
  attempt_token?: string;
}

export interface Pagegination {
  current_page: number;
  data: Example[];
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  links: Links[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
}
export type Links = { url: null | string; label: string; active: boolean };

export interface MyScore extends Score {
  ranking: number;
}
export interface Score {
  created_at: string;
  example_id: string;
  id: number;
  ranking: number;
  score: number;
  updated_at: string;
  user: User;
  user_id: number;
}
export interface Sector {
  id: number;
  slug: string;
  name: string;
}

export interface PartQuestion {
  id?: number;
  name: string;
  questions: Question[];
}

/** Dạng câu hỏi — xử lý ở `@/utils/questionTypes`, khớp backend app/QuestionTypes. */
export type QuestionType =
  | "single_choice"
  | "multiple_choice"
  | "true_false"
  | "fill_blank"
  | "ordering"
  | "matching";

export interface QuestionSettings {
  /** fill_blank: phân biệt hoa thường khi so khớp. */
  case_sensitive?: boolean;
}

/**
 * Câu trả lời khi làm bài (xem `isResponseComplete` / `gradeQuestion`):
 * number (một đáp án, đúng/sai) · number[] (nhiều đáp án, sắp xếp, ghép cặp) · string (điền).
 */
export type QuestionResponse = number | number[] | string;

export interface Question {
  id?: number;
  /** Mặc định single_choice. */
  type?: QuestionType;
  name: string;
  explanation?: string | null;
  /** Điểm của câu, mặc định 1. */
  points?: number;
  settings?: QuestionSettings | null;
  img?: { url: string }[];
  answers: Answer[];

  /* ---- Trạng thái khi làm bài (chỉ ở client) ---- */
  response?: QuestionResponse;
  /** Kết quả chấm câu trả lời đã nộp. */
  correct?: boolean;
  /** ordering: thứ tự xáo ban đầu của các mục; matching: thứ tự cột vế phải. */
  order?: number[];
}

export interface Answer {
  id?: number;
  /** Nội dung lựa chọn / đáp án chấp nhận / mục sắp xếp / vế trái ghép cặp. */
  option: string;
  is_correct: boolean;
  /** matching: { match: vế phải đúng }. */
  meta?: { match?: string } | null;
}

/** Đề nổi bật (GET examples/trending): số lượt thi trong tháng hiện tại. */
export interface TrendingExample extends Example {
  month_attempts: number;
  /** Được quản trị ghim lên đầu. */
  pinned?: boolean;
}

/** Số liệu trang chủ (GET stats). */
export interface SiteStats {
  examples: number;
  questions: number;
  attempts: number;
  users: number;
  month_attempts: number;
  sectors: { slug: string; name: string; examples_count: number }[];
}

/**
 * Trang xem trước đề (GET examples/{slug}/preview, công khai): thông tin đề, cấu trúc phần
 * và vài câu hỏi mẫu — không có toàn bộ câu hỏi.
 */
export interface ExamPreview extends Example {
  parts: { name: string; questions_count: number }[];
  sample: Question[];
}
