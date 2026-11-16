const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  verifyEmail: "/verify-email",
  exam: "/example",
  editExample(slug?: string) {
    return slug !== undefined
      ? `/myexam/${slug}/edit`
      : "/myexam/[subject]/edit";
  },
  test: "/test",
  conTest(slug?: string) {
    return slug !== undefined ? `/exam/${slug}` : "/exam/[subject]";
  },
  myExam: "/myexam",
  createExample: "/myexam/create-example",
  /** `uuid` của user, hoặc "this" = trang của tôi. */
  profile(uuid?: string) {
    return uuid !== undefined ? `/profile/${uuid}` : "/profile/[id]";
  },
  favorite: "/my-favorite",
  changePassword: "/change-password",
  previewExample(slug?: string) {
    return slug !== undefined ? `/preview/${slug}` : "/preview/[subject]";
  },
  admin: "/admin",
  adminExams: "/admin/exams",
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
