import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

import ENV from "@/configs/env";
import convertStringToNumber from "@/utils/convertStringToNumber";

/**
 * Axios client gọi API Laravel từ trình duyệt, qua proxy cùng tên miền `/api`
 * (next.config.ts rewrites). Đăng nhập bằng JWT trong cookie HttpOnly `token` (backend
 * set, đi qua proxy nên là cookie của tên miền frontend) → trình duyệt tự gửi kèm,
 * JS không đọc/ghi token.
 */
const request: AxiosInstance = axios.create({
  baseURL: ENV.CLIENT_API_URL,
  headers: { Accept: "application/json" },
  withCredentials: true,
});

/**
 * Lỗi do phiên đăng nhập (hết phiên 401 / tài khoản bị khóa): AuthProvider đã tự xử lý +
 * báo cho người dùng → nơi gọi API không cần hiện thêm toast lỗi chung.
 */
export function isSessionError(error: unknown) {
  const res = (error as AxiosError<{ code?: string }> | undefined)?.response;
  return (
    res?.status === 401 || (res?.status === 403 && res.data?.code === "banned")
  );
}

/** Sự kiện window khi API báo tài khoản bị khóa (AuthProvider lắng nghe). */
export const BANNED_EVENT = "auth:banned";

type RetryConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
  /** Thời điểm gửi — so với lần refresh gần nhất để biết request có dùng token cũ không. */
  _sentAt?: number;
};

// Các endpoint không tự refresh khi 401 (đang đăng nhập / đang refresh).
const NO_REFRESH = /auth\/(login|google|refresh)$/;

// Nhiều request cùng 401 một lúc → dùng chung 1 lần gọi refresh.
let refreshing: Promise<unknown> | null = null;
/** Lúc refresh thành công gần nhất (ms). */
let refreshedAt = 0;

request.interceptors.request.use((config) => {
  (config as RetryConfig)._sentAt = Date.now();
  return config;
});

request.interceptors.response.use(
  (response) => {
    response.data = convertStringToNumber(response.data);
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;

    // Tài khoản bị khóa (kể cả lúc refresh) → báo AuthProvider đăng xuất + hiện lý do.
    const body = error.response?.data as
      | { code?: string; message?: string }
      | undefined;
    if (error.response?.status === 403 && body?.code === "banned") {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(BANNED_EVENT, { detail: body.message }),
        );
      }
      return Promise.reject(error);
    }
    const shouldRetry =
      error.response?.status === 401 &&
      config &&
      !config._retried &&
      !NO_REFRESH.test(config.url ?? "");

    if (!shouldRetry) return Promise.reject(error);
    config._retried = true;

    // Request gửi đi TRƯỚC lần refresh vừa xong → nó mang token cũ; cookie đã có token
    // mới → chỉ cần gửi lại, KHÔNG refresh thêm lần nữa (refresh chồng nhau làm token
    // vừa cấp bị blacklist).
    if ((config._sentAt ?? 0) < refreshedAt) return request(config);

    // Access token (JWT) hết hạn → xin token mới bằng /auth/refresh rồi gửi lại request.
    refreshing ??= request
      .post("auth/refresh")
      .then(() => {
        refreshedAt = Date.now();
      })
      .finally(() => {
        refreshing = null;
      });
    // Refresh thất bại vẫn thử lại request gốc 1 lần: có thể tab khác / SSR vừa refresh
    // trước (cookie đã là token mới). Vẫn 401 (_retried) mới là hết phiên thật.
    await refreshing.catch(() => {});
    return request(config);
  },
);

export default request;
