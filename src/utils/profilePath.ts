/**
 * Đường dẫn API trang cá nhân từ segment URL `/profile/...` (đã decode):
 * `this` → `users/me`; `<uuid>` → `users/<uuid>`.
 * Vẫn nhận dạng cũ có `@` ở đầu (`@this`, `@<uuid>`).
 */
export default function profilePath(param: string) {
  const id = param.replace(/^@/, "");
  return !id || id === "this" ? "users/me" : `users/${encodeURIComponent(id)}`;
}
