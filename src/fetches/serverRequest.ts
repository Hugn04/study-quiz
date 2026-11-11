import "server-only";

import { cookies } from "next/headers";

import ENV from "@/configs/env";
import convertStringToNumber from "@/utils/convertStringToNumber";

type Params = Record<string, string | number | undefined | null>;

/**
 * GET tới API Laravel từ PHÍA SERVER, kèm cookie của user.
 *
 * Backend xác thực bằng cookie `token` (middleware CheckToken → Bearer). Cookie này được set
 * cho domain `SESSION_DOMAIN` (vd `.localhost`, `.hugn.io.vn`) nên trình duyệt cũng gửi nó tới
 * server Next → forward nguyên header Cookie là gọi được API như chính user.
 *
 * Trả `null` khi lỗi / 401 (vd cookie không chia sẻ được sang domain Next) → component client
 * tự fetch lại như bản CSR. KHÔNG cache: dữ liệu theo từng user.
 */
export async function serverGet<T>(
  path: string,
  params?: Params,
): Promise<T | null> {
  const cookieHeader = (await cookies()).toString();

  const search = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) search.set(key, String(value));
  });
  const qs = search.toString();
  const url = `${ENV.API_URL}/${path.replace(/^\//, "")}${qs ? `?${qs}` : ""}`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        ...(cookieHeader && { Cookie: cookieHeader }),
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return convertStringToNumber(await res.json()) as T;
  } catch (error) {
    console.error(`[serverGet] ${url}:`, error);
    return null;
  }
}

/** Có cookie đăng nhập (`token`) hay không — kiểm tra nhanh, không gọi API. */
export async function hasAuthCookie(): Promise<boolean> {
  return (await cookies()).has("token");
}
