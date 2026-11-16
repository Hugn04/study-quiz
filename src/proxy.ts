import { NextResponse, type NextRequest } from "next/server";

/**
 * Tự làm mới JWT trước khi render trang (SSR).
 *
 * Access token sống ngắn (JWT_TTL ~15 phút). Ở trình duyệt, axios tự gọi /auth/refresh
 * khi gặp 401; còn SSR thì không thể: Server Component không set được cookie, mà refresh
 * lại đưa token cũ vào blacklist → trình duyệt giữ token cũ sẽ bị out. Proxy chạy TRƯỚC
 * khi render nên làm được cả hai:
 *  - gắn Set-Cookie token mới vào response (trình duyệt lưu lại);
 *  - thay cookie trong request đang xử lý → SSR (serverGet) gọi API bằng token mới.
 *
 * Chỉ chạy cho trang SSR có dữ liệu theo user (xem `config.matcher`); chỉ gọi refresh khi
 * token sắp/đã hết hạn.
 */

const COOKIE = "token";
/** Làm mới sớm khi còn dưới ngần này giây (tránh hết hạn giữa lúc render). */
const REFRESH_BEFORE_SECONDS = 30;

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** `exp` (giây) trong payload JWT; không đọc được → null. Chỉ đọc, không xác thực chữ ký. */
function jwtExpiry(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = Buffer.from(
      part.replace(/-/g, "+").replace(/_/g, "/"),
      "base64",
    ).toString("utf8");
    const exp = JSON.parse(json)?.exp;
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

/** Giá trị cookie `token` trong 1 header Set-Cookie (rỗng = backend xóa cookie). */
function tokenFromSetCookie(setCookie: string): string | null {
  const match = setCookie.match(/(?:^|,\s*)token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE)?.value;
  if (!token || !API_URL) return NextResponse.next();

  const exp = jwtExpiry(token);
  const now = Math.floor(Date.now() / 1000);
  if (exp !== null && exp - now > REFRESH_BEFORE_SECONDS) {
    return NextResponse.next(); // còn hạn → không làm gì
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Cookie: `${COOKIE}=${encodeURIComponent(token)}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // API không phản hồi → để nguyên, client tự xử lý khi gọi API.
    return NextResponse.next();
  }

  const setCookies = res.headers.getSetCookie();
  const tokenCookie = setCookies.find((c) => tokenFromSetCookie(c) !== null);
  const newToken = res.ok && tokenCookie ? tokenFromSetCookie(tokenCookie) : "";

  // Đổi cookie trong request → phần render phía sau dùng token mới (hoặc coi như chưa đăng nhập).
  if (newToken) request.cookies.set(COOKIE, newToken);
  else request.cookies.delete(COOKIE);

  const response = NextResponse.next({
    request: { headers: new Headers(request.headers) },
  });
  // Refresh thành công → gửi token mới (nguyên Set-Cookie của backend: HttpOnly/SameSite/
  // Secure/hạn) về trình duyệt. Thất bại → KHÔNG xóa cookie trình duyệt: có thể nơi khác
  // (tab khác / request song song) vừa refresh và cookie đang là token mới hợp lệ.
  if (newToken && tokenCookie)
    response.headers.append("set-cookie", tokenCookie);
  return response;
}

export const config = {
  // Chỉ trang SSR dữ liệu theo người dùng: xem trước đề (bảng xếp hạng + điểm của tôi).
  // Trang chủ SSR bằng dữ liệu công khai (không cần token); các trang khác render ở client,
  // axios tự refresh khi gặp 401.
  matcher: ["/preview/:path*"],
};
