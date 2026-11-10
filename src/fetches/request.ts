import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

import ENV from "@/configs/env";
import convertStringToNumber from "@/utils/convertStringToNumber";

/**
 * Axios client gọi API Laravel từ trình duyệt.
 * Đăng nhập bằng JWT nằm trong cookie HttpOnly `token` (do backend set) → chỉ cần
 * `withCredentials`, JS không đọc/ghi token.
 */
const request: AxiosInstance = axios.create({
  baseURL: ENV.API_URL,
  headers: { Accept: "application/json" },
  withCredentials: true,
  withXSRFToken: true,
});

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// Các endpoint không tự refresh khi 401 (đang đăng nhập / đang refresh).
const NO_REFRESH = /auth\/(login|google|refresh)$/;

// Nhiều request cùng 401 một lúc → dùng chung 1 lần gọi refresh.
let refreshing: Promise<unknown> | null = null;

request.interceptors.response.use(
  (response) => {
    response.data = convertStringToNumber(response.data);
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const shouldRefresh =
      error.response?.status === 401 &&
      config &&
      !config._retried &&
      !NO_REFRESH.test(config.url ?? "");

    if (!shouldRefresh) return Promise.reject(error);

    // Access token (JWT) hết hạn → xin token mới bằng /auth/refresh rồi gửi lại request.
    config._retried = true;
    refreshing ??= request.post("auth/refresh").finally(() => {
      refreshing = null;
    });
    try {
      await refreshing;
    } catch {
      return Promise.reject(error); // hết hạn refresh / bị thu hồi → để caller xử lý 401
    }
    return request(config);
  },
);

export default request;
