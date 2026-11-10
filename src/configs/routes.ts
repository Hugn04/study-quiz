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
  /** `slug` của user, hoặc "this" = trang của tôi. */
  profile(slug?: string) {
    return slug !== undefined ? `/profile/@${slug}` : "/profile/[email]";
  },
  favorite: "/my-favorite",
  changePassword: "/change-password",
  previewExample(slug?: string) {
    return slug !== undefined ? `/preview/${slug}` : "/preview/[subject]";
  },
  admin: "/admin",
};

export default ROUTES;
