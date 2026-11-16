/** Đường dẫn nội bộ an toàn: bắt đầu bằng 1 dấu `/`, không có `//` hay `\` ở đầu / bên trong. */
export const isSafeInternalPath = (path: string | null | undefined) =>
  !!path &&
  path.startsWith("/") &&
  !path.startsWith("//") &&
  !path.includes("\\");

/**
 * `?next=/duong-dan` trên trang đăng nhập → quay lại trang đó sau khi đăng nhập.
 * Chỉ nhận đường dẫn nội bộ để không bị chuyển hướng ra trang lạ (open redirect).
 * Chặn cả `\`: trình duyệt hiểu `/\evil.com` như `//evil.com`.
 */
export default function safeNext(): string | null {
  if (typeof window === "undefined") return null;
  const next = new URLSearchParams(window.location.search).get("next");
  return isSafeInternalPath(next) ? next : null;
}
