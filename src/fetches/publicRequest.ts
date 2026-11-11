import "server-only";

import ENV from "@/configs/env";
import convertStringToNumber from "@/utils/convertStringToNumber";

type Params = Record<string, string | number | undefined | null>;

/**
 * GET API CÔNG KHAI từ server, KHÔNG kèm cookie → dùng được trong `'use cache'`
 * (dữ liệu giống nhau cho mọi người: trang chủ, số liệu...).
 *
 * Lỗi (API tắt, 4xx/5xx) → THROW, không trả null: bên trong `'use cache'` lỗi không
 * được lưu cache, nên lần sau gọi lại được ngay. Trả null sẽ bị cache vài phút → mất
 * section dù API đã chạy lại. Bắt lỗi ở NGOÀI hàm cache (xem `safe` trong services/home).
 */
export async function publicGet<T>(path: string, params?: Params): Promise<T> {
  const search = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) search.set(key, String(value));
  });
  const qs = search.toString();
  const url = `${ENV.API_URL}/${path.replace(/^\//, "")}${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`[publicGet] ${url}: HTTP ${res.status}`);
  return convertStringToNumber(await res.json()) as T;
}
