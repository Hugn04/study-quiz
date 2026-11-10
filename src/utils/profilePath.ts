/**
 * Đường dẫn API trang cá nhân từ segment URL `/profile/@...` (đã decode):
 * `@this` → `users/me`; `@hung2k4hytq` → `users/hung2k4hytq`.
 */
export default function profilePath(emailParam: string) {
  const slug = emailParam.replace(/^@/, "");
  return !slug || slug === "this"
    ? "users/me"
    : `users/${encodeURIComponent(slug)}`;
}
