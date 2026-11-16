import type { Example } from "./exam";

/** GET admin/stats */
export interface AdminStats {
  users: number;
  /** Đang online (hoạt động trong 5 phút). */
  online: number;
  users_by_role: Record<string, number>;
  new_users_month: number;
  examples: number;
  new_examples_month: number;
  questions: number;
  attempts: number;
  attempts_month: number;
  top_examples_month: {
    slug: string;
    name: string;
    num_question: number;
    month_attempts: number;
  }[];
}

/** Một dòng GET admin/users (chỉ administrator). */
export interface AdminUser {
  uuid: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  examples_count: number;
  attempts_count: number;
  created_at: string;
  last_seen_at: string | null;
  online: boolean;
  banned: boolean;
  banned_at: string | null;
  ban_reason: string | null;
  can_create_exams: boolean;
  /** Người đang xem được khóa / chặn tạo đề người này không. */
  can_moderate: boolean;
  /** Người đang xem được đổi role người này không (chỉ administrator). */
  can_change_role: boolean;
}

/** Phân trang Laravel dùng chung. */
export interface Paginated<T> {
  current_page: number;
  data: T[];
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export type AdminExample = Example;
