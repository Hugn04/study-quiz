const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  verifyEmail: "/verify-email",
  /** Danh sách đề (công khai). */
  exams: "/exams",
  /** Trang xem đề: thông tin, bảng xếp hạng, nút bắt đầu (công khai, được index). */
  examDetail(slug?: string) {
    return slug !== undefined ? `/exams/${slug}` : "/exams/[slug]";
  },
  /** Làm bài thi (cần đăng nhập). */
  takeExam(slug?: string) {
    return slug !== undefined ? `/exams/${slug}/take` : "/exams/[slug]/take";
  },
  /** Đề do tôi tạo. */
  myExams: "/my-exams",
  createExam: "/my-exams/new",
  editExam(slug?: string) {
    return slug !== undefined
      ? `/my-exams/${slug}/edit`
      : "/my-exams/[slug]/edit";
  },
  favorites: "/favorites",
  /** Đề tôi đã làm. */
  doneExams: "/done-exams",
  /** `uuid` của user, hoặc "this" = trang của tôi. */
  profile(uuid?: string) {
    return uuid !== undefined ? `/profile/${uuid}` : "/profile/[id]";
  },
  changePassword: "/change-password",
  /** Cài đặt giao diện (sáng / tối, tuyết rơi) — không cần đăng nhập, lưu trên máy. */
  settings: "/settings",
  test: "/test",
  admin: "/admin",
  adminExams: "/admin/exams",
  adminApprovals: "/admin/approvals",
  adminEditExam(slug?: string) {
    return slug !== undefined
      ? `/admin/exams/${slug}/edit`
      : "/admin/exams/[slug]/edit";
  },
  adminUsers: "/admin/users",
  adminSettings: "/admin/settings",
  adminLogs: "/admin/logs",
  adminReports: "/admin/reports",
  adminAnalytics: "/admin/analytics",
  adminSectors: "/admin/sectors",
  adminTools: "/admin/tools",
  adminSite: "/admin/site",
  adminImport: "/admin/import",
};

export default ROUTES;
