/**
 * Phân quyền (khớp App\Models\User ở backend):
 *  - administrator: duy nhất 1 tài khoản, cấp role cho người khác + quản lý đề.
 *  - manager: quản lý mọi đề thi trong trang quản trị.
 *  - person: người dùng thường.  - ban: bị khóa.
 */
export const ROLES = {
  administrator: "administrator",
  manager: "manager",
  person: "person",
  ban: "ban",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Role administrator cấp được cho người khác. */
export const ASSIGNABLE_ROLES = [ROLES.manager, ROLES.person] as const;

const LABELS: Record<string, string> = {
  administrator: "Quản trị viên",
  manager: "Quản lý",
  person: "Người dùng",
  ban: "Đã bị khóa",
};

export function getMessageRole(role?: string | null) {
  return LABELS[role ?? ""] ?? "Người dùng";
}

/** Vào được trang quản trị. */
export const isStaff = (role?: string | null) =>
  role === ROLES.administrator || role === ROLES.manager;

export const isAdministrator = (role?: string | null) =>
  role === ROLES.administrator;

/** Avatar có khung đặc biệt (thay cho `role === "admin"` cũ). */
export const hasAvatarFrame = isStaff;
